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
import {
  AssignChildStopDto,
  CreateDriverRouteDto,
  LinkChildToDriverByMobileDto,
  RecurringLocationPingDto,
  ScanStudentIdCardDto,
  StartRecurringRideDto,
} from './dto/recurring.dto';
import { RecurringRidesService } from './recurring-rides.service';

@ApiTags('recurring-auto-rides')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller()
export class RecurringRidesController {
  constructor(private readonly service: RecurringRidesService) {}

  @Post('parent/link-driver')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'One-time setup: attach child to Auto Driver by mobile number' })
  linkDriver(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: LinkChildToDriverByMobileDto,
    @Req() req: Request,
  ) {
    return this.service.linkChildToDriverByMobile(principal, dto, req.ip);
  }

  @Post('driver/roster/:linkId/accept')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'One-time setup: Auto Driver accepts child onto roster' })
  acceptChild(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('linkId') linkId: string,
    @Req() req: Request,
  ) {
    return this.service.driverAcceptChild(principal, linkId, req.ip);
  }

  @Post('driver/routes')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'One-time setup: Auto Driver creates daily route & stops' })
  createRoute(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateDriverRouteDto,
  ) {
    return this.service.createDriverRoute(principal, dto);
  }

  @Post('parent/children/:childId/assign-stop')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'One-time setup: Parent assigns child stops from Driver route' })
  assignStops(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('childId') childId: string,
    @Body() dto: AssignChildStopDto,
  ) {
    return this.service.assignChildStops(principal, childId, dto);
  }

  @Post('driver/recurring-rides/start')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Daily ride: Driver starts ride (zero booking) & notifies parents' })
  startRide(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: StartRecurringRideDto,
    @Req() req: Request,
  ) {
    return this.service.startRecurringRide(principal, dto, req.ip);
  }

  @Post('driver/recurring-rides/:rideId/location')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Submit live auto GPS, driving speed (km/h), and 2-min countdown trigger' })
  updateLocation(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
    @Body() dto: RecurringLocationPingDto,
  ) {
    return this.service.updateLocationAndSpeed(principal, rideId, dto);
  }

  @Post('driver/recurring-rides/:rideId/scan-id')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Scan Student ID Card for PICKUP or DROP & notify parent with time/location' })
  scanIdCard(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
    @Body() dto: ScanStudentIdCardDto,
    @Req() req: Request,
  ) {
    return this.service.scanStudentIdCard(principal, rideId, dto, req.ip);
  }

  @Post('driver/recurring-rides/:rideId/complete')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Complete daily ride and stop live GPS sharing' })
  completeRide(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
  ) {
    return this.service.completeRecurringRide(principal, rideId);
  }

  @Get('parent/children/:childId/live-track')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'Parent live track: GPS, driving speed (km/h), 2-min countdown, and ID-scan events' })
  liveTrack(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('childId') childId: string,
  ) {
    return this.service.getParentLiveTrack(principal, childId);
  }
}
