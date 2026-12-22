import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule, ObserveInstrument } from './app.module.js';
import { appOptions, configureSecurity } from './security.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    ...appOptions,
    instrument: ObserveInstrument,
  });
  configureSecurity(app);
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
