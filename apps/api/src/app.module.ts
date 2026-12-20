import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module';
import { AdsModule } from './ads/ads.module';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { PrismaService } from './database/prisma.service';
import { ContestsModule } from './contests/contests.module';
import { PredictionsModule } from './contests/predictions.module';
import { ProfileModule } from './profile/profile.module';
import { LeaderboardsModule } from './leaderboards/leaderboards.module';
import { HealthModule } from './health/health.module';
import { OutboxModule } from './outbox/outbox.module';
import { PostgresThrottlerStorage } from './rate-limiting/postgres-throttler.storage';
import { RateLimitMaintenanceService } from './rate-limiting/rate-limit-maintenance.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] }),
    ThrottlerModule.forRootAsync({
      imports: [DatabaseModule],
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => ({
        throttlers: [{ ttl: 60_000, limit: 60 }],
        storage: new PostgresThrottlerStorage(prisma),
      }),
    }),
    DatabaseModule,
    AuthModule,
    ContestsModule,
    PredictionsModule,
    ProfileModule,
    AdminModule,
    AdsModule,
    LeaderboardsModule,
    HealthModule,
    OutboxModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    RateLimitMaintenanceService,
  ],
})
export class AppModule {}
