import { Injectable, Inject, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Poem } from '../entities/poem.entity';
import { ElasticsearchService } from '../elasticsearch/elasticsearch.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectRepository(Poem)
    private poemRepository: Repository<Poem>,
    private readonly elasticsearchService: ElasticsearchService,
    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
    private readonly auditService: AuditService,
    private dataSource: DataSource,
  ) {}

  /**
   * 全量同步 MySQL 数据到 Elasticsearch
   */
  async reindexAll(userId: string, ip: string) {
    this.logger.log('Starting full reindex...');
    const startTime = Date.now();
    
    const batchSize = 1000;
    let offset = 0;
    const totalCount = await this.poemRepository.count();
    let successCount = 0;

    while (offset < totalCount) {
      const poems = await this.poemRepository.find({
        skip: offset,
        take: batchSize,
        order: { id: 'ASC' },
      });

      if (poems.length === 0) break;

      const esDocs = poems.map(poem => {
        let paragraphs = poem.paragraphs as any;
        if (typeof paragraphs === 'string') {
          try {
            paragraphs = JSON.parse(paragraphs);
          } catch (e) {
            paragraphs = paragraphs.split('\n').filter((p: string) => p.trim());
          }
        }

        let paragraphs_s = poem.paragraphs_s as any;
        if (typeof paragraphs_s === 'string') {
          try {
            paragraphs_s = JSON.parse(paragraphs_s);
          } catch (e) {
            paragraphs_s = paragraphs_s.split('\n').filter((p: string) => p.trim());
          }
        }

        return {
          id: poem.id,
          title: poem.title,
          title_s: poem.title_s,
          author: poem.author,
          author_s: poem.author_s,
          dynasty: poem.dynasty,
          paragraphs: paragraphs,
          paragraphs_s: paragraphs_s,
          content_search: poem.content_search,
          content_search_s: poem.content_search_s,
          pinyin_title: poem.pinyin_title,
          initials_title: poem.initials_title,
          pinyin_author: poem.pinyin_author,
          initials_author: poem.initials_author,
          tags: poem.tags,
          type: poem.type,
          translation: poem.translation,
          appreciation: poem.appreciation,
        };
      });

      await this.elasticsearchService.bulkIndex(esDocs);
      successCount += esDocs.length;
      offset += batchSize;
      this.logger.log(`Synced ${successCount}/${totalCount} poems...`);
    }

    const duration = Date.now() - startTime;
    await this.auditService.log({
      action: 'SYNC',
      module: 'SYSTEM',
      details: { total: totalCount, success: successCount, duration: `${duration}ms` },
      user_id: userId,
      ip_address: ip,
    });

    return { total: totalCount, success: successCount, duration: `${duration}ms` };
  }

  /**
   * 清理所有缓存
   */
  async clearAllCache(userId: string, ip: string) {
    // cache-manager v5+ reset logic
    const cm = this.cacheManager as any;
    try {
      if (typeof cm.reset === 'function') {
        await cm.reset();
      } else if (typeof cm.clear === 'function') {
        await cm.clear();
      } else if (cm.store && typeof cm.store.reset === 'function') {
        await cm.store.reset();
      } else if (cm.stores && Array.isArray(cm.stores)) {
        for (const store of cm.stores) {
          if (typeof store.clear === 'function') await store.clear();
          else if (typeof store.reset === 'function') await store.reset();
        }
      }
    } catch (e) {
      this.logger.error(`Failed to clear cache: ${e.message}`);
    }
    await this.auditService.log({
      action: 'CLEAR_CACHE',
      module: 'SYSTEM',
      details: { scope: 'ALL' },
      user_id: userId,
      ip_address: ip,
    });
    return { message: 'All cache cleared' };
  }

  /**
   * 获取审计日志
   */
  async getAuditLogs(page: number, limit: number) {
    return this.auditService.findAll(page, limit);
  }
}
