import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // 设置全局路由前缀
  app.setGlobalPrefix('api');

  // 启用全局验证管道
  app.useGlobalPipes(new ValidationPipe({
    transform: true, // 自动转换类型 (例如 string -> number)
    whitelist: true, // 剔除 DTO 中未定义的属性
  }));

  // 允许跨域 (方便前端开发)
  app.enableCors();

  await app.listen(3000, '127.0.0.1');
  console.log(`Application is running on: ${await app.getUrl()}`);
}
bootstrap();
