import { AdminService } from './admin.service';
import { PrismaService } from '../database/prisma.service';
import { OutboxService } from '../outbox/outbox.service';

describe('AdminService result verification outbox', () => {
  const findUnique = jest.fn();
  const upsert = jest.fn();
  const transaction = jest.fn();
  const enqueue = jest.fn();
  const prisma = {
    contest: { findUnique },
    outboxEvent: { upsert },
    $transaction: transaction,
  } as unknown as PrismaService;
  const outbox = { enqueue } as unknown as OutboxService;
  let service: AdminService;

  beforeEach(() => {
    findUnique.mockReset();
    upsert.mockReset();
    transaction.mockReset();
    enqueue.mockReset();
    service = new AdminService(prisma, outbox);
  });

  it('commits result verification and its outbox event in one transaction', async () => {
    const contest = {
      id: 'contest-1',
      status: 'LOCKED',
      locksAt: new Date(Date.now() - 60_000),
      scoringVersion: 2,
      verifiedResult: null,
    };
    findUnique.mockResolvedValue(contest);
    const tx = {
      contest: { update: jest.fn().mockResolvedValue({}) },
      adminAuditLog: { create: jest.fn().mockResolvedValue({}) },
    };
    const event = { id: 'event-1' };
    enqueue.mockResolvedValue(event);
    transaction.mockImplementation(async (callback: (value: unknown) => Promise<unknown>) => callback(tx));

    await expect(service.verifyResult('admin-1', 'contest-1', { answer: 'A' })).resolves.toEqual({
      queued: true,
      eventId: 'event-1',
    });
    expect(tx.contest.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'contest-1' },
      data: expect.objectContaining({ status: 'VERIFIED', verifiedResult: { answer: 'A' } }),
    }));
    expect(enqueue).toHaveBeenCalledWith(tx, expect.objectContaining({
      eventType: 'CONTEST_RESULT_VERIFIED',
      aggregateId: 'contest-1',
      dedupeKey: 'contest-1:verified:v2',
    }));
  });

  it('reuses the unique event when verification is retried', async () => {
    findUnique.mockResolvedValue({
      id: 'contest-2',
      status: 'VERIFIED',
      locksAt: new Date(Date.now() - 60_000),
      scoringVersion: 1,
    });
    upsert.mockResolvedValue({ id: 'existing-event' });

    await expect(service.verifyResult('admin-1', 'contest-2', { answer: 'B' })).resolves.toEqual({
      queued: true,
      eventId: 'existing-event',
    });
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { dedupeKey: 'contest-2:verified:v1' },
      update: {},
    }));
  });
});
