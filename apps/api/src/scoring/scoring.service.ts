import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Prisma, PredictionStatus } from '@prisma/client';
import { isDeepStrictEqual } from 'node:util';
import { PrismaService } from '../database/prisma.service';

interface ExactMatchRule {
  type: 'EXACT_MATCH';
  correctPoints: number;
  incorrectPoints: number;
}

@Injectable()
export class ScoringService {
  constructor(private readonly prisma: PrismaService) {}

  async scoreVerifiedContest(contestId: string): Promise<{ scored: number }> {
    return this.prisma.$transaction(async (tx) => {
      const contest = await tx.contest.findUnique({ where: { id: contestId } });
      if (!contest) throw new NotFoundException('Contest not found');
      if (contest.status === 'SCORED') return { scored: 0 };
      if (contest.status !== 'VERIFIED' || contest.verifiedResult === null) {
        throw new UnprocessableEntityException('Only verified contests can be scored');
      }

      const rule = contest.scoringRule as unknown as ExactMatchRule;
      if (
        rule.type !== 'EXACT_MATCH' ||
        !Number.isInteger(rule.correctPoints) ||
        !Number.isInteger(rule.incorrectPoints)
      ) {
        throw new UnprocessableEntityException('Unsupported or invalid scoring rule');
      }

      const predictions = await tx.prediction.findMany({
        where: { contestId, status: PredictionStatus.ACTIVE },
      });
      const ledgerRows = predictions.map((prediction) => {
        const payload = prediction.payload as Prisma.JsonObject;
        const correct = isDeepStrictEqual(payload.answer, contest.verifiedResult);
        const points = correct ? rule.correctPoints : rule.incorrectPoints;
        return {
          userId: prediction.userId,
          contestId,
          type: points < 0 ? 'ADJUSTMENT' as const : 'EARNED' as const,
          points,
          scoringVersion: contest.scoringVersion,
          referenceKey: `${contestId}:${prediction.userId}:v${contest.scoringVersion}`,
          explanation: correct ? 'Prediction matched the verified result' : 'Prediction did not match the verified result',
        };
      });

      for (let index = 0; index < predictions.length; index += 1) {
        await tx.prediction.update({
          where: { id: predictions[index].id },
          data: {
            isCorrect: isDeepStrictEqual(
              (predictions[index].payload as Prisma.JsonObject).answer,
              contest.verifiedResult,
            ),
            awardedPoints: ledgerRows[index].points,
          },
        });
      }

      const inserted = await tx.pointLedgerEntry.createMany({
        data: ledgerRows,
        skipDuplicates: true,
      });
      await tx.contest.update({
        where: { id: contestId },
        data: { status: 'SCORED' },
      });
      return { scored: inserted.count };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}
