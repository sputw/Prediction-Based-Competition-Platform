import { OutboxService } from './outbox.service';
import { Prisma } from '@prisma/client';

describe('OutboxService', () => {
  it('writes an event using the caller transaction', async () => {
    const upsert = jest.fn().mockResolvedValue({ id: 'event-1' });
    const tx = { outboxEvent: { upsert } } as unknown as Prisma.TransactionClient;
    const service = new OutboxService();

    await expect(service.enqueue(tx, {
      eventType: 'CONTEST_RESULT_VERIFIED',
      aggregateId: 'contest-1',
      payload: { result: 'A' },
      dedupeKey: 'contest-1:verified:v1',
    })).resolves.toEqual({ id: 'event-1' });
    expect(upsert).toHaveBeenCalledWith({
      where: { dedupeKey: 'contest-1:verified:v1' },
      create: {
        eventType: 'CONTEST_RESULT_VERIFIED',
        aggregateId: 'contest-1',
        payload: { result: 'A' },
        dedupeKey: 'contest-1:verified:v1',
      },
      update: {},
    });
  });
});
