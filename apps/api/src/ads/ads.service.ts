import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AdCampaignStatus, AdEventType, Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { CreateAdCampaignDto } from './dto/create-ad-campaign.dto';

@Injectable()
export class AdsService {
  constructor(private readonly prisma: PrismaService) {}

  listActive(placement: string) {
    const now = new Date();
    return this.prisma.adCampaign.findMany({
      where: { placement, status: AdCampaignStatus.ACTIVE, startsAt: { lte: now }, endsAt: { gt: now } },
      select: { id: true, sponsorName: true, title: true, creativeUrl: true, targetUrl: true, placement: true },
      take: 8,
    });
  }

  async createCampaign(actorUserId: string, dto: CreateAdCampaignDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (endsAt <= startsAt) throw new BadRequestException('Campaign end must be after its start');
    return this.prisma.$transaction(async (tx) => {
      const campaign = await tx.adCampaign.create({
        data: { ...dto, startsAt, endsAt, status: AdCampaignStatus.DRAFT },
      });
      await tx.adminAuditLog.create({
        data: {
          actorUserId,
          action: 'AD_CAMPAIGN_CREATED',
          entityType: 'AD_CAMPAIGN',
          entityId: campaign.id,
          after: { title: campaign.title, status: campaign.status, placement: campaign.placement },
        },
      });
      return campaign;
    });
  }

  async activateCampaign(actorUserId: string, campaignId: string) {
    const campaign = await this.prisma.adCampaign.findUnique({ where: { id: campaignId } });
    if (!campaign) throw new NotFoundException('Campaign not found');
    if (campaign.endsAt <= new Date()) throw new BadRequestException('Expired campaign cannot be activated');
    if (campaign.status === AdCampaignStatus.COMPLETED) {
      throw new BadRequestException('Completed campaigns cannot be reactivated');
    }
    if (campaign.status === AdCampaignStatus.ACTIVE) return campaign;
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.adCampaign.update({
        where: { id: campaignId },
        data: { status: AdCampaignStatus.ACTIVE },
      });
      await tx.adminAuditLog.create({
        data: {
          actorUserId,
          action: 'AD_CAMPAIGN_ACTIVATED',
          entityType: 'AD_CAMPAIGN',
          entityId: campaignId,
          before: { status: campaign.status },
          after: { status: updated.status },
        },
      });
      return updated;
    });
  }

  async recordEvent(campaignId: string, eventType: AdEventType, idempotencyKey: string) {
    if (!idempotencyKey || idempotencyKey.length > 100) {
      throw new BadRequestException('A valid Idempotency-Key header is required');
    }
    const campaign = await this.prisma.adCampaign.findFirst({
      where: {
        id: campaignId,
        status: AdCampaignStatus.ACTIVE,
        startsAt: { lte: new Date() },
        endsAt: { gt: new Date() },
      },
      select: { id: true },
    });
    if (!campaign) throw new NotFoundException('Campaign not available');
    const dedupeKey = `${campaignId}:${eventType}:${idempotencyKey}`;
    try {
      await this.prisma.adEvent.create({
        data: { campaignId, eventType, dedupeKey },
      });
      return { recorded: true };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return { recorded: false, duplicate: true };
      }
      throw error;
    }
  }

  async metrics(campaignId: string) {
    const campaign = await this.prisma.adCampaign.findUnique({ where: { id: campaignId } });
    if (!campaign) throw new NotFoundException('Campaign not found');
    const events = await this.prisma.adEvent.groupBy({
      by: ['eventType'],
      where: { campaignId },
      _count: { _all: true },
    });
    const impressions = events.find((event) => event.eventType === AdEventType.IMPRESSION)?._count._all ?? 0;
    const clicks = events.find((event) => event.eventType === AdEventType.CLICK)?._count._all ?? 0;
    const estimatedRevenuePaise = Math.round((impressions / 1000) * campaign.cpmPaise + clicks * campaign.cpcPaise);
    return { campaignId, impressions, clicks, estimatedRevenuePaise, currency: 'INR' };
  }
}
