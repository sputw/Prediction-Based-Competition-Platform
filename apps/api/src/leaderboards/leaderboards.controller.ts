import { Controller, Get, Param, Query } from '@nestjs/common';
import { LeaderboardsService } from './leaderboards.service';

@Controller('leaderboards')
export class LeaderboardsController {
  constructor(private readonly leaderboardsService: LeaderboardsService) {}

  @Get(':period')
  get(@Param('period') period: string, @Query('limit') limit?: string) {
    const parsedLimit = limit ? Number(limit) : 50;
    return this.leaderboardsService.get(period, Number.isFinite(parsedLimit) ? parsedLimit : 50);
  }
}
