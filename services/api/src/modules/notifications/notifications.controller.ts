import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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
import {
  CreatePushCampaignDto,
  EstimateCampaignAudienceDto,
  RegisterDeviceTokenDto,
} from './dto/notification.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Post('notifications/devices')
  @ApiOperation({ summary: 'Register a push notification device token' })
  registerDevice(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: RegisterDeviceTokenDto,
  ) {
    return this.service.registerDevice(principal, dto);
  }

  @Get('notifications')
  @ApiOperation({ summary: 'List authenticated user notification history' })
  list(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query('limit') limit?: string,
  ) {
    const parsed = limit ? Number.parseInt(limit, 10) : 30;
    return this.service.listForUser(
      principal,
      Number.isFinite(parsed) ? parsed : 30,
    );
  }

  // --- Admin Push Notification Campaigns ---

  @Get('admin/campaigns')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(Permission.ORG_MANAGE)
  @ApiOperation({
    summary: 'List push notification campaigns, summary stats, and target filter options',
  })
  listAdminCampaigns(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.listAdminCampaigns(principal);
  }

  @Post('admin/campaigns/estimate')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(Permission.ORG_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Estimate target recipient and active device count for a campaign filter',
  })
  estimateCampaign(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: EstimateCampaignAudienceDto,
  ) {
    return this.service.estimateAdminCampaignAudience(principal, dto);
  }

  @Post('admin/campaigns')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(Permission.ORG_MANAGE)
  @ApiOperation({
    summary: 'Create, schedule, or immediately send a push notification campaign',
  })
  createCampaign(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreatePushCampaignDto,
    @Req() req: Request,
  ) {
    return this.service.createAdminCampaign(principal, dto, req.ip);
  }

  @Post('admin/campaigns/:id/send')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(Permission.ORG_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Immediately send a draft or scheduled campaign' })
  sendCampaignNow(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.service.sendAdminCampaignNow(principal, id, req.ip);
  }

  @Post('admin/campaigns/:id/cancel')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(Permission.ORG_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a draft or scheduled campaign' })
  cancelCampaign(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.service.cancelAdminCampaign(principal, id, req.ip);
  }
}
