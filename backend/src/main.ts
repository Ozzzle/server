import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // DTO에 적힌 규칙으로 요청을 검사하고, 모르는 필드는 버린다
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // 웹 클라이언트에서 오는 요청 허용
  app.enableCors({
    origin: ['http://localhost:8081', 'https://ozzzle.github.io'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Swagger(/docs): 개발 환경에서만 켠다. 운영에서 시연용으로 켜려면 SWAGGER_ENABLED=true
  if (
    process.env.NODE_ENV !== 'production' ||
    process.env.SWAGGER_ENABLED === 'true'
  ) {
    const config = new DocumentBuilder()
      .setTitle('Ozzzle API')
      .setVersion('0.1')
      .addBearerAuth()
      .build();
    SwaggerModule.setup(
      'docs',
      app,
      SwaggerModule.createDocument(app, config),
      {
        swaggerOptions: { persistAuthorization: true },
      },
    );
  }

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
