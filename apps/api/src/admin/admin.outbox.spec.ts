import { ConflictException, NotFoundException } from '@nestjs/common';
import { AdminService } from './admin.service';
import { PrismaService } from '../database/prisma.service';
import { OutboxService } from '../outbox/outbox.service';

describe('AdminService outbox operations', () => {
  const findMany = jest.fn();
  const transaction = jest.fn();
  const findUnique = jest.fn();
  const updateMany = jest.fn();
  const auditCreate = jest.fn();
  const prisma = {
    outboxEvent: { findMany },
    $transaction: transaction,
  } as unknown as PrismaService;
  const outbox = {} as OutboxService;
  let service: AdminService;

  beforeEach(() => {
    findMany.mockReset();
    transaction.mockReset();
    findUnique.mockReset();
    updateMany.mockReset();
    auditCreate.mockReset();
    service = new AdminService(prisma, outbox);
  });

  it('lists events with a bounded status filter and cursor pagination', async () => {
    const rows = [{ id: 'event-2' }];
    findMany.mockResolvedValue(rows);
    await expect(service.listOutboxEvents({
      status: 'DEAD_LETTER' as never,
      limit: 1,
      cursor: 'event-1',
    })).resolves.toEqual({ items: rows, nextCursor: 'event-2' });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: 'DEAD_LETTER' },
      take: 1,
      cursor: { id: 'event-1' },
      skip: 1,
    }));
  });

  it('replays a dead-letter event and records the admin audit in one transaction', async () => {
    findUnique.mockResolvedValue({
      id: 'event-1', status: 'DEAD_LETTER', attempts: 8, lastError: 'failed',
    });
    updateMany.mockResolvedValue({ count: 1 });
    auditCreate.mockResolvedValue({});
    const tx = {
      outboxEvent: { findUnique, updateMany },
      adminAuditLog: { create: auditCreate },
    };
    transaction.mockImplementation(async (callback: (value: unknown) => Promise<unknown>) => callback(tx));

    await expect(service.replayDeadLetter('admin-1', 'event-1')).resolves.toEqual({
      queued: true, eventId: 'event-1',
    });
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'event-1', status: 'DEAD_LETTER' },
      data: expect.objectContaining({ status: 'PENDING', attempts: 0, lastError: null }),
    }));
    expect(auditCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        actorUserId: 'admin-1',
        action: 'OUTBOX_EVENT_REPLAYED',
        entityType: 'OUTBOX_EVENT',
        entityId: 'event-1',
      }),
    }));
  });

  it('does not replay an event that is not dead-lettered', async () => {
    findUnique.mockResolvedValue({ id: 'event-2', status: 'PENDING' });
    const tx = { outboxEvent: { findUnique, updateMany }, adminAuditLog: { create: auditCreate } };
    transaction.mockImplementation(async (callback: (value: unknown) => Promise<unknown>) => callback(tx));
    await expect(service.replayDeadLetter('admin-1', 'event-2')).rejects.toBeInstanceOf(ConflictException);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('returns not found for an unknown event', async () => {
    findUnique.mockResolvedValue(null);
    const tx = { outboxEvent: { findUnique, updateMany }, adminAuditLog: { create: auditCreate } };
    transaction.mockImplementation(async (callback: (value: unknown) => Promise<unknown>) => callback(tx));
    await expect(service.replayDeadLetter('admin-1', 'missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});
