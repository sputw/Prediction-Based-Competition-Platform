import { PostgresThrottlerStorage } from './postgres-throttler.storage';
import { PrismaService } from '../database/prisma.service';

describe('PostgresThrottlerStorage', () => {
  const queryRaw = jest.fn();
  const prisma = { $queryRaw: queryRaw } as unknown as PrismaService;
  let storage: PostgresThrottlerStorage;

  beforeEach(() => {
    queryRaw.mockReset();
    storage = new PostgresThrottlerStorage(prisma);
  });

  it('returns the atomic shared counter and block state', async () => {
    queryRaw.mockResolvedValue([
      { totalHits: 7, timeToExpire: 42_000, isBlocked: true, timeToBlockExpire: 12_000 },
    ]);
    await expect(storage.increment('192.0.2.1', 60_000, 6, 30_000, 'default')).resolves.toEqual({
      totalHits: 7, timeToExpire: 42_000, isBlocked: true, timeToBlockExpire: 12_000,
    });
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it('fails closed when the shared database store is unavailable', async () => {
    queryRaw.mockRejectedValue(new Error('database unavailable'));
    await expect(storage.increment('192.0.2.1', 60_000, 6, 30_000, 'default')).rejects.toThrow(
      'database unavailable',
    );
  });

  it('rejects an unexpected empty database result', async () => {
    queryRaw.mockResolvedValue([]);
    await expect(storage.increment('192.0.2.1', 60_000, 6, 30_000, 'default')).rejects.toThrow(
      'Rate-limit storage did not return an updated bucket',
    );
  });
});
