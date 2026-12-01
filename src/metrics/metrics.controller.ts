import { Controller, Get, Header, OnModuleInit } from '@nestjs/common';
import * as client from '@prometheus-io/client';

@Controller('metrics')
export class MetricsController implements OnModuleInit {

  async onModuleInit() {
    client.collectDefaultMetrics({ prefix: 'prometheus' });
  }

  @Get()
  @Header('Content-Type', client.register.contentType)
  getMetrics(): Promise<string> {
    return client.register.metrics();
  }
}

