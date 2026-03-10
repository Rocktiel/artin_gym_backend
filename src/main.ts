import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import basicAuth from 'express-basic-auth';
import { ThrottlerGuard } from '@nestjs/throttler';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.enableCors({
    // origin: configService.get('ALLOWED_ORIGINS')?.split(',') || [
    //   'http://localhost:5173',
    //   'http://localhost:3000',
    // ],
    origin: true,
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'ngrok-skip-browser-warning',
    ],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      stopAtFirstError: true, // Bu aktifse sadece ilk hatayı gösterir
    }),
  );

  //swagger güvenliğin ayarlanması
  app.use(
    '/docs',
    basicAuth({
      users: { admin: configService.get('SWAGGER_PASSWORD') || '1234' },
      challenge: true,
    }),
  );

  //swagger
  const config = new DocumentBuilder()
    .setTitle('ArtinGYM Backend API')
    .setDescription('The ArtinGYM Backend API description')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        in: 'header',
      },
      'access-token',
    )
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, documentFactory, {
    customSiteTitle: 'ArtinGYM Backend API',
  });

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();
