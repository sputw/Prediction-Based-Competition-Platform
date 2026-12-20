import { BadRequestException } from '@nestjs/common';
import { ContestStatus } from '@prisma/client';
import { ContestsService } from './contests.service';
import type { PrismaService } from '../database/prisma.service';

describe('ContestsService public visibility', () => {
  let service: ContestsService;
  let prisma: { contest: { findMany: jest.Mock; findFirst: jest.Mock } };

  beforeEach(() => {
    prisma = {
      contest: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };
    service = new ContestsService(prisma as unknown as PrismaService);
  });

  it('does not allow public filtering for draft contests', async () => {
    await expect(service.list(undefined, ContestStatus.DRAFT)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.contest.findMany).not.toHaveBeenCalled();
  });

  it('excludes draft contests from direct public lookup', async () => {
    await service.findBySlug('unpublished-contest');
    expect(prisma.contest.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { slug: 'unpublished-contest', status: { not: ContestStatus.DRAFT } },
      }),
    );
  });
});
