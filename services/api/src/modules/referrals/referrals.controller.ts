import {
  Body,
  Controller,
  Get,
  Param,
  Post,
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
import { InviteReferralDto } from './dto/referral.dto';
import { ReferralsService } from './referrals.service';

@ApiTags('parent-referrals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('parent/referrals')
export class ReferralsController {
  constructor(private readonly service: ReferralsService) {}

  @Get()
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({
    summary: 'Get parent referral code, points balance, and pending/subscribed invites',
  })
  getSummary(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.getSummary(principal);
  }

  @Post('invite')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({
    summary: 'Invite another parent (starts in WAITING_FOR_SUBSCRIPTION with 0 points)',
  })
  createInvite(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: InviteReferralDto,
    @Req() req: Request,
  ) {
    return this.service.createInvite(principal, dto, req.ip);
  }

  @Post(':referralId/activate-subscription')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({
    summary:
      'Mark referred parent as subscribed and credit +500 reward points (idempotent)',
  })
  activateSubscription(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('referralId') referralId: string,
    @Req() req: Request,
  ) {
    return this.service.activateSubscription(principal, referralId, req.ip);
  }
}
