import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SessionAuthGuard } from '../auth/session-auth.guard';
import { PredictionsController } from './predictions.controller';
import { PredictionsService } from './predictions.service';

@Module({
  imports: [AuthModule],
  controllers: [PredictionsController],
  providers: [PredictionsService, SessionAuthGuard],
})
export class PredictionsModule {}
