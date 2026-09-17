import { NotFoundException, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';

describe('Categories catalog API (Phase 2.2.12.2)', () => {
  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let categoriesService: jest.Mocked<
    Pick<CategoriesService, 'listActive' | 'getTree' | 'findBySlug'>
  >;

  async function createApp() {
    categoriesService = {
      listActive: jest.fn().mockResolvedValue([]),
      getTree: jest.fn().mockResolvedValue([]),
      findBySlug: jest.fn().mockResolvedValue({ slug: 'men', children: [] }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [{ provide: CategoriesService, useValue: categoriesService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    const nestApp = module.createNestApplication();
    nestApp.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await nestApp.init();

    return { app: nestApp.getHttpServer() };
  }

  beforeEach(async () => {
    ({ app } = await createApp());
  });

  it('allows anonymous access to category list', async () => {
    await request(app).get('/categories').expect(200);

    expect(categoriesService.listActive).toHaveBeenCalled();
  });

  it('allows anonymous access to category tree', async () => {
    await request(app).get('/categories/tree').expect(200);

    expect(categoriesService.getTree).toHaveBeenCalled();
  });

  it('returns 404 for unknown slug', async () => {
    categoriesService.findBySlug.mockRejectedValue(new NotFoundException());

    await request(app).get('/categories/missing').expect(404);
  });
});
