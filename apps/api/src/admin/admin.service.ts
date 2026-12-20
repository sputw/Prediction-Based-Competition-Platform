import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ContestCategory, ContestStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { OutboxService } from '../outbox/outbox.service';
import { CreateContestDto } from './dto/create-contest.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
  ) {}

  async createContest(actorUserId: string, dto: CreateContestDto) {
    const opensAt = new Date(dto.opensAt);
    const locksAt = new Date(dto.locksAt);
    if (!Number.isFinite(opensAt.getTime()) || !Number.isFinite(locksAt.getTime()) || locksAt <= opensAt) {
      throw new BadRequestException('Contest lock time must be later than its opening time');
    }
    if (
      dto.scoringRule.type !== 'EXACT_MATCH' ||
      !Number.isInteger(dto.scoringRule.correctPoints) ||
      !Number.isInteger(dto.scoringRule.incorrectPoints) ||
      Math.abs(dto.scoringRule.correctPoints) > 10000 ||
      Math.abs(dto.scoringRule.incorrectPoints) > 10000
    ) {
      throw new BadRequestException('Invalid scoring rule');
    }

    return this.prisma.$transaction(async (tx) => {
      const category = await tx.category.upsert({
        where: { key: dto.category as ContestCategory },
        create: { key: dto.category as ContestCategory, label: dto.category.replaceAll('_', ' ') },
        update: {},
      });
      const contest = await tx.contest.create({
        data: {
          slug: dto.slug,
          title: dto.title,
          description: dto.description,
          categoryId: category.id,
          status: ContestStatus.SCHEDULED,
          opensAt,
          locksAt,
          scoringRule: dto.scoringRule as Prisma.InputJsonValue,
          resultSource: dto.resultSource,
        },
      });
      await tx.adminAuditLog.create({
        data: {
          actorUserId,
          action: 'CONTEST_CREATED',
          entityType: 'CONTEST',
          entityId: contest.id,
          after: { slug: contest.slug, status: contest.status },
        },
      });
      return contest;
    });
  }

  async verifyResult(actorUserId: string, contestId: string, result: unknown) {
    const contest = await this.prisma.contest.findUnique({ where: { id: contestId } });
    if (!contest) throw new NotFoundException('Contest not found');
    if (contest.status === 'SCORED') return { queued: false, scored: 0 };
    const dedupeKey = contestId + ':verified:v' + contest.scoringVersion;
    if (contest.status === 'VERIFIED') {
      const event = await this.prisma.outboxEvent.upsert({
        where: { dedupeKey },
        create: {
          eventType: 'CONTEST_RESULT_VERIFIED',
          aggregateId: contestId,
          payload: { contestId, scoringVersion: contest.scoringVersion },
          dedupeKey,
        },
        update: {},
      });
      return { queued: true, eventId: event.id };
    }
    if (contest.locksAt > new Date() || !['SCHEDULED', 'OPEN', 'LOCKED', 'PENDING_RESULT', 'RESULT_PROPOSED'].includes(contest.status)) {
      throw new BadRequestException('Contest must be locked before its result can be verified');
    }

    const event = await this.prisma.$transaction(async (tx) => {
      await tx.contest.update({
        where: { id: contestId },
        data: {
          status: ContestStatus.VERIFIED,
          verifiedResult: result as Prisma.InputJsonValue,
          verifiedAt: new Date(),
        },
      });
      await tx.adminAuditLog.create({
        data: {
          actorUserId,
          action: 'CONTEST_RESULT_VERIFIED',
          entityType: 'CONTEST',
          entityId: contestId,
          before: { status: contest.status, verifiedResult: contest.verifiedResult ?? null },
          after: { status: ContestStatus.VERIFIED, verifiedResult: result as Prisma.InputJsonValue },
        },
      });
      return this.outbox.enqueue(tx, {
        eventType: 'CONTEST_RESULT_VERIFIED',
        aggregateId: contestId,
        payload: { contestId, scoringVersion: contest.scoringVersion },
        dedupeKey,
      });
    });

    return { queued: true, eventId: event.id };
  }
}
