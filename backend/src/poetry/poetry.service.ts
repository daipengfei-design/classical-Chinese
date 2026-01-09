import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Poem } from '../entities/poem.entity';
import { SearchPoemDto } from './dto/search-poem.dto';
import { pinyin } from 'pinyin';
import { AiService } from '../ai/ai.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { ChineseConverter } from '../common/utils/chinese-converter';
import { ElasticsearchService } from '../elasticsearch/elasticsearch.service';

@Injectable()
export class PoetryService {
  constructor(
    @InjectRepository(Poem)
    private poemRepository: Repository<Poem>,
    @Inject(forwardRef(() => AiService))
    private aiService: AiService,
    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
    private readonly elasticsearchService: ElasticsearchService,
  ) {}

  async findOne(id: string): Promise<Poem | null> {
    const cacheKey = `poetry_detail_${id}`;
    const cachedPoem = await this.cacheManager.get<Poem>(cacheKey);
    if (cachedPoem) {
      console.log(`[Cache] Hit: ${cacheKey}`);
      return cachedPoem;
    }
    console.log(`[Cache] Miss: ${cacheKey}`);

    const poem = await this.poemRepository.findOne({ where: { id } });
    if (poem) {
      await this.cacheManager.set(cacheKey, poem, 3600 * 1000);
    }
    return poem;
  }

  async create(poemData: Partial<Poem>): Promise<Poem> {
    const poem = this.poemRepository.create(poemData);
    const savedPoem = await this.poemRepository.save(poem);
    // 同步到 ES
    await this.elasticsearchService.indexPoem(savedPoem);
    return savedPoem;
  }

  async update(id: string, updateData: Partial<Poem>): Promise<Poem | null> {
    await this.poemRepository.update(id, updateData);
    const updatedPoem = await this.findOne(id);
    if (updatedPoem) {
      // 同步到 ES
      await this.elasticsearchService.indexPoem(updatedPoem);
      // 清除该诗词的缓存
      await this.cacheManager.del(`poetry_detail_${id}`);
    }
    return updatedPoem;
  }

  async delete(id: string): Promise<void> {
    await this.poemRepository.delete(id);
    // 从 ES 中删除
    await this.elasticsearchService.deletePoem(id);
    // 清除该诗词的缓存
    await this.cacheManager.del(`poetry_detail_${id}`);
  }

  async count(): Promise<number> {
    return this.poemRepository.count();
  }

  /**
   * 搜索诗词
   * @param searchDto 搜索参数
   * @returns 诗词列表和总数
   */
  async findAll(searchDto: SearchPoemDto) {
    const { keyword, author, dynasty, type, mode = 'normal', imagery, page = 1, limit = 10 } = searchDto;
    
    // 1. 记录热门搜索 (仅在第一页且有关键词时记录)
    if (keyword && page === 1) {
      this.recordHotSearch(keyword);
    }

    // 生成缓存 key
    const cacheKey = `poetry_search_${JSON.stringify(searchDto)}`;
    const cachedData = await this.cacheManager.get<any>(cacheKey);
    
    // 如果命中缓存，且缓存不是降级数据，则直接返回
    if (cachedData && !cachedData.isFallback) {
      console.log(`[Cache] Hit (ES Data): ${cacheKey}`);
      return cachedData;
    }
    
    // 如果是降级数据，只有在 ES 仍然不健康时才使用它
    const isEsHealthy = await this.elasticsearchService.isHealthy();
    if (cachedData?.isFallback && !isEsHealthy) {
      console.log(`[Cache] Hit (Fallback Data): ${cacheKey}`);
      return cachedData;
    }

    // 优先尝试使用 Elasticsearch
    if (isEsHealthy) {
      try {
        const result = await this.searchWithES(searchDto);
        if (result) {
          // ES 结果缓存 1 小时
          await this.cacheManager.set(cacheKey, { ...result, isFallback: false }, 3600 * 1000);
          return result;
        }
      } catch (error) {
        console.error('[ES] Search failed, falling back to MySQL:', error);
      }
    }

    // 降级使用 MySQL
    return this.findAllWithMySQL(searchDto, cacheKey);
  }

