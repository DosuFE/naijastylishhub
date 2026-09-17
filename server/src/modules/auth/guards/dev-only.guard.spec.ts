import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { DevOnlyGuard } from './dev-only.guard';

describe('DevOnlyGuard', () => {
  let guard: DevOnlyGuard;
  let environment = 'development';

  beforeEach(async () => {
    environment = 'development';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DevOnlyGuard,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: unknown) => {
              if (key === 'app.environment') {
                return environment;
              }

              return defaultValue;
            }),
          },
        },
      ],
    }).compile();

    guard = module.get(DevOnlyGuard);
  });

  it('allows development-only routes in development and test', () => {
    environment = 'test';

    expect(guard.canActivate({} as never)).toBe(true);
  });

  it('returns 404 outside development and test', () => {
    environment = 'staging';

    expect(() => guard.canActivate({} as never)).toThrow(NotFoundException);
  });

  it('returns 404 in production so the route cannot be used', () => {
    environment = 'production';

    expect(() => guard.canActivate({} as never)).toThrow(NotFoundException);
  });
});
