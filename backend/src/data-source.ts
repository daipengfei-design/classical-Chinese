import { DataSource } from 'typeorm';
import { Author } from './entities/author.entity';
import { Poem } from './entities/poem.entity';
import { User } from './entities/user.entity';
import { Favorite } from './entities/favorite.entity';
import { Note } from './entities/note.entity';
import * as dotenv from 'dotenv';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '123456',
  database: process.env.DB_DATABASE || 'classical_chinese',
  entities: [Poem, Author, User, Favorite, Note],
  synchronize: false, // 生产环境建议为 false，使用 migration
  logging: true,
  migrations: ['src/migrations/*.ts'],
  connectorPackage: 'mysql2',
  extra: {
    connectionLimit: 10, // 连接池限制
    waitForConnections: true,
    queueLimit: 0,
  },
  charset: 'utf8mb4',
});
