import { BadRequestException, Injectable } from '@nestjs/common';
import { ContestCategory, ContestStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ContestsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(category?: string, status?: string) {
    const now = new Date();
    const validCategories = Object.values(ContestCategory) as string[];
    const validStatuses = Object.values(ContestStatus) as string[];
    if (category && !validCategories.includes(category)) {
      throw new BadRequestException('Unknown contest category');
    }
    if (status && !validStatuses.includes(status)) {
      throw new BadRequestException('Unknown contest status');
    }
    if (status === ContestStatus.DRAFT) {
      throw new BadRequestException('Draft contests are not publicly available');
    }

    const contests = await this.prisma.contest.findMany({
      where: {
        ...(category ? { category: { key: category as ContestCategory } } : {}),
        ...(status
          ? { status: status as ContestStatus }
          : {
              OR: [
                { status: ContestStatus.OPEN },
                { status: ContestStatus.LOCKED },
                { status: ContestStatus.SCHEDULED },
              ],
            }),
      },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        status: true,
        opensAt: true,
        locksAt: true,
        category: { select: { key: true, label: true } },
        _count: { select: { predictions: true } },
      },
      orderBy: [{ opensAt: 'asc' }],
      take: 100,
    });

    return contests.map((contest) => ({
      ...contest,
      status:
        contest.status === ContestStatus.SCHEDULED && now >= contest.opensAt
          ? now < contest.locksAt ? ContestStatus.OPEN : ContestStatus.LOCKED
          : contest.status === ContestStatus.OPEN && now >= contest.locksAt
            ? ContestStatus.LOCKED
            : contest.status,
    }));
  }

  async findBySlug(slug: string) {
    const contest = await this.prisma.contest.findFirst({
      where: { slug, status: { not: ContestStatus.DRAFT } },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        status: true,
        opensAt: true,
        locksAt: true,
        scoringRule: true,
        category: { select: { key: true, label: true } },
        _count: { select: { predictions: true } },
      },
    });
    if (!contest) return null;
    const now = new Date();
    return {
      ...contest,
      status:
        contest.status === ContestStatus.SCHEDULED && now >= contest.opensAt
          ? now < contest.locksAt ? ContestStatus.OPEN : ContestStatus.LOCKED
          : contest.status === ContestStatus.OPEN && now >= contest.locksAt
            ? ContestStatus.LOCKED
            : contest.status,
    };
  }
}
