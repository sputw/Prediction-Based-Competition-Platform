import { ConflictException, UnprocessableEntityException } from '@nestjs/common';
import { PredictionsService } from './predictions.service';
import type { PrismaService } from '../database/prisma.service';

describe('PredictionsService', () => {
  let service: PredictionsService;
  let prisma: {
    $transaction: jest.Mock;
    contest: { findUnique: jest.Mock; update: jest.Mock };
    prediction: { findFirst: jest.Mock; update: jest.Mock; create: jest.Mock };
  };
  let tx: {
    contest: { findUnique: jest.Mock; update: jest.Mock };
    prediction: { findFirst: jest.Mock; update: jest.Mock; create: jest.Mock };
  };

  const contest = {
    id: 'contest-1',
    status: 'OPEN',
    opensAt: new Date(Date.now() - 60_000),
    locksAt: new Date(Date.now() + 60_000),
  };

  beforeEach(() => {
    tx = {
      contest: {
        findUnique: jest.fn().mockResolvedValue(contest),
        update: jest.fn().mockResolvedValue(contest),
      },
      prediction: {
        findFirst: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue({}),
        create: jest.fn().mockResolvedValue({ id: 'prediction-1', version: 1 }),
      },
    };
    prisma = {
      $transaction: jest.fn((callback: (client: typeof tx) => Promise<unknown>) => callback(tx)),
      contest: tx.contest,
      prediction: tx.prediction,
    };
    service = new PredictionsService(prisma as unknown as PrismaService);
  });

  it('requires an idempotency key', async () => {
    await expect(service.submit('user-1', 'contest', { answer: 'A' }, '')).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects predictions after the contest is locked', async () => {
    tx.contest.findUnique.mockResolvedValue({ ...contest, status: 'LOCKED' });
    await expect(
      service.submit('user-1', 'contest', { answer: 'A' }, 'request-1'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('returns the original prediction for an idempotent replay', async () => {
    const replay = { id: 'prediction-previous', contestId: 'contest-1', version: 1 };
    tx.prediction.findFirst.mockResolvedValueOnce(replay);
    await expect(
      service.submit('user-1', 'contest', { answer: 'A' }, 'request-1'),
    ).resolves.toBe(replay);
    expect(tx.prediction.create).not.toHaveBeenCalled();
  });

  it('supersedes the previous active prediction and increments its version', async () => {
    const previous = { id: 'prediction-old', version: 2 };
    tx.prediction.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce(previous);
    await service.submit('user-1', 'contest', { answer: 'B' }, 'request-2');

    expect(tx.prediction.update).toHaveBeenCalledWith({
      where: { id: 'prediction-old' },
      data: { status: 'SUPERSEDED' },
    });
    expect(tx.prediction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ version: 3, idempotencyKey: 'request-2' }),
      }),
    );
  });
});
