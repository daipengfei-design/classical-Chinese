import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { UsersModule } from '../users/users.module';
import { PoetryModule } from '../poetry/poetry.module';
import { ElasticsearchModule } from '../elasticsearch/elasticsearch.module';
import { AuditModule } from '../audit/audit.module';
import { Poem } from '../entities/poem.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Poem]),
    UsersModule, 
    PoetryModule, 
    ElasticsearchModule, 
    AuditModule
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
