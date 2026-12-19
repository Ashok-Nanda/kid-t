import { SetMetadata } from '@nestjs/common';
import { Permission } from '@kid-t/shared';

export const PERMISSIONS_KEY = 'kid_t_required_permissions';

export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
