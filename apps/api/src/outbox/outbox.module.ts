import { Module } from '@nestjs/common';
import { ScoringModule } from '../scoring/scoring.module';
import { OutboxService } from './outbox.service';
import { OutboxWorker } from './outbox.worker';

@Module({
  imports: [ScoringModule],
  providers: [OutboxService, OutboxWorker],
  exports: [OutboxService],
})
export class OutboxModule {}
