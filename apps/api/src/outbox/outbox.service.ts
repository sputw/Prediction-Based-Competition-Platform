import { Injectable } from '@nestjs/common';
import { OutboxEvent, Prisma } from '@prisma/client';

@Injectable()
export class OutboxService {
  enqueue(
    tx: Prisma.TransactionClient,
    input: {
      eventType: string;
      aggregateId: string;
      payload: Prisma.InputJsonValue;
      dedupeKey: string;
    },
  ): Promise<OutboxEvent> {
    return tx.outboxEvent.upsert({
      where: { dedupeKey: input.dedupeKey },
      create: {
        eventType: input.eventType,
        aggregateId: input.aggregateId,
        payload: input.payload,
        dedupeKey: input.dedupeKey,
      },
      update: {},
    });
  }
}
