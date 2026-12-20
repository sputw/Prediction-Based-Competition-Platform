import { Injectable, Logger } from '@nestjs/common';
import { OtpDeliveryPort } from './otp-delivery.port';

@Injectable()
export class DevOtpDeliveryService extends OtpDeliveryPort {
  private readonly logger = new Logger(DevOtpDeliveryService.name);

  async send(phoneE164: string, code: string): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Development OTP delivery cannot be used in production');
    }
    this.logger.warn(`DEV OTP for ${phoneE164}: ${code}`);
  }
}
