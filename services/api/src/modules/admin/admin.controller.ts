import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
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
import {
  CreateMemberDto,
  UpdateMemberDto,
  UpdateOrganizationDto,
} from './dto/admin.dto';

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

  @Patch('organization')
  @RequirePermissions(Permission.ORG_MANAGE)
  @ApiOperation({ summary: 'Update organization name and timezone' })
  updateOrganization(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: UpdateOrganizationDto,
    @Req() req: Request,
  ) {
    return this.adminService.updateOrganization(principal, dto, req.ip);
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

  @Post('members')
  @RequirePermissions(Permission.USER_MANAGE)
  @ApiOperation({ summary: 'Add or invite a staff/operations member to organization' })
  createMember(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateMemberDto,
    @Req() req: Request,
  ) {
    return this.adminService.createMember(principal, dto, req.ip);
  }

  @Patch('members/:membershipId')
  @RequirePermissions(Permission.USER_MANAGE)
  @ApiOperation({ summary: 'Update member role or membership status' })
  updateMember(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('membershipId') membershipId: string,
    @Body() dto: UpdateMemberDto,
    @Req() req: Request,
  ) {
    return this.adminService.updateMember(principal, membershipId, dto, req.ip);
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

  @Get('analytics')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'Get real database-backed operational analytics and daily time series' })
  getAnalytics(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query('range') range?: string,
  ) {
    const normalized: '7d' | '30d' | '90d' =
      range === '90d' ? '90d' : range === '30d' ? '30d' : '7d';
    return this.adminService.getAnalytics(principal, normalized);
  }
}
