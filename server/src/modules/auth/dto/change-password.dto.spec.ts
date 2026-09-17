import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';

import { ChangePasswordDto } from './change-password.dto';

describe('ChangePasswordDto (Phase 2.2.7.6)', () => {
  it('accepts a valid password change payload', async () => {
    const dto = plainToInstance(ChangePasswordDto, {
      currentPassword: 'OldPassword123!',
      newPassword: 'NewPassword456!',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects a weak new password', async () => {
    const dto = plainToInstance(ChangePasswordDto, {
      currentPassword: 'OldPassword123!',
      newPassword: 'weak',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'newPassword')).toBe(true);
  });
});
