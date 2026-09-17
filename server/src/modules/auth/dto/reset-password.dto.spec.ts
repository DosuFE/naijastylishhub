import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';

import { ResetPasswordDto } from './reset-password.dto';

describe('ResetPasswordDto (Phase 2.2.7.8)', () => {
  it('accepts a valid reset payload', async () => {
    const dto = plainToInstance(ResetPasswordDto, {
      token: 'secure-password-reset-token-value-1234567890',
      newPassword: 'NewPassword456!',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects a weak new password', async () => {
    const dto = plainToInstance(ResetPasswordDto, {
      token: 'secure-password-reset-token-value-1234567890',
      newPassword: 'weak',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'newPassword')).toBe(true);
  });

  it('rejects a missing token', async () => {
    const dto = plainToInstance(ResetPasswordDto, {
      token: '',
      newPassword: 'NewPassword456!',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'token')).toBe(true);
  });
});
