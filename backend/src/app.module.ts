import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PoetryModule } from './poetry/poetry.module';
import { Author } from './entities/author.entity';
import { Poem } from './entities/poem.entity';
import { User } from './entities/user.entity';
import { Favorite } from './entities/favorite.entity';
import { Note } from './entities/note.entity';
import { AuditLog } from './entities/audit-log.entity';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { FavoritesModule } from './favorites/favorites.module';
import { NotesModule } from './notes/notes.module';
import { AiModule } from './ai/ai.module';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-ioredis-yet';
import { ElasticsearchModule } from './elasticsearch/elasticsearch.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    ElasticsearchModule,
    // 缓存模块配置
    CacheModule.registerAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        store: await redisStore({
          host: configService.get('REDIS_HOST', 'localhost'),
          port: configService.get('REDIS_PORT', 6379),
          ttl: configService.get<number>('REDIS_TTL', 3600) * 1000, // 转换为毫秒
        }),
      }),
    }),
    // 配置模块，加载 .env 文件
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // 数据库连接配置
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),
        entities: [Author, Poem, User, Favorite, Note, AuditLog],
        synchronize: false, // 生产环境和已有数据库建议关闭 synchronize，改用 migrations
        migrationsRun: true, // 启动时自动运行迁移
        logging: true,
        charset: 'utf8mb4',
      }),
    }),
    PoetryModule,
    UsersModule,
    AuthModule,
    FavoritesModule,
    NotesModule,
    AiModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
