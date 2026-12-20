import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUserId } from '../auth/current-user.decorator';
import { SessionAuthGuard } from '../auth/session-auth.guard';
import { SubmitPredictionDto } from './dto/submit-prediction.dto';
import { PredictionsService } from './predictions.service';

@Controller()
@UseGuards(SessionAuthGuard)
export class PredictionsController {
  constructor(private readonly predictionsService: PredictionsService) {}

  @Post('contests/:slug/predictions')
  submit(
    @CurrentUserId() userId: string,
    @Param('slug') slug: string,
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() dto: SubmitPredictionDto,
  ) {
    return this.predictionsService.submit(userId, slug, dto.payload, idempotencyKey);
  }

  @Get('me/predictions')
  listMine(@CurrentUserId() userId: string) {
    return this.predictionsService.listMine(userId);
  }
}
