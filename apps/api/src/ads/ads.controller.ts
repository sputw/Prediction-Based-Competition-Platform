import { Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { AdEventType } from '@prisma/client';
import { AdsService } from './ads.service';

@Controller('ads')
export class AdsController {
  constructor(private readonly adsService: AdsService) {}

  @Get(':placement')
  list(@Param('placement') placement: string) {
    return this.adsService.listActive(placement);
  }

  @Post(':id/impression')
  impression(@Param('id') id: string, @Headers('idempotency-key') key: string) {
    return this.adsService.recordEvent(id, AdEventType.IMPRESSION, key);
  }

  @Post(':id/click')
  click(@Param('id') id: string, @Headers('idempotency-key') key: string) {
    return this.adsService.recordEvent(id, AdEventType.CLICK, key);
  }
}
