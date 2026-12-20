import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        displayName: true,
        avatarUrl: true,
        status: true,
        phoneVerifiedAt: true,
        createdAt: true,
        _count: { select: { predictions: { where: { status: 'ACTIVE' } } } },
      },
    });
    if (!user) throw new NotFoundException('Profile not found');
    const points = await this.prisma.pointLedgerEntry.aggregate({
      where: { userId },
      _sum: { points: true },
    });
    return { ...user, totalPoints: points._sum.points ?? 0, predictionCount: user._count.predictions };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: dto,
        select: { id: true, displayName: true, avatarUrl: true, updatedAt: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Profile not found');
      }
      throw error;
    }
  }
}
