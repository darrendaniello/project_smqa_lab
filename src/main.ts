import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { collectDefaultMetrics } from '@prometheus-io/client';

async function bootstrap() {
  collectDefaultMetrics();
  const app = await NestFactory.create(AppModule);
  const port = process.env.PORT || 3030;
  await app.listen(port);
  console.log(`Boonese Gaming Backend is running on http://localhost:${port}`);
}
bootstrap();
