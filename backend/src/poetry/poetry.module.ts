import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PoetryController } from './poetry.controller';
import { PoetryService } from './poetry.service';
import { Poem } from '../entities/poem.entity';
import { Author } from '../entities/author.entity';
import { AiModule } from '../ai/ai.module';
import { ElasticsearchModule } from '../elasticsearch/elasticsearch.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Poem, Author]),
    forwardRef(() => AiModule),
    ElasticsearchModule,
  ],
  controllers: [PoetryController],
  providers: [PoetryService],
  exports: [PoetryService],
})
export class PoetryModule {}
