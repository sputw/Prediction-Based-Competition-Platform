import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, randomInt, randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { OtpDeliveryPort } from './otp-delivery.port';

const OTP_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly delivery: OtpDeliveryPort,
  ) {}

  private secret(): string {
    const value = process.env.OTP_HMAC_SECRET;
    if (!value || value.length < 32) {
      throw new InternalServerErrorException('OTP service is not configured');
    }
    return value;
  }

  private otpDigest(phone: string, code: string): string {
    return createHmac('sha256', this.secret()).update(`${phone}:${code}`).digest('hex');
  }

  private async assertOtpCooldown(phone: string): Promise<void> {
    const recent = await this.prisma.otpChallenge.count({
      where: { phoneE164: phone, createdAt: { gte: new Date(Date.now() - 60_000) } },
    });
    if (recent >= 1) {
      throw new HttpException('Please wait before requesting another code', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  private async createAndSendOtp(phone: string): Promise<void> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const challenge = await this.prisma.otpChallenge.create({
      data: {
        phoneE164: phone,
        codeHash: this.otpDigest(phone, code),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
      },
      select: { id: true },
    });

    try {
      await this.delivery.send(phone, code);
    } catch {
      await this.prisma.otpChallenge.updateMany({
        where: { id: challenge.id, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      throw new InternalServerErrorException('Unable to deliver verification code');
    }
  }

  async requestOtp(phone: string): Promise<{ message: string }> {
    await this.assertOtpCooldown(phone);
    await this.createAndSendOtp(phone);
    return { message: 'If the number is eligible, a verification code has been sent.' };
  }

  async requestPhoneChangeOtp(userId: string, newPhone: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { phoneE164: true },
    });
    if (!user) throw new NotFoundException('Profile not found');
    if (user.phoneE164 === newPhone) throw new ConflictException('This is already your mobile number');

    await this.assertOtpCooldown(user.phoneE164);
    await this.assertOtpCooldown(newPhone);
    await this.createAndSendOtp(user.phoneE164);
    await this.createAndSendOtp(newPhone);
    return { message: 'Verification codes have been sent to both mobile numbers.' };
  }

  async verifyOtp(
    phone: string,
    code: string,
    displayName: string,
  ): Promise<{ token: string; expiresAt: string }> {
    const challenge = await this.prisma.otpChallenge.findFirst({
      where: {
        phoneE164: phone,
        consumedAt: null,
        expiresAt: { gt: new Date() },
        attempts: { lt: MAX_ATTEMPTS },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!challenge) throw new UnauthorizedException('Invalid or expired verification code');

    const expected = Buffer.from(challenge.codeHash, 'hex');
    const actual = Buffer.from(this.otpDigest(phone, code), 'hex');
    const valid = expected.length === actual.length && timingSafeEqual(expected, actual);

    if (!valid) {
      await this.prisma.otpChallenge.updateMany({
        where: { id: challenge.id, consumedAt: null, attempts: { lt: MAX_ATTEMPTS } },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException('Invalid or expired verification code');
    }

    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    try {
      await this.prisma.$transaction(async (tx) => {
        const consumed = await tx.otpChallenge.updateMany({
          where: {
            id: challenge.id,
            consumedAt: null,
            expiresAt: { gt: new Date() },
            attempts: { lt: MAX_ATTEMPTS },
          },
          data: { consumedAt: new Date() },
        });
        if (consumed.count !== 1) throw new UnauthorizedException('Verification code already used');

        const user = await tx.user.upsert({
          where: { phoneE164: phone },
          create: { phoneE164: phone, phoneVerifiedAt: new Date(), displayName },
          update: { phoneVerifiedAt: new Date() },
          select: { id: true, status: true },
        });
        if (user.status !== 'ACTIVE') throw new ForbiddenException('This account is not active');
        await tx.userSession.create({
          data: { userId: user.id, tokenHash, expiresAt },
        });
      });
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ForbiddenException) throw error;
      throw new BadRequestException('Unable to complete sign-in');
    }

    return { token, expiresAt: expiresAt.toISOString() };
  }

  async changePhone(
    userId: string,
    newPhone: string,
    currentCode: string,
    newCode: string,
  ): Promise<{ token: string; expiresAt: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { phoneE164: true },
    });
    if (!user) throw new NotFoundException('Profile not found');
    if (user.phoneE164 === newPhone) throw new ConflictException('This is already your mobile number');

    const [currentChallenge, newChallenge] = await Promise.all([
      this.prisma.otpChallenge.findFirst({
        where: {
          phoneE164: user.phoneE164,
          consumedAt: null,
          expiresAt: { gt: new Date() },
          attempts: { lt: MAX_ATTEMPTS },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.otpChallenge.findFirst({
        where: {
          phoneE164: newPhone,
          consumedAt: null,
          expiresAt: { gt: new Date() },
          attempts: { lt: MAX_ATTEMPTS },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    if (!currentChallenge || !newChallenge) {
      throw new UnauthorizedException('Both mobile verification codes are required');
    }

    const matches = (phone: string, code: string, hash: string): boolean => {
      const expected = Buffer.from(hash, 'hex');
      const actual = Buffer.from(this.otpDigest(phone, code), 'hex');
      return expected.length === actual.length && timingSafeEqual(expected, actual);
    };
    const currentValid = matches(user.phoneE164, currentCode, currentChallenge.codeHash);
    const newValid = matches(newPhone, newCode, newChallenge.codeHash);
    if (!currentValid || !newValid) {
      const invalidIds = [
        ...(!currentValid ? [currentChallenge.id] : []),
        ...(!newValid ? [newChallenge.id] : []),
      ];
      await this.prisma.otpChallenge.updateMany({
        where: { id: { in: invalidIds }, consumedAt: null, attempts: { lt: MAX_ATTEMPTS } },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException('Both mobile verification codes must be valid');
    }

    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    try {
      await this.prisma.$transaction(async (tx) => {
        const consumed = await tx.otpChallenge.updateMany({
          where: {
            id: { in: [currentChallenge.id, newChallenge.id] },
            consumedAt: null,
            expiresAt: { gt: new Date() },
            attempts: { lt: MAX_ATTEMPTS },
          },
          data: { consumedAt: new Date() },
        });
        if (consumed.count !== 2) {
          throw new UnauthorizedException('Mobile verification codes have expired or already been used');
        }
        await tx.user.update({
          where: { id: userId },
          data: { phoneE164: newPhone, phoneVerifiedAt: new Date() },
        });
        await tx.userSession.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        await tx.userSession.create({ data: { userId, tokenHash, expiresAt } });
      });
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ConflictException) throw error;
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('This mobile number is already registered');
      }
      throw error;
    }
    return { token, expiresAt: expiresAt.toISOString() };
  }

  async validateSession(token: string): Promise<string | null> {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const session = await this.prisma.userSession.findFirst({
      where: { tokenHash, revokedAt: null, expiresAt: { gt: new Date() }, user: { status: 'ACTIVE' } },
      select: { userId: true },
    });
    return session?.userId ?? null;
  }

  async revokeSession(token: string): Promise<void> {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    await this.prisma.userSession.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
