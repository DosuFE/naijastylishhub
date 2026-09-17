import { Test, TestingModule } from '@nestjs/testing';

import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

describe('PaymentsController', () => {
  it('is wired with PaymentsService', async () => {
    const paymentsService = {
      initializePayment: jest.fn(),
      getPaymentStatus: jest.fn(),
      handlePaystackWebhook: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PaymentsController],
      providers: [{ provide: PaymentsService, useValue: paymentsService }],
    }).compile();

    expect(module.get(PaymentsController)).toBeDefined();
  });
});
