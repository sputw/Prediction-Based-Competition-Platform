import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DevOtpDeliveryService } from './dev-otp-delivery.service';
import { OtpDeliveryPort } from './otp-delivery.port';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    DevOtpDeliveryService,
    {
      provide: OtpDeliveryPort,
      useFactory: (developmentDelivery: DevOtpDeliveryService): OtpDeliveryPort => {
        if (process.env.NODE_ENV === 'production') {
          throw new Error('A production OTP delivery provider must be configured before startup');
        }
        return developmentDelivery;
      },
      inject: [DevOtpDeliveryService],
    },
  ],
  exports: [AuthService],
})
export class AuthModule {}
