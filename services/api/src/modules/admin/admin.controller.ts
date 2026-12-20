import {
  Controller,
  Get,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthenticatedPrincipal, Permission } from '@kid-t/shared';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AdminService } from './admin.service';

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('organization')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'Get authenticated caller organization summary' })
  getOrganization(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Req() req: Request,
  ) {
    return this.adminService.getOrganization(principal, req.ip);
  }

  @Get('members')
  @RequirePermissions(Permission.USER_READ)
  @ApiOperation({ summary: 'List members within caller organization scope' })
  listMembers(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Req() req: Request,
  ) {
    return this.adminService.listMembers(principal, req.ip);
  }

  @Get('audit-events')
  @RequirePermissions(Permission.AUDIT_READ)
  @ApiOperation({ summary: 'List audit events within caller organization scope' })
  listAuditEvents(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query('limit') limit: string | undefined,
    @Req() req: Request,
  ) {
    const parsed = limit ? Number.parseInt(limit, 10) : 50;
    return this.adminService.listAuditEvents(
      principal,
      Number.isFinite(parsed) ? parsed : 50,
      req.ip,
    );
  }
}
