import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { TransformInterceptor } from './common/interceptors/transform.interceptor.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn'],
  });

  // Prefijo global de la API
  app.setGlobalPrefix('api/v1');

  // Habilitar CORS para comunicación segura con el frontend
  app.enableCors({
    origin: [
      process.env.FRONTEND_URL ?? 'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002',
    ],
    credentials: true,
  });

  // Filtro global de excepciones unificadas
  app.useGlobalFilters(new HttpExceptionFilter());

  // Interceptor global para respuestas homogéneas
  app.useGlobalInterceptors(new TransformInterceptor(app.get(Reflector)));

  // Tubería global de validación de datos
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Configuración de OpenAPI / Swagger
  const swaggerEnabled = process.env.NODE_ENV !== 'production';

  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('SENA - Caracterización de Aprendices')
      .setDescription(
        'Información de servicios para el Portal de Caracterización, Bienestar al Aprendiz y Dirección Regional.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = process.env.PORT ?? 4000;
  await app.listen(port);

  process.stdout.write(`
Servidor Backend corriendo en: http://localhost:${port}/api/v1
${swaggerEnabled ? `Documentación Swagger: http://localhost:${port}/api/docs` : ''}

`);
}

await bootstrap();
