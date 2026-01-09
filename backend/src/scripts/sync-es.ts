import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { ElasticsearchService } from '../elasticsearch/elasticsearch.service';
import { DataSource } from 'typeorm';
import { Poem } from '../entities/poem.entity';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const esService = app.get(ElasticsearchService);
  const dataSource = app.get(DataSource);
  const poemRepo = dataSource.getRepository(Poem);

  console.log('Starting MySQL to Elasticsearch sync...');

  const batchSize = 1000;
  let offset = 0;
  let total = 0;

  // 获取总数
  const totalCount = await poemRepo.count();
  console.log(`Total poems to sync: ${totalCount}`);

  while (offset < totalCount) {
    const poems = await poemRepo.find({
      skip: offset,
      take: batchSize,
      order: { id: 'ASC' }, // 保证顺序
    });

    if (poems.length === 0) break;

    console.log(`Processing batch of ${poems.length} poems... First poem: ${poems[0].title}`);

    const esDocs = poems.map(poem => {
         // 保持 paragraphs 为数组，ES 可以很好地处理数组字段
         let paragraphs: any = poem.paragraphs;
         if (typeof paragraphs === 'string') {
           try {
             paragraphs = JSON.parse(paragraphs);
           } catch (e) {
             paragraphs = paragraphs.split('\n').filter((p: string) => p.trim());
           }
         }
 
         let paragraphs_s: any = poem.paragraphs_s;
         if (typeof paragraphs_s === 'string') {
           try {
             paragraphs_s = JSON.parse(paragraphs_s);
           } catch (e) {
             paragraphs_s = paragraphs_s.split('\n').filter((p: string) => p.trim());
           }
         }
 
         // 确保最终是数组格式
         if (!Array.isArray(paragraphs)) paragraphs = [];
         if (!Array.isArray(paragraphs_s)) paragraphs_s = [];

        return {
          id: poem.id,
          title: poem.title,
          title_s: poem.title_s,
          author: poem.author,
          author_s: poem.author_s,
          paragraphs: paragraphs,
          paragraphs_s: paragraphs_s,
          dynasty: poem.dynasty,
          type: poem.type,
          rhythmic: poem.rhythmic,
          pinyin_title: poem.pinyin_title,
          initials_title: poem.initials_title,
          pinyin_author: poem.pinyin_author,
          initials_author: poem.initials_author
        };
      });

    await esService.bulkIndex(esDocs);
    
    total += poems.length;
    offset += batchSize;
    console.log(`Synced ${total} / ${totalCount} poems...`);
  }

  console.log('Sync completed successfully!');
  await app.close();
}

bootstrap();
