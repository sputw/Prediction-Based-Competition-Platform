import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PredictionsService {
  constructor(private readonly prisma: PrismaService) {}

  async submit(userId: string, slug: string, payload: Record<string, unknown>, idempotencyKey: string) {
    if (!idempotencyKey || idempotencyKey.length > 100) {
      throw new UnprocessableEntityException('A valid Idempotency-Key header is required');
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const contest = await tx.contest.findUnique({ where: { slug } });
        if (!contest) throw new NotFoundException('Contest not found');

        const replay = await tx.prediction.findFirst({
          where: { userId, idempotencyKey },
          select: { id: true, contestId: true, version: true, payload: true, submittedAt: true },
        });
        if (replay) {
          if (replay.contestId !== contest.id) {
            throw new ConflictException('Idempotency key has already been used for another contest');
          }
          return replay;
        }
        const now = new Date();
        if (!['OPEN', 'SCHEDULED'].includes(contest.status) || now < contest.opensAt || now >= contest.locksAt) {
          throw new ConflictException('This contest is not accepting predictions');
        }

        if (contest.status === 'SCHEDULED') {
          await tx.contest.update({ where: { id: contest.id }, data: { status: 'OPEN' } });
        }

        const previous = await tx.prediction.findFirst({
          where: { userId, contestId: contest.id, status: 'ACTIVE' },
          orderBy: { version: 'desc' },
        });
        if (previous) {
          await tx.prediction.update({
            where: { id: previous.id },
            data: { status: 'SUPERSEDED' },
          });
        }

        return tx.prediction.create({
          data: {
            userId,
            contestId: contest.id,
            version: (previous?.version ?? 0) + 1,
            payload: payload as Prisma.InputJsonValue,
            idempotencyKey,
          },
          select: { id: true, contestId: true, version: true, payload: true, submittedAt: true },
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException || error instanceof UnprocessableEntityException) {
        throw error;
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) {
        throw new ConflictException('A prediction with this idempotency key or version already exists');
      }
      throw error;
    }
  }

  listMine(userId: string) {
    return this.prisma.prediction.findMany({
      where: { userId },
      select: {
        id: true,
        version: true,
        payload: true,
        status: true,
        submittedAt: true,
        contest: { select: { slug: true, title: true, status: true, locksAt: true } },
      },
      orderBy: { submittedAt: 'desc' },
      take: 100,
    });
  }
}
