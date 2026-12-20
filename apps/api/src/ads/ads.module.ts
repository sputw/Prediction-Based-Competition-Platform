import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/roles.guard';
import { SessionAuthGuard } from '../auth/session-auth.guard';
import { AdminAdsController } from './admin-ads.controller';
import { AdsController } from './ads.controller';
import { AdsService } from './ads.service';

@Module({
  imports: [AuthModule],
  controllers: [AdsController, AdminAdsController],
  providers: [AdsService, SessionAuthGuard, RolesGuard],
})
export class AdsModule {}
