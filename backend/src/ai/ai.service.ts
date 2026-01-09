import { Injectable, InternalServerErrorException, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { Poem } from '../entities/poem.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { ElasticsearchService } from '../elasticsearch/elasticsearch.service';

@Injectable()
export class AiService {
  private openai: OpenAI;

  constructor(
    private configService: ConfigService,
    @InjectRepository(Poem)
    private poemRepository: Repository<Poem>,
    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
    private readonly elasticsearchService: ElasticsearchService,
  ) {
    const apiKey = this.configService.get<string>('AI_API_KEY');
    const baseURL = this.configService.get<string>('AI_BASE_URL') || 'https://api.openai.com/v1';
    
    if (apiKey) {
      this.openai = new OpenAI({
        apiKey,
        baseURL,
      });
    }
  }

  /**
   * 生成诗词译文
   */
  async generateTranslation(poemId: string): Promise<string[]> {
    // 优先从缓存获取
    const cacheKey = `ai_translation_${poemId}`;
    const cachedTranslation = await this.cacheManager.get<string[]>(cacheKey);
    if (cachedTranslation) {
      console.log(`[Cache] Hit: ${cacheKey}`);
      return cachedTranslation;
    }
    console.log(`[Cache] Miss: ${cacheKey}`);

    const poem = await this.poemRepository.findOneBy({ id: poemId });
    if (!poem) throw new Error('Poem not found');

    // 如果数据库已有，也作为一种缓存返回
    if (poem.translation && poem.translation.length > 0) {
      await this.cacheManager.set(cacheKey, poem.translation, 86400 * 1000); // 缓存一天
      return poem.translation;
    }

    const prompt = `你是一位精通中国古典文学的专家。请将以下古诗词翻译成现代汉语。
要求：
1. 语言优美、准确，保留原诗意境。
2. 逐句对应翻译。
3. 仅返回翻译后的现代汉语，每段一行，不要有其他解释。

诗题：${poem.title}
作者：[${poem.dynasty}] ${poem.author}
正文：
${Array.isArray(poem.paragraphs) ? poem.paragraphs.join('\n') : poem.paragraphs}
`;

    const response = await this.callLLM(prompt);
    const translation = response.split('\n').filter(line => line.trim());
    
    // 更新到数据库
    poem.translation = translation;
    await this.poemRepository.save(poem);
    
    // 同步更新到 Elasticsearch
    await this.syncToES(poem.id, { translation });
    
    // 清除详情页缓存
    await this.cacheManager.del(`poetry_detail_${poemId}`);
    
    // 写入当前 AI 缓存
    await this.cacheManager.set(cacheKey, translation, 86400 * 1000); // 缓存一天
    
    return translation;
  }

  /**
   * 同步更新到 Elasticsearch
   */
  private async syncToES(id: string, data: any) {
    try {
      if (await this.elasticsearchService.isHealthy()) {
        await this.elasticsearchService.update({
          index: this.elasticsearchService.getIndexName(),
          id: id,
          body: {
            doc: data
          }
        });
        console.log(`[ES] Updated poem ${id} with ${Object.keys(data).join(', ')}`);
      }
    } catch (e) {
      console.error(`[ES] Sync update failed for poem ${id}:`, e);
    }
  }

  /**
   * 生成诗词赏析
   */
  async generateAppreciation(poemId: string): Promise<string> {
    // 优先从缓存获取
    const cacheKey = `ai_appreciation_${poemId}`;
    const cachedAppreciation = await this.cacheManager.get<string>(cacheKey);
    if (cachedAppreciation) {
      console.log(`[Cache] Hit: ${cacheKey}`);
      return cachedAppreciation;
    }
    console.log(`[Cache] Miss: ${cacheKey}`);

    const poem = await this.poemRepository.findOneBy({ id: poemId });
    if (!poem) throw new Error('Poem not found');

    // 如果数据库已有，也作为一种缓存返回
    if (poem.appreciation) {
      await this.cacheManager.set(cacheKey, poem.appreciation, 86400 * 1000); // 缓存一天
      return poem.appreciation;
    }

    const prompt = `你是一位精通中国古典文学的专家。请对以下古诗词进行深度赏析。
要求：
1. 包含创作背景（如果已知）、艺术特色、情感表达等维度。
2. 语言文雅且富有洞见。
3. 篇幅在 300-500 字左右。
4. 使用 Markdown 格式。

诗题：${poem.title}
作者：[${poem.dynasty}] ${poem.author}
正文：
${Array.isArray(poem.paragraphs) ? poem.paragraphs.join('\n') : poem.paragraphs}
`;

    const appreciation = await this.callLLM(prompt);
    
    // 更新到数据库
    poem.appreciation = appreciation;
    await this.poemRepository.save(poem);
    
    // 同步更新到 Elasticsearch
    await this.syncToES(poem.id, { appreciation });

    // 清除详情页缓存
    await this.cacheManager.del(`poetry_detail_${poemId}`);
    
    // 写入当前 AI 缓存
    await this.cacheManager.set(cacheKey, appreciation, 86400 * 1000); // 缓存一天
    
    return appreciation;
  }

  /**
   * AI 问答助手
   */
  async chat(poemId: string, message: string, history: any[] = []): Promise<string> {
    const poem = await this.poemRepository.findOneBy({ id: poemId });
    if (!poem) throw new Error('Poem not found');

    const systemPrompt = `你是一位精通中国古典文学的专家。用户正在阅读以下古诗词，请回答用户的问题。
要求：
1. 始终围绕该诗词展开讨论。
2. 语气亲切、专业。
3. 鼓励用户深入思考古典文学的魅力。

当前阅读作品信息：
诗题：${poem.title}
作者：[${poem.dynasty}] ${poem.author}
正文：
${Array.isArray(poem.paragraphs) ? poem.paragraphs.join('\n') : poem.paragraphs}
`;

    const messages: any[] = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: message },
    ];

    return this.callLLM(messages);
  }

  /**
   * 生成诗词译文 (流式)
   */
  async *generateTranslationStream(poemId: string) {
    const poem = await this.poemRepository.findOneBy({ id: poemId });
    if (!poem) throw new Error('Poem not found');

    const prompt = `你是一位精通中国古典文学的专家。请将以下古诗词翻译成现代汉语。
要求：
1. 语言优美、准确，保留原诗意境。
2. 逐句对应翻译。
3. 仅返回翻译后的现代汉语，每段一行，不要有其他解释。

诗题：${poem.title}
作者：[${poem.dynasty}] ${poem.author}
正文：
${Array.isArray(poem.paragraphs) ? poem.paragraphs.join('\n') : poem.paragraphs}
`;

    let fullContent = '';
    const stream = await this.openai.chat.completions.create({
      model: this.configService.get<string>('AI_MODEL') || 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullContent += content;
        yield { data: content };
      }
    }

    // 完成后保存到数据库
    const translation = fullContent.split('\n').filter(line => line.trim());
    poem.translation = translation;
    await this.poemRepository.save(poem);
  }

  /**
   * 生成诗词赏析 (流式)
   */
  async *generateAppreciationStream(poemId: string) {
    const poem = await this.poemRepository.findOneBy({ id: poemId });
    if (!poem) throw new Error('Poem not found');

    const prompt = `你是一位精通中国古典文学的专家。请对以下古诗词进行深度赏析。
要求：
1. 包含创作背景（如果已知）、艺术特色、情感表达等维度。
2. 语言文雅且富有洞见。
3. 篇幅在 300-500 字左右。
4. 使用 Markdown 格式。

诗题：${poem.title}
作者：[${poem.dynasty}] ${poem.author}
正文：
${Array.isArray(poem.paragraphs) ? poem.paragraphs.join('\n') : poem.paragraphs}
`;

    let fullContent = '';
    const stream = await this.openai.chat.completions.create({
      model: this.configService.get<string>('AI_MODEL') || 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullContent += content;
        yield { data: content };
      }
    }

    // 完成后保存到数据库
    poem.appreciation = fullContent;
    await this.poemRepository.save(poem);
  }

  /**
   * AI 问答助手 (流式)
   */
  async *chatStream(poemId: string, message: string, history: any[] = []) {
    const poem = await this.poemRepository.findOneBy({ id: poemId });
    if (!poem) throw new Error('Poem not found');

    const systemPrompt = `你是一位精通中国古典文学的专家。用户正在阅读以下古诗词，请回答用户的问题。
要求：
1. 始终围绕该诗词展开讨论。
2. 语气亲切、专业。
3. 鼓励用户深入思考古典文学的魅力。

当前阅读作品信息：
诗题：${poem.title}
作者：[${poem.dynasty}] ${poem.author}
正文：
${Array.isArray(poem.paragraphs) ? poem.paragraphs.join('\n') : poem.paragraphs}
`;

    const messages: any[] = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: message },
    ];

    const stream = await this.openai.chat.completions.create({
      model: this.configService.get<string>('AI_MODEL') || 'gpt-3.5-turbo',
      messages,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        yield { data: content };
      }
    }
  }

  /**
   * 解析搜索意图
   * 用于处理复杂的自然语言搜索请求，如“帮我找几首李白的关于月亮的诗”
   */
  async parseSearchIntent(query: string): Promise<{
    author?: string;
    topic?: string;
    dynasty?: string;
    keyword?: string;
  }> {
    const prompt = `你是一位精通中国古典文学的助手。
请分析用户的搜索请求，提取其中的关键信息：作者、主题/意象、朝代、通用关键词。

要求：
1. 以 JSON 格式返回。
2. 字段名：author, topic, dynasty, keyword。
3. 如果某项不存在或看起来是无意义的字符，请设为 null。
4. topic 应该是具体的意象或主题（如“月亮”、“离别”）。
5. keyword 是除去作者和朝代后的核心词。如果用户输入中包含干扰项（如“发发发”、“打开手机”等无关词汇），请尝试过滤掉它们，只保留可能有意义的文学关键词。
6. 如果整个请求看起来都是无意义的，请尽量提取出其中可能包含的作者名或意象。

用户请求：“${query}”

返回格式示例：
{
  "author": "李白",
  "topic": "月亮",
  "dynasty": "唐代",
  "keyword": "月亮"
}
`;

    try {
      const response = await this.callLLM(prompt);
      // 提取 JSON 部分
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return {};
    } catch (e) {
      console.error('Parse Search Intent Error:', e);
      return {};
    }
  }

  /**
   * 扩展搜索关键词（用于意象搜索）
   */
  async expandKeywords(keyword: string): Promise<string[]> {
    const prompt = `你是一位精通中国古典文学的专家。
用户输入了一个搜索关键词：“${keyword}”。
如果这是一个意象（如“月亮”、“愁”、“离别”），请列出 5-10 个在古典诗词中常用来表达该意象的词汇或相关意象。
要求：
1. 仅返回词汇列表，用逗号分隔。
2. 如果关键词不是意象或太宽泛，返回原关键词。
3. 包含不同朝代的常用表达（如“月亮”对应“明月”、“婵娟”、“玉兔”、“冰轮”等）。

关键词：${keyword}
`;

    try {
      const response = await this.callLLM(prompt);
      const expanded = response.split(/[，,]/).map(k => k.trim()).filter(k => k && k !== keyword);
      return [keyword, ...expanded];
    } catch (e) {
      return [keyword];
    }
  }

  /**
   * 调用大模型
   */
  private async callLLM(promptOrMessages: string | any[]): Promise<string> {
    if (!this.openai) {
      throw new InternalServerErrorException('AI API Key not configured');
    }

    const model = this.configService.get<string>('AI_MODEL') || 'gpt-3.5-turbo';
    const messages = typeof promptOrMessages === 'string' 
      ? [{ role: 'user', content: promptOrMessages }]
      : promptOrMessages;

    try {
      const completion = await this.openai.chat.completions.create({
        messages,
        model,
        temperature: 0.7,
      });

      return completion.choices[0].message.content || '';
    } catch (error) {
      console.error('LLM API Call Error:', error);
      throw new InternalServerErrorException('AI 服务调用失败');
    }
  }
}
