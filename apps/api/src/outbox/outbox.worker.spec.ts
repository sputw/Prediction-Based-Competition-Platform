import { OutboxWorker } from './outbox.worker';
import { PrismaService } from '../database/prisma.service';
import { ScoringService } from '../scoring/scoring.service';

describe('OutboxWorker', () => {
  const queryRaw = jest.fn();
  const updateMany = jest.fn();
  const prisma = { $queryRaw: queryRaw, outboxEvent: { updateMany } } as unknown as PrismaService;
  const score = jest.fn();
  const scoring = { scoreVerifiedContest: score } as unknown as ScoringService;
  let worker: OutboxWorker;

  beforeEach(() => {
    queryRaw.mockReset();
    updateMany.mockReset();
    score.mockReset();
    worker = new OutboxWorker(prisma, scoring);
  });

  it('claims and completes a verified-result event', async () => {
    queryRaw.mockResolvedValue([{
      id: 'event-1', eventType: 'CONTEST_RESULT_VERIFIED',
      aggregateId: 'contest-1', payload: {}, attempts: 1,
    }]);
    score.mockResolvedValue({ scored: 3 });
    updateMany.mockResolvedValue({ count: 1 });

    await expect(worker.processBatch()).resolves.toBe(1);
    expect(score).toHaveBeenCalledWith('contest-1');
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 'event-1', status: 'PROCESSING' }),
      data: expect.objectContaining({ status: 'COMPLETED' }),
    }));
  });

  it('retries failed events and releases their lease', async () => {
    queryRaw.mockResolvedValue([{
      id: 'event-2', eventType: 'CONTEST_RESULT_VERIFIED',
      aggregateId: 'contest-2', payload: {}, attempts: 1,
    }]);
    score.mockRejectedValue(new Error('temporary failure'));
    updateMany.mockResolvedValue({ count: 1 });

    await expect(worker.processBatch()).resolves.toBe(1);
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 'event-2' }),
      data: expect.objectContaining({
        status: 'PENDING', lockedAt: null, lockedBy: null, lastError: 'temporary failure',
      }),
    }));
  });

  it('moves events to the dead-letter state after eight attempts', async () => {
    queryRaw.mockResolvedValue([{
      id: 'event-3', eventType: 'UNSUPPORTED',
      aggregateId: 'aggregate-3', payload: {}, attempts: 8,
    }]);
    updateMany.mockResolvedValue({ count: 1 });

    await expect(worker.processBatch()).resolves.toBe(1);
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 'event-3' }),
      data: expect.objectContaining({ status: 'DEAD_LETTER' }),
    }));
  });
});
