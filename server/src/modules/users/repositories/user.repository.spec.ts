import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { Role } from '../../../common/enums/role.enum';
import { User } from '../entities/user.entity';
import { UserRepository } from './user.repository';

describe('UserRepository — createUser role hardening (Phase 2.2.8.6)', () => {
  let repository: UserRepository;
  let typeOrmRepository: {
    create: jest.Mock;
    save: jest.Mock;
  };

  beforeEach(async () => {
    typeOrmRepository = {
      create: jest.fn((payload) => payload as User),
      save: jest.fn(async (user) => user as User),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserRepository,
        {
          provide: getRepositoryToken(User),
          useValue: typeOrmRepository,
        },
      ],
    }).compile();

    repository = module.get(UserRepository);
  });

  it('always assigns CUSTOMER regardless of injected role at runtime', async () => {
    const maliciousInput = {
      firstName: 'Attacker',
      lastName: 'User',
      email: 'attacker@example.com',
      passwordHash: 'hash',
      provider: AuthProvider.LOCAL,
      role: Role.ADMIN,
    } as Parameters<UserRepository['createUser']>[0] & { role: Role };

    await repository.createUser(maliciousInput);

    expect(typeOrmRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ role: Role.CUSTOMER }),
    );
    expect(typeOrmRepository.create).not.toHaveBeenCalledWith(
      expect.objectContaining({ role: Role.ADMIN }),
    );
  });

  it('rejects super_admin elevation through createUser', async () => {
    const maliciousInput = {
      firstName: 'Attacker',
      lastName: 'User',
      email: 'attacker@example.com',
      provider: AuthProvider.LOCAL,
      role: Role.SUPER_ADMIN,
    } as Parameters<UserRepository['createUser']>[0] & { role: Role };

    await repository.createUser(maliciousInput);

    expect(typeOrmRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ role: Role.CUSTOMER }),
    );
  });
});
