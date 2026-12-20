export abstract class OtpDeliveryPort {
  abstract send(phoneE164: string, code: string): Promise<void>;
}
