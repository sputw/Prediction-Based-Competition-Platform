import { Injectable, BadRequestException } from '@nestjs/common';
import { startOfDay, startOfMonth, startOfWeek } from 'date-fns';
import { fromZonedTime, toZonedTime } from 'date-fns-tz';
import { PrismaService } from '../database/prisma.service';

export type LeaderboardPeriod = 'daily' | 'weekly' | 'monthly';

@Injectable()
export class LeaderboardsService {
  constructor(private readonly prisma: PrismaService) {}

  async get(period: string, limit = 50) {
    if (!['daily', 'weekly', 'monthly'].includes(period)) {
      throw new BadRequestException('Period must be daily, weekly, or monthly');
    }
    const timezone = process.env.PLATFORM_TIMEZONE ?? 'Asia/Kolkata';
    const now = new Date();
    const localNow = toZonedTime(now, timezone);
    const localStart =
      period === 'daily'
        ? startOfDay(localNow)
        : period === 'weekly'
          ? startOfWeek(localNow, { weekStartsOn: 1 })
          : startOfMonth(localNow);
    const startAt = fromZonedTime(localStart, timezone);

    const [points, predictions, resolved, correct] = await Promise.all([
      this.prisma.pointLedgerEntry.groupBy({
        by: ['userId'],
        where: { createdAt: { gte: startAt, lte: now } },
        _sum: { points: true },
      }),
      this.prisma.prediction.groupBy({
        by: ['userId'],
        where: { submittedAt: { gte: startAt, lte: now }, status: 'ACTIVE' },
        _count: { _all: true },
      }),
      this.prisma.prediction.groupBy({
        by: ['userId'],
        where: { submittedAt: { gte: startAt, lte: now }, status: 'ACTIVE', isCorrect: { not: null } },
        _count: { _all: true },
      }),
      this.prisma.prediction.groupBy({
        by: ['userId'],
        where: { submittedAt: { gte: startAt, lte: now }, status: 'ACTIVE', isCorrect: true },
        _count: { _all: true },
      }),
    ]);

    const predictionCounts = new Map(predictions.map((row) => [row.userId, row._count._all]));
    const resolvedCounts = new Map(resolved.map((row) => [row.userId, row._count._all]));
    const correctCounts = new Map(correct.map((row) => [row.userId, row._count._all]));
    const ranking = points.map((row) => {
      const count = predictionCounts.get(row.userId) ?? 0;
      const correctCount = correctCounts.get(row.userId) ?? 0;
      const resolvedCount = resolvedCounts.get(row.userId) ?? 0;
      return {
        userId: row.userId,
        points: row._sum.points ?? 0,
        predictions: count,
        correct: correctCount,
        accuracy: resolvedCount === 0 ? 0 : Math.round((correctCount / resolvedCount) * 10000) / 100,
      };
    }).sort((a, b) => b.points - a.points || b.accuracy - a.accuracy || a.userId.localeCompare(b.userId))
      .slice(0, Math.min(Math.max(limit, 1), 100));

    const users = await this.prisma.user.findMany({
      where: { id: { in: ranking.map((row) => row.userId) }, status: 'ACTIVE' },
      select: { id: true, displayName: true, avatarUrl: true },
    });
    const profiles = new Map(users.map((user) => [user.id, user]));
    return ranking
      .filter((row) => profiles.has(row.userId))
      .map((row, index) => ({
        rank: index + 1,
        profile: profiles.get(row.userId)!,
        points: row.points,
        predictions: row.predictions,
        accuracy: row.accuracy,
      }));
  }
}
