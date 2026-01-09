import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ElasticsearchService as NestElasticsearchService } from '@nestjs/elasticsearch';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ElasticsearchService implements OnModuleInit {
  private readonly logger = new Logger(ElasticsearchService.name);
  private readonly indexName: string;

  constructor(
    private readonly elasticsearchService: NestElasticsearchService,
    private readonly configService: ConfigService,
  ) {
    this.indexName = this.configService.get<string>('ELASTICSEARCH_INDEX') || 'classical_chinese_poems';
  }

  async onModuleInit() {
    await this.createIndexIfNotExists();
    await this.updateMappings();
  }

  /**
   * 更新映射，确保包含 AI 字段
   */
  private async updateMappings() {
    try {
      await this.elasticsearchService.indices.putMapping({
        index: this.indexName,
        body: {
          properties: {
            translation: { type: 'text', analyzer: 'chinese_analyzer' },
            appreciation: { type: 'text', analyzer: 'chinese_analyzer' },
            notes: { type: 'object' }
          }
        }
      });
      this.logger.log(`Mappings updated for ${this.indexName}`);
    } catch (e) {
      this.logger.error(`Failed to update mappings: ${e.message}`);
    }
  }

  /**
   * 获取索引名称
   */
  getIndexName() {
    return this.indexName;
  }

  /**
   * 搜索方法转发
   */
  async search(params: any) {
    const searchParams = params.index ? params : { index: this.indexName, ...params };
    return this.elasticsearchService.search(searchParams);
  }

  /**
   * 更新文档
   */
  async update(params: any) {
    const updateParams = params.index ? params : { index: this.indexName, ...params };
    return this.elasticsearchService.update(updateParams);
  }

  /**
   * 检查服务是否健康
   */
  async isHealthy(): Promise<boolean> {
    try {
      await this.elasticsearchService.ping();
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * 批量操作转发
   */
  async bulk(params: any) {
    return this.elasticsearchService.bulk(params);
  }

  async bulkIndex(data: any[]) {
    const operations = data.flatMap(doc => [
      { index: { _index: this.indexName, _id: doc.id } },
      doc,
    ]);
    return this.elasticsearchService.bulk({ refresh: true, operations });
  }

  /**
   * 索引单条诗词
   */
  async indexPoem(poem: any) {
    return this.elasticsearchService.index({
      index: this.indexName,
      id: poem.id,
      body: poem,
      refresh: true
    });
  }

  /**
   * 删除单条诗词
   */
  async deletePoem(id: string) {
    try {
      return await this.elasticsearchService.delete({
        index: this.indexName,
        id: id,
        refresh: true
      });
    } catch (e) {
      if (e.meta?.statusCode === 404) {
        return null;
      }
      throw e;
    }
  }

  /**
   * 创建索引并配置映射 (Mapping)
   * 包含拼音、简繁体分词优化
   */
  private async createIndexIfNotExists() {
    try {
      const indexExists = await this.elasticsearchService.indices.exists({
        index: this.indexName,
      });

      if (!indexExists) {
        this.logger.log(`Creating index ${this.indexName}...`);
        await this.elasticsearchService.indices.create({
          index: this.indexName,
          settings: {
            analysis: {
              analyzer: {
                pinyin_analyzer: {
                  type: 'custom',
                  tokenizer: 'my_pinyin',
                  filter: ['word_delimiter'],
                },
                chinese_analyzer: {
                  type: 'custom',
                  tokenizer: 'ik_max_word',
                  filter: ['lowercase'],
                },
              } as any,
              tokenizer: {
                my_pinyin: {
                  type: 'pinyin',
                  keep_separate_first_letter: true,
                  keep_full_pinyin: true,
                  keep_original: true,
                  limit_first_letter_length: 16,
                  lowercase: true,
                  remove_duplicated_term: true,
                } as any,
              },
            },
          },
          mappings: {
            properties: {
              id: { type: 'keyword' },
              title: { 
                type: 'text', 
                analyzer: 'chinese_analyzer',
                fields: {
                  pinyin: { type: 'text', analyzer: 'pinyin_analyzer' },
                  keyword: { type: 'keyword' }
                }
              },
              title_s: { 
                type: 'text', 
                analyzer: 'chinese_analyzer',
                fields: {
                  pinyin: { type: 'text', analyzer: 'pinyin_analyzer' }
                }
              },
              author: { 
                type: 'text', 
                analyzer: 'chinese_analyzer',
                fields: {
                  pinyin: { type: 'text', analyzer: 'pinyin_analyzer' },
                  keyword: { type: 'keyword' }
                }
              },
              author_s: { 
                type: 'text', 
                analyzer: 'chinese_analyzer',
                fields: {
                  pinyin: { type: 'text', analyzer: 'pinyin_analyzer' }
                }
              },
              paragraphs: { type: 'text', analyzer: 'chinese_analyzer' },
              paragraphs_s: { type: 'text', analyzer: 'chinese_analyzer' },
              dynasty: { type: 'keyword' },
              type: { type: 'keyword' },
              rhythmic: { type: 'keyword' },
              relevance_score: { type: 'float' },
              // 辅助字段
              pinyin_title: { type: 'text', analyzer: 'pinyin_analyzer' },
              initials_title: { type: 'keyword' },
              pinyin_author: { type: 'text', analyzer: 'pinyin_analyzer' },
              initials_author: { type: 'keyword' },
            },
          },
        });
        this.logger.log(`Index ${this.indexName} created successfully.`);
      }
    } catch (error) {
      this.logger.error(`Error creating index ${this.indexName}:`, error);
      // 如果没有安装 ik 或 pinyin 插件，回退到基础配置
      this.logger.warn('Falling back to standard analyzer...');
      await this.createBasicIndex();
    }
  }

  private async createBasicIndex() {
    try {
      const indexExists = await this.elasticsearchService.indices.exists({
        index: this.indexName,
      });
      if (!indexExists) {
        await this.elasticsearchService.indices.create({
          index: this.indexName,
          mappings: {
            properties: {
              id: { type: 'keyword' },
              title: { type: 'text', fields: { keyword: { type: 'keyword' } } },
              title_s: { type: 'text' },
              author: { type: 'text', fields: { keyword: { type: 'keyword' } } },
              author_s: { type: 'text' },
              paragraphs: { type: 'text' },
              paragraphs_s: { type: 'text' },
              dynasty: { type: 'keyword' },
              type: { type: 'keyword' },
            },
          },
        });
      }
    } catch (e) {
      this.logger.error('Failed to create basic index', e);
    }
  }
}
