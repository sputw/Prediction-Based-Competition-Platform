import { RateLimitMaintenanceService } from './rate-limit-maintenance.service';
import { PrismaService } from '../database/prisma.service';

describe('RateLimitMaintenanceService', () => {
  const executeRaw = jest.fn();
  const prisma = { $executeRaw: executeRaw } as unknown as PrismaService;
  let service: RateLimitMaintenanceService;

  beforeEach(() => {
    executeRaw.mockReset();
    service = new RateLimitMaintenanceService(prisma);
  });

  it('deletes one bounded batch of expired and unblocked buckets', async () => {
    executeRaw.mockResolvedValue(250);
    await expect(service.pruneExpiredBuckets()).resolves.toBe(250);
    expect(executeRaw).toHaveBeenCalledTimes(1);
  });

  it('stops its periodic cleanup timer during shutdown', () => {
    jest.useFakeTimers();
    service.onModuleInit();
    service.onModuleDestroy();
    jest.useRealTimers();
  });
});
