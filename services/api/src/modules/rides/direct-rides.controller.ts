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
import { DirectRidesService } from './direct-rides.service';
import {
  RequestAutoRideDto,
  RideLocationDto,
  VerifyCodeDto,
} from './dto/direct-ride.dto';

@ApiTags('direct-auto-rides')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller()
export class DirectRidesController {
  constructor(private readonly service: DirectRidesService) {}

  // --- Parent Endpoints (P10–P26) ---

  @Post('parent/rides')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'Parent requests a direct auto ride for a verified child' })
  requestRide(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: RequestAutoRideDto,
    @Req() req: Request,
  ) {
    return this.service.requestRide(principal, dto, req.ip);
  }

  @Get('parent/rides')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'List parent auto rides with pickup/handover verification codes' })
  listParentRides(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.listParentRides(principal);
  }

  // --- Auto Driver Endpoints (D11–D23) ---

  @Get('driver/ride-requests')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'List open ride requests and driver active rides' })
  listDriverRideRequests(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.listDriverRideRequests(principal);
  }

  @Post('driver/rides/:rideId/accept')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Verified auto driver accepts a parent ride request' })
  acceptRide(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
    @Req() req: Request,
  ) {
    return this.service.acceptRide(principal, rideId, req.ip);
  }

  @Post('driver/rides/:rideId/decline')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Auto driver declines a ride request' })
  declineRide(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
  ) {
    return this.service.declineRide(principal, rideId);
  }

  @Post('driver/rides/:rideId/en-route')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Mark auto driver en route to pickup' })
  enRoute(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
    @Req() req: Request,
  ) {
    return this.service.advanceStatus(
      principal,
      rideId,
      'EN_ROUTE_TO_PICKUP',
      req.ip,
    );
  }

  @Post('driver/rides/:rideId/arrived-pickup')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Mark auto arrived at pickup location' })
  arrivedPickup(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
    @Req() req: Request,
  ) {
    return this.service.advanceStatus(
      principal,
      rideId,
      'ARRIVED_AT_PICKUP',
      req.ip,
    );
  }

  @Post('driver/rides/:rideId/verify-pickup')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Verify parent pickup OTP and begin child transit' })
  verifyPickup(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
    @Body() dto: VerifyCodeDto,
    @Req() req: Request,
  ) {
    return this.service.verifyPickup(principal, rideId, dto.code, req.ip);
  }

  @Post('driver/rides/:rideId/arrived-dropoff')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Mark auto arrived at drop-off location' })
  arrivedDropoff(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
    @Req() req: Request,
  ) {
    return this.service.advanceStatus(
      principal,
      rideId,
      'ARRIVED_AT_DROPOFF',
      req.ip,
    );
  }

  @Post('driver/rides/:rideId/verify-handover')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Verify recipient handover OTP and complete ride' })
  verifyHandover(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
    @Body() dto: VerifyCodeDto,
    @Req() req: Request,
  ) {
    return this.service.verifyHandoverAndComplete(
      principal,
      rideId,
      dto.code,
      req.ip,
    );
  }

  @Post('driver/rides/:rideId/location')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Submit live GPS ping during active auto ride' })
  submitLocation(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
    @Body() dto: RideLocationDto,
  ) {
    return this.service.submitRideLocation(principal, rideId, dto);
  }
}
