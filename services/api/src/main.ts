import 'reflect-metadata';
import fs from 'node:fs';
import path from 'node:path';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { DevLoggerService } from './common/logger/dev-logger.service';

function loadLocalEnv(): void {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(__dirname, '../.env'),
    path.resolve(__dirname, '../../../.env'),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      const val = line.slice(eq + 1).trim();
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
    break;
  }
}

async function bootstrap() {
  loadLocalEnv();
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const logger = app.get(DevLoggerService);
  app.useLogger(logger);

  app.use((req: any, res: any, next: () => void) => {
    const start = Date.now();
    res.on('finish', () => {
      const ms = Date.now() - start;
      const msg = `${req.method} ${req.originalUrl ?? req.url} -> ${res.statusCode} (${ms}ms)`;
      if (res.statusCode >= 500) {
        logger.error(msg, undefined, 'HTTP');
      } else if (res.statusCode >= 400) {
        logger.warn(msg, 'HTTP');
      } else {
        logger.info(msg, 'HTTP');
      }
    });
    next();
  });

  app.use(helmet());
  const corsOrigins = (
    process.env.CORS_ORIGIN ??
    'http://localhost:3000,http://127.0.0.1:8081,http://127.0.0.1:8082,http://localhost:8081,http://localhost:8082'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      if (!origin) return callback(null, true);
      if (corsOrigins.includes(origin)) return callback(null, true);
      if (
        process.env.NODE_ENV !== 'production' &&
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Kid T API')
    .setDescription('Kid T — Kids Transport & Tracking Platform API (Slot 2 Foundation)')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port);
  logger.info(
    `Kid T API listening on http://localhost:${port}/api/v1 (logs -> ${logger.getLogFilePath()})`,
    'Bootstrap',
  );
}

bootstrap();
