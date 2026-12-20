import { Controller, Get, Param, Post, Body, UseGuards } from '@nestjs/common';
import { CurrentUserId } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SessionAuthGuard } from '../auth/session-auth.guard';
import { CreateAdCampaignDto } from './dto/create-ad-campaign.dto';
import { AdsService } from './ads.service';

@Controller('admin/ads')
@UseGuards(SessionAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminAdsController {
  constructor(private readonly adsService: AdsService) {}

  @Post('campaigns')
  create(@CurrentUserId() actorUserId: string, @Body() dto: CreateAdCampaignDto) {
    return this.adsService.createCampaign(actorUserId, dto);
  }

  @Post('campaigns/:id/activate')
  activate(@CurrentUserId() actorUserId: string, @Param('id') id: string) {
    return this.adsService.activateCampaign(actorUserId, id);
  }

  @Get('campaigns/:id/metrics')
  metrics(@Param('id') id: string) {
    return this.adsService.metrics(id);
  }
}
