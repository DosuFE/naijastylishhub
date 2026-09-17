import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

import { Role } from '../../../common/enums/role.enum';
import { ASSIGNABLE_ROLES } from '../constants/assignable-roles.constant';

export class UpdateUserRoleDto {
  @ApiProperty({
    enum: ASSIGNABLE_ROLES,
    example: Role.ADMIN,
    description:
      'Target role. Super admin cannot be assigned through this endpoint.',
  })
  @IsIn(ASSIGNABLE_ROLES, {
    message: 'role must be one of: customer, designer, admin',
  })
  role: (typeof ASSIGNABLE_ROLES)[number];
}
