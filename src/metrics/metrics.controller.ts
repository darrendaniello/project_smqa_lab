import { Controller, Get, Header } from '@nestjs/common';
import { register, contentType } from '@prometheus-io/client';

@Controller('metrics')
export class MetricsController {
  @Get()
  @Header('Content-Type', contentType)
  async getMetrics() {
    return await register.metrics();
  }
}
