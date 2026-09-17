import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { DesignersService } from './designers.service';
import { Designer } from './entities/designer.entity';
import { StoreSubscription } from './entities/store-subscription.entity';

describe('DesignersService', () => {
  let service: DesignersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DesignersService,
        {
          provide: getRepositoryToken(Designer),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(StoreSubscription),
          useValue: {
            findOne: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(DesignersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
