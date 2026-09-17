import {
  INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { DesignersController } from './designers.controller';
import { DesignersPublicService } from './designers-public.service';

describe('Designers catalog API (Phase 2.2.12.3)', () => {
  let app: INestApplication;
  let designersPublic: jest.Mocked<
    Pick<DesignersPublicService, 'list' | 'findBySlug'>
  >;

  beforeEach(async () => {
    designersPublic = {
      list: jest.fn().mockResolvedValue({
        items: [],
        meta: {
          page: 1,
          limit: 20,
          totalItems: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      }),
      findBySlug: jest.fn().mockResolvedValue({
        designer: { slug: 'adeyemi-couture', storeName: 'Adeyemi Couture' },
        products: { items: [], meta: { totalItems: 0 } },
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DesignersController],
      providers: [
        { provide: DesignersPublicService, useValue: designersPublic },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  it('allows anonymous access to designer list', async () => {
    await request(app.getHttpServer()).get('/designers').expect(200);

    expect(designersPublic.list).toHaveBeenCalled();
  });

  it('rejects invalid sort fields', async () => {
    await request(app.getHttpServer())
      .get('/designers')
      .query({ sortBy: 'userId' })
      .expect(400);
  });

  it('returns 404 for unknown slug', async () => {
    designersPublic.findBySlug.mockRejectedValue(new NotFoundException());

    await request(app.getHttpServer()).get('/designers/missing').expect(404);
  });
});
