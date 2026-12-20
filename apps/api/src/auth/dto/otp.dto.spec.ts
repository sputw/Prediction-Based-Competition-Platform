import { validate } from 'class-validator';
import { RequestOtpDto } from './request-otp.dto';
import { VerifyOtpDto } from './verify-otp.dto';
import { VerifyPhoneChangeDto } from '../../profile/dto/verify-phone-change.dto';

describe('OTP request validation', () => {
  it('accepts a valid international E.164 number', async () => {
    const dto = Object.assign(new RequestOtpDto(), { phone: '+919876543210' });
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each(['9876543210', '+91 9876543210', '+0123456789', '+123'])(
    'rejects an invalid E.164 number: %s',
    async (phone) => {
      const dto = Object.assign(new RequestOtpDto(), { phone });
      await expect(validate(dto)).resolves.not.toHaveLength(0);
    },
  );
});

describe('OTP verification validation', () => {
  it('accepts a valid phone and six-digit code', async () => {
    const dto = Object.assign(new VerifyOtpDto(), {
      phone: '+919876543210',
      code: '012345',
      displayName: 'Test User',
    });
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each(['12345', '1234567', '12a456'])('rejects an invalid OTP: %s', async (code) => {
    const dto = Object.assign(new VerifyOtpDto(), {
      phone: '+919876543210',
      code,
      displayName: 'Test User',
    });
    await expect(validate(dto)).resolves.not.toHaveLength(0);
  });

  it('applies the same phone and code validation to phone changes', async () => {
    const valid = Object.assign(new VerifyPhoneChangeDto(), {
      phone: '+919876543210',
      currentCode: '123456',
      newCode: '654321',
    });
    const invalid = Object.assign(new VerifyPhoneChangeDto(), {
      phone: '9876543210',
      currentCode: '12a456',
      newCode: '654321',
    });
    await expect(validate(valid)).resolves.toHaveLength(0);
    await expect(validate(invalid)).resolves.not.toHaveLength(0);
  });
});