  /**
   * 记录热门搜索词
   */
  private async recordHotSearch(keyword: string) {
    if (!keyword || keyword.length < 1 || keyword.length > 20) return;
    try {
      const cacheManager = this.cacheManager as any;
      const store = cacheManager.store || (cacheManager.stores ? cacheManager.stores[0] : null);
      const redisClient = store?.client;
      
      if (redisClient) {
        // 1. 记录完整关键词
        await redisClient.zincrby('poetry:hot_searches', 1, keyword);
        
        // 2. 记录拆分后的词项 (如果是多词搜索)
        const terms = keyword.split(/\s+/).filter(t => t.length > 1);
        if (terms.length > 1) {
          for (const term of terms) {
            await redisClient.zincrby('poetry:hot_searches', 0.5, term); // 词项热度增量稍小
          }
        }
      }
    } catch (e) {
      console.error('Record Hot Search Error:', e);
    }
  }

  /**
   * 获取热门搜索词列表
   */
  async getHotSearches(limit = 10) {
    try {
      const cacheManager = this.cacheManager as any;
      const store = cacheManager.store || (cacheManager.stores ? cacheManager.stores[0] : null);
      const redisClient = store?.client;

      if (redisClient) {
        // 获取权重最高的前 N 个词
        const results = await redisClient.zrevrange('poetry:hot_searches', 0, limit - 1);
        return results;
      }
    } catch (e) {
      console.error('Get Hot Searches Error:', e);
    }
    return [];
  }

  /**
   * 搜索建议 (Autocomplete)
   */
  async suggest(keyword: string) {
    if (!keyword || keyword.length < 1) return [];

    try {
      const terms = keyword.split(/\s+/).filter(t => t.length > 0);
      
      const response = await this.elasticsearchService.search({
        index: this.elasticsearchService.getIndexName(),
        size: 10,
        query: {
          function_score: {
            query: {
              bool: {
                should: [
                  // 1. 全词匹配 (权重最高)
                  {
                    multi_match: {
                      query: keyword,
                      fields: ['title^20', 'title_s^20', 'author^10', 'author_s^10'],
                      type: 'phrase_prefix',
                      boost: 5
                    }
                  },
                  // 2. 分词匹配 (保证非连续也能匹配到)
                  {
                    bool: {
                      should: terms.map(term => ({
                        multi_match: {
                          query: term,
                          fields: ['title^10', 'title_s^10', 'author^5', 'author_s^5'],
                          type: 'phrase_prefix'
                        }
                      })),
                      minimum_should_match: 1
                    }
                  },
                  // 3. 标题精确匹配极大加分
                  { term: { 'title.keyword': { value: keyword, boost: 100 } } },
                  { term: { 'title_s.keyword': { value: keyword, boost: 100 } } }
                ],
                minimum_should_match: 1
              }
            },
            score_mode: 'sum',
            boost_mode: 'multiply'
          }
        },
        _source: ['id', 'title', 'title_s', 'author', 'author_s', 'dynasty'],
        highlight: {
          pre_tags: ['<em class="highlight">'],
          post_tags: ['</em>'],
          require_field_match: false,
          fields: {
            title: { number_of_fragments: 0 },
            title_s: { number_of_fragments: 0 },
            author: { number_of_fragments: 0 },
            author_s: { number_of_fragments: 0 }
          }
        }
      });

      return response.hits.hits.map((hit: any) => ({
        ...hit._source,
        highlight: hit.highlight
      }));
    } catch (e) {
      console.error('ES Suggest Error:', e);
      return [];
    }
  }

