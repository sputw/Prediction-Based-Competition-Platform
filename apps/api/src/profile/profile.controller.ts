import { Body, Controller, Get, Patch, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from '../auth/auth.service';
import { CurrentUserId } from '../auth/current-user.decorator';
import { SessionAuthGuard } from '../auth/session-auth.guard';
import { RequestOtpDto } from '../auth/dto/request-otp.dto';
import { VerifyPhoneChangeDto } from './dto/verify-phone-change.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfileService } from './profile.service';

@Controller('me')
@UseGuards(SessionAuthGuard)
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly authService: AuthService,
  ) {}

  @Get()
  getProfile(@CurrentUserId() userId: string) {
    return this.profileService.getProfile(userId);
  }

  @Patch()
  updateProfile(@CurrentUserId() userId: string, @Body() dto: UpdateProfileDto) {
    return this.profileService.updateProfile(userId, dto);
  }

  @Post('phone/change/request')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  requestPhoneChange(@CurrentUserId() userId: string, @Body() dto: RequestOtpDto) {
    return this.authService.requestPhoneChangeOtp(userId, dto.phone);
  }

  @Post('phone/change/verify')
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  async verifyPhoneChange(
    @CurrentUserId() userId: string,
    @Body() dto: VerifyPhoneChangeDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ expiresAt: string }> {
    const session = await this.authService.changePhone(userId, dto.phone, dto.currentCode, dto.newCode);
    response.cookie('session', session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: new Date(session.expiresAt),
    });
    return { expiresAt: session.expiresAt };
  }
}
