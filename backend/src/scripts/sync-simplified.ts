import { IsNull } from 'typeorm';
import { AppDataSource } from '../data-source';
import { Poem } from '../entities/poem.entity';
import { ChineseConverter } from '../common/utils/chinese-converter';

async function syncSimplified() {
  console.log('Starting simplified data synchronization...');
  
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }

  const poemRepository = AppDataSource.getRepository(Poem);
  const batchSize = 1000; // 增加批处理大小以提高效率
  let offset = 0;

  while (true) {
    // 查找还没有简体数据的记录
    const poems = await poemRepository.find({
      where: [
        { title_s: IsNull() },
        { author_s: IsNull() },
        { paragraphs_s: IsNull() }
      ],
      take: batchSize,
    });

    if (poems.length === 0) {
      break;
    }

    console.log(`Processing batch of ${poems.length} poems (Total processed: ${offset})...`);

    for (const poem of poems) {
      if (!poem.title_s) {
        poem.title_s = ChineseConverter.t2s(poem.title);
      }
      if (!poem.author_s) {
        poem.author_s = ChineseConverter.t2s(poem.author);
      }
      if (!poem.paragraphs_s && poem.paragraphs) {
        if (Array.isArray(poem.paragraphs)) {
          poem.paragraphs_s = poem.paragraphs.map(p => ChineseConverter.t2s(p));
        } else if (typeof poem.paragraphs === 'string') {
          // 处理散文等非数组格式
          poem.paragraphs_s = [ChineseConverter.t2s(poem.paragraphs)];
        }
      }
    }

    await poemRepository.save(poems);
    offset += poems.length;
  }

  console.log('Synchronization completed successfully!');
  await AppDataSource.destroy();
}

syncSimplified().catch(error => {
  console.error('Synchronization failed:', error);
  process.exit(1);
});
