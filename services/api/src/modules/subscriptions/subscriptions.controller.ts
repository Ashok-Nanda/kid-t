import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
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
import {
  AdminManualSubscriptionDto,
  AdminRefundPaymentDto,
  AdminSendPaymentReminderDto,
  AdminUpdateSubscriptionStatusDto,
  CreateRazorpayOrderDto,
  RedeemReferralSubscriptionDto,
  VerifyRazorpayPaymentDto,
} from './dto/subscription.dto';
import { SubscriptionsService } from './subscriptions.service';

@ApiTags('subscriptions-and-payments')
@Controller()
export class SubscriptionsController {
  constructor(private readonly service: SubscriptionsService) {}

  @Get('parent/subscriptions')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({
    summary:
      'Get parent ₹29/month subscription statuses, expiry countdowns, referral free months, and payment history',
  })
  getParentOverview(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.getParentOverview(principal);
  }

  @Post('parent/subscriptions/orders')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({
    summary: 'Create a Razorpay order for ₹29/month child safety subscription',
  })
  createOrder(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateRazorpayOrderDto,
    @Req() req: Request,
  ) {
    return this.service.createRazorpayOrder(principal, dto, req.ip);
  }

  @Post('parent/subscriptions/verify')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Verify Razorpay HMAC-SHA256 payment signature and activate/extend ₹29 subscription',
  })
  verifyPayment(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: VerifyRazorpayPaymentDto,
    @Req() req: Request,
  ) {
    return this.service.verifyRazorpayPayment(principal, dto, req.ip);
  }

  @Post('parent/subscriptions/redeem-referral')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Redeem 500 referral points for 1 free month (30 days) of child subscription',
  })
  redeemReferral(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: RedeemReferralSubscriptionDto,
    @Req() req: Request,
  ) {
    return this.service.redeemReferralFreeSubscription(principal, dto, req.ip);
  }

  @Post('payments/razorpay/webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Razorpay server-to-server webhook (HMAC-SHA256 verified)',
  })
  handleWebhook(
    @Headers('x-razorpay-signature') signature: string | undefined,
    @Body() body: any,
    @Req() req: Request,
  ) {
    const rawBody =
      typeof (req as any).rawBody === 'string'
        ? (req as any).rawBody
        : JSON.stringify(body ?? {});
    return this.service.handleRazorpayWebhook(rawBody, signature, body);
  }

  @Get('admin/subscriptions/monitor')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @RequirePermissions(Permission.ORG_MANAGE)
  @ApiOperation({
    summary:
      'Monitor organization parent subscriptions, payment required queue, customer 360 directory, and transactions',
  })
  getAdminMonitor(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.getAdminExpiryMonitor(principal);
  }

  @Get('admin/driver-coins/settings')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @RequirePermissions(Permission.ORG_MANAGE)
  @ApiOperation({ summary: 'Read organization driver coin earning configuration' })
  getDriverCoinSettings(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.getDriverCoinSettings(principal);
  }

  @Post('admin/driver-coins/settings')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @RequirePermissions(Permission.ORG_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Enable or disable driver coin earning for future assignments' })
  updateDriverCoinSettings(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: { isEnabled: boolean; coinsPer30DayCycle: number },
    @Req() req: Request,
  ) {
    return this.service.updateDriverCoinSettings(principal, dto, req.ip);
  }

  @Post('admin/subscriptions/activate-manual')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @RequirePermissions(Permission.ORG_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Record a manual UPI/Cash/Complimentary payment and activate or extend a child subscription',
  })
  adminActivateManual(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: AdminManualSubscriptionDto,
    @Req() req: Request,
  ) {
    return this.service.adminActivateManualSubscription(principal, dto, req.ip);
  }

  @Post('admin/subscriptions/send-reminder')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @RequirePermissions(Permission.ORG_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Send privacy-safe payment reminder notification to a parent or all payment-required parents',
  })
  adminSendReminder(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: AdminSendPaymentReminderDto,
    @Req() req: Request,
  ) {
    return this.service.adminSendPaymentReminder(principal, dto, req.ip);
  }

  @Post('admin/subscriptions/:id/status')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @RequirePermissions(Permission.ORG_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Suspend, cancel, or reactivate a parent subscription',
  })
  adminUpdateStatus(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Body() dto: AdminUpdateSubscriptionStatusDto,
    @Req() req: Request,
  ) {
    return this.service.adminUpdateSubscriptionStatus(principal, id, dto, req.ip);
  }

  @Post('admin/payments/:id/refund')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @RequirePermissions(Permission.ORG_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Mark a paid transaction as refunded with audit trail and optional subscription revocation',
  })
  adminRefundPayment(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Body() dto: AdminRefundPaymentDto,
    @Req() req: Request,
  ) {
    return this.service.adminRefundPayment(principal, id, dto, req.ip);
  }
}
