import { Test, TestingModule } from '@nestjs/testing';

import { DesignersController } from './designers.controller';
import { DesignersPublicService } from './designers-public.service';

describe('DesignersController', () => {
  let controller: DesignersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DesignersController],
      providers: [
        {
          provide: DesignersPublicService,
          useValue: {
            list: jest.fn(),
            findBySlug: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get(DesignersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
