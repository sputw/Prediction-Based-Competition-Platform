import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';

export interface AuthenticatedRequest extends Request {
  userId: string;
}

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = request.cookies?.session as string | undefined;
    if (!token) throw new UnauthorizedException('Authentication required');
    const userId = await this.authService.validateSession(token);
    if (!userId) throw new UnauthorizedException('Session is invalid or expired');
    request.userId = userId;
    return true;
  }
}