  /**
   * 使用 Elasticsearch 进行搜索
   */
  private async searchWithES(searchDto: SearchPoemDto) {
    let { id, keyword, author, dynasty, type, mode, page = 1, limit = 10 } = searchDto;
    const from = (page - 1) * limit;

    const must: any[] = [];
    const filter: any[] = [];
    const should: any[] = [];

    // 如果提供了 ID，直接添加 ID 过滤 (最高优先级)
    if (id) {
      should.push({ term: { id: { value: id, boost: 1000 } } });
    }

    // 获取热门搜索词用于加权
    const hotSearches = await this.getHotSearches(20);

    // --- 1. 智能意图识别 (一体化搜索核心) ---
    if (keyword) {
      // 优化朝代识别：仅匹配带“代”字的，或者前后有空格/边界的独立朝代名，避免误伤标题（如“大宋”）
      const dynastyRegex = /(?:^|\s)(唐代|宋代|元代|明代|清代|秦代|汉代|魏晋|南北朝|隋代|周代)(?:\s|$)|^(唐|宋|元|明|清|秦|汉|隋|周)$/;
      const dynastyMatch = keyword.match(dynastyRegex);
      
      if (dynastyMatch) {
        const matchedStr = dynastyMatch[0].trim();
        const d = matchedStr.replace('代', '');
        filter.push({ term: { dynasty: d } });
        keyword = keyword.replace(matchedStr, ' ').trim().replace(/\s+/g, ' ');
      }

      // 识别飞花令模式
      const flyingFlowerMatch = keyword.match(/(?:飞花令|关键字)[:：\s]*(.+)/);
      if (flyingFlowerMatch) {
        mode = 'flying_flower';
        keyword = flyingFlowerMatch[1].trim();
      }
    }

    // --- 2. 构建多维度匹配 ---
    if (keyword) {
      const terms = keyword.split(/\s+/).filter(t => t.length > 0);
      
      // 基础：完整原始字符串的高权重匹配
      should.push({
        multi_match: {
          query: keyword,
          fields: ['title^30', 'title_s^30', 'author^20', 'author_s^20'],
          type: 'phrase',
          boost: 10
        }
      });

      if (terms.length > 1) {
        // 多词搜索优化：使用 cross_fields 类型处理 “作者+标题” 组合
        must.push({
          multi_match: {
            query: keyword,
            fields: [
              'title^20', 'title_s^20', 
              'author^20', 'author_s^20', // 大幅提升作者权重
              'paragraphs^2', 'paragraphs_s^2'
            ],
            type: 'cross_fields',
            operator: 'and',
            tie_breaker: 0.3
          }
        });

        // 针对“标题+作者”组合的精确匹配加分 (问题 4)
        terms.forEach(term => {
          should.push({
            multi_match: {
              query: term,
              fields: ['title.keyword^100', 'title_s.keyword^100', 'author.keyword^80', 'author_s.keyword^80'],
              boost: 10
            }
          });
        });
      } else {
        // 单词搜索
        must.push({
          multi_match: {
            query: keyword,
            fields: [
              'author^20', 'author_s^20', // 大幅提升作者权重
              'author.pinyin^5',
              'title^10', 'title_s^10',
              'title.pinyin^2',
              'paragraphs^2', 'paragraphs_s^2',
              'rhythmic^2'
            ],
            type: 'best_fields',
            fuzziness: 'AUTO'
          }
        });

        // 针对作者名的专项加权：如果关键词完全匹配作者名，权重极大提升
        should.push({
          bool: {
            should: [
              {
                match: {
                  author: {
                    query: keyword,
                    boost: 50, // 专项加权
                  },
                },
              },
              {
                match: {
                  author_s: {
                    query: keyword,
                    boost: 50, // 专项加权
                  },
                },
              },
            ],
          },
        });

        // 针对短关键词的作者精确匹配加分
        if (keyword.length >= 2 && keyword.length <= 4) {
          should.push({
            term: { 'author.keyword': { value: keyword, boost: 100 } }
          });
          should.push({
            term: { 'author_s.keyword': { value: keyword, boost: 100 } }
          });
        }
      }
    }

    // --- 3. 原有的显式过滤条件 ---
    if (author) {
      filter.push({
        bool: {
          should: [
            { term: { 'author.keyword': author } },
            { term: { 'author_s.keyword': author } }
          ]
        }
      });
    }

    if (dynasty) {
      filter.push({ term: { dynasty: dynasty } });
    }

    if (type) {
      filter.push({ term: { type: type } });
    }

    const functions: any[] = [
      // 额外加分：作者完全匹配 (解决搜作者名不显示作品的问题)
      {
        filter: {
          bool: {
            should: [
              { term: { 'author.keyword': { value: keyword } } },
              { term: { 'author_s.keyword': { value: keyword } } }
            ]
          }
        },
        weight: 10
      },
      // 额外加分：标题完全匹配 (解决“行路难”这类短标题被长标题淹没的问题)
      {
        filter: {
          bool: {
            should: [
              { term: { 'title.keyword': { value: keyword } } },
              { term: { 'title_s.keyword': { value: keyword } } }
            ]
          }
        },
        weight: 5
      }
    ];

    // 添加热门搜索加权 (问题 3)
    if (hotSearches && hotSearches.length > 0) {
      hotSearches.forEach((hotKeyword: string, index: number) => {
        const weight = 2.0 - (index * 0.05); // 排名越靠前，权重越高
        if (weight > 1.0) {
          functions.push({
            filter: {
              multi_match: {
                query: hotKeyword,
                fields: ['title', 'title_s', 'author', 'author_s'],
                type: 'phrase'
              }
            },
            weight: weight
          });
        }
      });
    }

    const query = {
      index: this.elasticsearchService.getIndexName(),
      from,
      size: limit,
      query: {
        function_score: {
          query: {
            bool: {
              must,
              filter,
              should,
              minimum_should_match: 0
            }
          },
          functions,
          score_mode: 'sum',
          boost_mode: 'multiply'
        }
      },
      highlight: {
        pre_tags: ['<em class="highlight">'],
        post_tags: ['</em>'],
        require_field_match: false,
        fields: {
          title: { number_of_fragments: 0, force_source: true },
          title_s: { number_of_fragments: 0, force_source: true },
          author: { number_of_fragments: 0, force_source: true },
          author_s: { number_of_fragments: 0, force_source: true },
          paragraphs: { number_of_fragments: 0, force_source: true },
          paragraphs_s: { number_of_fragments: 0, force_source: true }
        }
      }
    };

    const response: any = await this.elasticsearchService.search(query);
    const total = typeof response.hits.total === 'number' ? response.hits.total : response.hits.total.value;
    const items = response.hits.hits.map((hit: any) => {
      const source = hit._source;
      
      // 确保 paragraphs 和 paragraphs_s 是数组，因为前端期望数组进行 map 处理
      const paragraphs = Array.isArray(source.paragraphs) 
        ? source.paragraphs 
        : (typeof source.paragraphs === 'string' ? source.paragraphs.split('\n') : []);
        
      const paragraphs_s = Array.isArray(source.paragraphs_s)
        ? source.paragraphs_s
        : (typeof source.paragraphs_s === 'string' ? source.paragraphs_s.split('\n') : []);

      return {
        ...source,
        paragraphs,
        paragraphs_s,
        score: hit._score,
        highlight: hit.highlight
      };
    });

    // 处理飞花令模式
    let processedItems = items;
    if (mode === 'flying_flower' && keyword) {
      processedItems = this.processFlyingFlower(items, keyword);
    }

    return { 
      items: processedItems, 
      total, 
      page, 
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  /**
   * 处理飞花令匹配行
   */
  private processFlyingFlower(items: any[], keyword: string) {
    return items.map((poem: any) => {
      let paragraphs: string[] = [];
      try {
        if (Array.isArray(poem.paragraphs)) {
          paragraphs = poem.paragraphs;
        } else if (typeof poem.paragraphs === 'string') {
          paragraphs = JSON.parse(poem.paragraphs);
        }
      } catch (e) {
        paragraphs = typeof poem.paragraphs === 'string' 
          ? (poem.paragraphs as string).split(/[，。！？\n]/).filter(s => s.trim())
          : [];
      }
      
      const matchingLines = paragraphs.filter((line: string) => line.includes(keyword));
      return {
        ...poem,
        matchingLines,
      };
    });
  }

  /**
   * 原有的 MySQL 搜索逻辑 (作为降级方案)
   */
  private async findAllWithMySQL(searchDto: SearchPoemDto, cacheKey: string) {
    const { keyword, author, dynasty, type, mode = 'normal', imagery, page = 1, limit = 10 } = searchDto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.poemRepository.createQueryBuilder('poem');

    if (keyword) {
      const isSimplified = ChineseConverter.isSimplified(keyword);
      const traditionalKeyword = isSimplified ? ChineseConverter.s2t(keyword) : keyword;
      const simplifiedKeyword = isSimplified ? keyword : ChineseConverter.t2s(keyword);

      if (mode === 'flying_flower') {
        // 飞花令模式：使用全文检索同时搜索繁体和简体正文
        queryBuilder.andWhere(
          '(MATCH(poem.content_search) AGAINST(:keyword IN NATURAL LANGUAGE MODE) OR MATCH(poem.content_search_s) AGAINST(:keyword_s IN NATURAL LANGUAGE MODE))',
          {
            keyword: traditionalKeyword,
            keyword_s: simplifiedKeyword,
          },
        );
      } else {
        // 普通搜索模式：支持自然语言解析和全文检索
        let finalKeyword = traditionalKeyword;
        let finalKeywordS = simplifiedKeyword;
        let inferredAuthor = '';
        let inferredAuthorS = '';
        
        const nlpMatch = traditionalKeyword.match(/^(.+?)[的|之](?:诗|词|文|作品|集)$/);
        if (nlpMatch) {
          inferredAuthor = nlpMatch[1];
          inferredAuthorS = ChineseConverter.t2s(inferredAuthor);
          finalKeyword = inferredAuthor;
          finalKeywordS = inferredAuthorS;
        }

        let keywords = [finalKeyword];
        if (imagery === 'true') {
          keywords = await this.aiService.expandKeywords(finalKeyword);
        }

        // 使用全文检索优化搜索条件
        const keywordConditions = keywords.map((k, index) => {
          const paramName = `keyword_${index}`;
          const paramNameS = `keyword_s_${index}`;
          const tradK = k;
          const simpK = ChineseConverter.t2s(k);
          
          return `(
            MATCH(poem.title, poem.author) AGAINST(:${paramName} IN NATURAL LANGUAGE MODE) OR 
            MATCH(poem.title_s, poem.author_s) AGAINST(:${paramNameS} IN NATURAL LANGUAGE MODE) OR 
            MATCH(poem.content_search) AGAINST(:${paramName} IN NATURAL LANGUAGE MODE) OR 
            MATCH(poem.content_search_s) AGAINST(:${paramNameS} IN NATURAL LANGUAGE MODE) OR
            poem.pinyin_title LIKE :${paramName}Like OR 
            poem.initials_title LIKE :${paramName}Like OR 
            poem.pinyin_author LIKE :${paramName}Like OR 
            poem.initials_author LIKE :${paramName}Like
          )`;
        });

        const params = keywords.reduce((acc: Record<string, any>, k, index) => {
          const tradK = k;
          const simpK = ChineseConverter.t2s(k);
          acc[`keyword_${index}`] = tradK;
          acc[`keyword_s_${index}`] = simpK;
          acc[`keyword_${index}Like`] = `%${tradK}%`;
          return acc;
        }, {});

        queryBuilder.andWhere(`(${keywordConditions.join(' OR ')})`, params);

        // 计算搜索权重：作者匹配 (100) > 标题匹配 (50) > 内容匹配 (10)
        const weightExpressions = keywords.map((k, index) => {
          const paramName = `keyword_${index}`;
          const paramNameS = `keyword_s_${index}`;
          return `(
            CASE 
              WHEN poem.author LIKE :${paramName}Like OR poem.author_s LIKE :${paramName}Like OR poem.pinyin_author LIKE :${paramName}Like OR poem.initials_author LIKE :${paramName}Like THEN 100
              WHEN poem.title LIKE :${paramName}Like OR poem.title_s LIKE :${paramName}Like OR poem.pinyin_title LIKE :${paramName}Like OR poem.initials_title LIKE :${paramName}Like THEN 50
              WHEN MATCH(poem.content_search) AGAINST(:${paramName} IN NATURAL LANGUAGE MODE) OR MATCH(poem.content_search_s) AGAINST(:${paramNameS} IN NATURAL LANGUAGE MODE) THEN 10
              ELSE 0
            END
          )`;
        });

        // 合并 NLP 评分
        const totalRelevanceExpr = inferredAuthor 
          ? `((${weightExpressions.join(' + ')}) + (CASE WHEN poem.author LIKE :inferredAuthor OR poem.author_s LIKE :inferredAuthorS THEN 500 ELSE 0 END))`
          : `(${weightExpressions.join(' + ')})`;

        queryBuilder.addSelect(totalRelevanceExpr, 'relevance_score');
        
        // 合并参数
        if (inferredAuthor) {
          params['inferredAuthor'] = `%${inferredAuthor}%`;
          params['inferredAuthorS'] = `%${inferredAuthorS}%`;
          queryBuilder.setParameters(params);
        }

        queryBuilder.orderBy('relevance_score', 'DESC');
      }
    }

    if (author && mode !== 'flying_flower') {
      const traditionalAuthor = ChineseConverter.s2t(author);
      const simplifiedAuthor = ChineseConverter.t2s(author);
      queryBuilder.andWhere('(poem.author LIKE :author OR poem.author_s LIKE :author_s)', { 
        author: `%${traditionalAuthor}%`,
        author_s: `%${simplifiedAuthor}%`
      });
    }

    if (dynasty) {
      queryBuilder.andWhere('poem.dynasty = :dynasty', { dynasty });
    }

    if (type) {
      queryBuilder.andWhere('poem.type = :type', { type });
    }

    queryBuilder
      .skip(skip)
      .take(limit);

    // 如果没有关键词（即没有 relevance_score），则按朝代排序
    if (!keyword) {
      queryBuilder.orderBy('poem.dynasty', 'DESC');
    } else if (mode !== 'flying_flower') {
      // 如果有关键词且不是飞花令，已经在上面按 relevance_score 排序了，这里再加个朝代作为次要排序
      queryBuilder.addOrderBy('poem.dynasty', 'DESC');
    }

    let [items, total] = await queryBuilder.getManyAndCount();

    // AI 兜底搜索：如果没有结果且有关键词且不是飞花令模式
    if (total === 0 && keyword && mode !== 'flying_flower') {
      console.log(`Initial search failed for "${keyword}", triggering AI fallback...`);
      const intent = await this.aiService.parseSearchIntent(keyword);
      
      if (intent && (intent.author || intent.topic || intent.dynasty || intent.keyword)) {
        const aiQueryBuilder = this.poemRepository.createQueryBuilder('poem');
        const aiParams: Record<string, any> = {};
        const conditions: string[] = [];
        const weightExprs: string[] = [];

        if (intent.author) {
          const tradAuthor = ChineseConverter.s2t(intent.author);
          const simpAuthor = ChineseConverter.t2s(intent.author);
          aiParams.aiAuthor = `%${tradAuthor}%`;
          aiParams.aiAuthorS = `%${simpAuthor}%`;
          conditions.push(`(poem.author LIKE :aiAuthor OR poem.author_s LIKE :aiAuthorS)`);
          weightExprs.push(`CASE WHEN poem.author LIKE :aiAuthor OR poem.author_s LIKE :aiAuthorS THEN 100 ELSE 0 END`);
        }

        if (intent.dynasty) {
          const tradDynasty = ChineseConverter.s2t(intent.dynasty).replace('代', '');
          aiParams.aiDynasty = `%${tradDynasty}%`;
          conditions.push(`poem.dynasty LIKE :aiDynasty`);
          weightExprs.push(`CASE WHEN poem.dynasty LIKE :aiDynasty THEN 50 ELSE 0 END`);
        }

        const coreKeyword = intent.topic || intent.keyword;
        if (coreKeyword) {
          const tradCore = ChineseConverter.s2t(coreKeyword);
          const simpCore = ChineseConverter.t2s(coreKeyword);
          aiParams.aiKeyword = `%${tradCore}%`;
          aiParams.aiKeywordS = `%${simpCore}%`;
          conditions.push(`(poem.title LIKE :aiKeyword OR poem.title_s LIKE :aiKeywordS OR poem.content_search LIKE :aiKeyword OR poem.content_search_s LIKE :aiKeywordS)`);
          weightExprs.push(`(CASE WHEN poem.title LIKE :aiKeyword OR poem.title_s LIKE :aiKeywordS THEN 50 WHEN poem.content_search LIKE :aiKeyword OR poem.content_search_s LIKE :aiKeywordS THEN 10 ELSE 0 END)`);
        }

        if (conditions.length > 0) {
          aiQueryBuilder.andWhere(`(${conditions.join(' OR ')})`, aiParams);
          const relevanceExpr = `(${weightExprs.join(' + ')})`;
          aiQueryBuilder.addSelect(relevanceExpr, 'ai_relevance');
          aiQueryBuilder.orderBy('ai_relevance', 'DESC');
          aiQueryBuilder.addOrderBy('poem.dynasty', 'DESC');
        }

        aiQueryBuilder.skip(skip).take(limit);
        const [aiItems, aiTotal] = await aiQueryBuilder.getManyAndCount();
        if (aiTotal > 0) {
          items = aiItems;
          total = aiTotal;
        }
      }
    }

    // 后处理：如果是飞花令模式，提取匹配的行；同时异步补充缺失的拼音数据（渐进式索引）
    let processedItems = items;
    
    // 异步更新缺失的拼音数据（仅对本次返回的结果）
    this.updateMissingPinyin(items as Poem[]);

    if (mode === 'flying_flower' && keyword) {
      processedItems = this.processFlyingFlower(items, keyword);
    }

    const result = { 
      items: processedItems, 
      total, 
      page, 
      limit,
      totalPages: Math.ceil(total / limit),
      isFallback: true // 标识这是降级数据
    };
    
    // 降级数据只缓存 10 秒，以便快速检测 ES 恢复情况
    await this.cacheManager.set(cacheKey, result, 10 * 1000);
    return result;
  }

  /**
   * 异步更新缺失的拼音和首字母数据
   */
  private async updateMissingPinyin(poems: Poem[]) {
    for (const poem of poems) {
      if (!poem.pinyin_title || !poem.pinyin_author) {
        try {
          // 生成标题拼音和首字母
          const titlePinyinArray = pinyin(poem.title, { style: 'normal' });
          const titleInitialsArray = pinyin(poem.title, { style: 'first_letter' });
          
          const pinyin_title = titlePinyinArray.map(p => p[0]).join('').toLowerCase();
          const initials_title = titleInitialsArray.map(p => p[0]).join('').toLowerCase();

          // 生成作者拼音和首字母
          const authorPinyinArray = pinyin(poem.author, { style: 'normal' });
          const authorInitialsArray = pinyin(poem.author, { style: 'first_letter' });

          const pinyin_author = authorPinyinArray.map(p => p[0]).join('').toLowerCase();
          const initials_author = authorInitialsArray.map(p => p[0]).join('').toLowerCase();

          await this.poemRepository.update(poem.id, {
            pinyin_title,
            initials_title,
            pinyin_author,
            initials_author,
          });
        } catch (e) {
          console.error(`Failed to update pinyin for poem ${poem.id}:`, e);
        }
      }
    }
  }

}
