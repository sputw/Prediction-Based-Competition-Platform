import { Test } from '@nestjs/testing';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('returns a healthy service response', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();
    const controller = moduleRef.get(HealthController);
    const response = controller.getHealth();

    expect(response).toMatchObject({
      status: 'ok',
      service: 'prediction-platform-api',
    });
    expect(Number.isNaN(Date.parse(response.timestamp))).toBe(false);
  });
});
