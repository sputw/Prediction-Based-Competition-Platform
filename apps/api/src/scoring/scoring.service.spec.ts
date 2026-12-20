import { UnprocessableEntityException } from '@nestjs/common';
import { ScoringService } from './scoring.service';
import type { PrismaService } from '../database/prisma.service';

describe('ScoringService', () => {
  let service: ScoringService;
  let prisma: { $transaction: jest.Mock };
  let tx: {
    contest: { findUnique: jest.Mock; update: jest.Mock };
    prediction: { findMany: jest.Mock; update: jest.Mock };
    pointLedgerEntry: { createMany: jest.Mock };
  };

  const verifiedContest = {
    id: 'contest-1',
    status: 'VERIFIED',
    verifiedResult: 'A',
    scoringVersion: 1,
    scoringRule: { type: 'EXACT_MATCH', correctPoints: 10, incorrectPoints: 0 },
  };

  beforeEach(() => {
    tx = {
      contest: {
        findUnique: jest.fn().mockResolvedValue(verifiedContest),
        update: jest.fn().mockResolvedValue({ status: 'SCORED' }),
      },
      prediction: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'prediction-1', userId: 'user-1', payload: { answer: 'A' } },
        ]),
        update: jest.fn().mockResolvedValue({}),
      },
      pointLedgerEntry: { createMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };
    prisma = {
      $transaction: jest.fn((callback: (client: typeof tx) => Promise<unknown>) => callback(tx)),
    };
    service = new ScoringService(prisma as unknown as PrismaService);
  });

  it('rejects scoring before result verification', async () => {
    tx.contest.findUnique.mockResolvedValue({ ...verifiedContest, status: 'LOCKED' });
    await expect(service.scoreVerifiedContest('contest-1')).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    expect(tx.pointLedgerEntry.createMany).not.toHaveBeenCalled();
  });

  it('awards exact-match points and records an immutable ledger entry', async () => {
    await expect(service.scoreVerifiedContest('contest-1')).resolves.toEqual({ scored: 1 });

    expect(tx.prediction.update).toHaveBeenCalledWith({
      where: { id: 'prediction-1' },
      data: { isCorrect: true, awardedPoints: 10 },
    });
    expect(tx.pointLedgerEntry.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          userId: 'user-1',
          contestId: 'contest-1',
          points: 10,
          referenceKey: 'contest-1:user-1:v1',
        }),
      ],
      skipDuplicates: true,
    });
    expect(tx.contest.update).toHaveBeenCalledWith({
      where: { id: 'contest-1' },
      data: { status: 'SCORED' },
    });
  });

  it('does not score a contest twice', async () => {
    tx.contest.findUnique.mockResolvedValue({ ...verifiedContest, status: 'SCORED' });
    await expect(service.scoreVerifiedContest('contest-1')).resolves.toEqual({ scored: 0 });
    expect(tx.prediction.findMany).not.toHaveBeenCalled();
    expect(tx.pointLedgerEntry.createMany).not.toHaveBeenCalled();
  });
});
