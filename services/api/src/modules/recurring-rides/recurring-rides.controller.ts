import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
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
  AssignChildStopDto,
  CompleteRecurringRideDto,
  CreateDriverRouteDto,
  CreateParentChildDto,
  InsertRouteStopDto,
  LinkChildToDriverByMobileDto,
  RecurringLocationPingDto,
  RequestManualConfirmationDto,
  RespondManualConfirmationDto,
  ScanStudentIdCardDto,
  StartRecurringRideDto,
  SubmitDriverKycDto,
  UpdateDriverProfileDto,
  UpdateDriverRouteDto,
} from './dto/recurring.dto';
import { RecurringRidesService } from './recurring-rides.service';

@ApiTags('recurring-auto-rides')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller()
export class RecurringRidesController {
  constructor(private readonly service: RecurringRidesService) {}

  @Post('parent/children')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'Parent creates a child profile + Student ID card in DB' })
  createChild(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateParentChildDto,
  ) {
    return this.service.createParentChild(principal, dto);
  }

  @Put('parent/children/:childId')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'Parent updates an existing child profile in DB' })
  updateChild(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('childId') childId: string,
    @Body() dto: CreateParentChildDto,
  ) {
    return this.service.updateParentChild(principal, childId, dto);
  }

  @Get('parent/roster')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'List parent driver links, acceptance state & driver routes/stops' })
  listParentRoster(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.listParentRoster(principal);
  }

  @Get('parent/profile')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'Get decrypted parent profile phone and email from DB' })
  getParentProfile(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.getParentProfile(principal);
  }

  @Put('parent/profile')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'Update parent display name, email, and mobile number' })
  updateParentProfile(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: { displayName?: string; phone?: string; email?: string },
  ) {
    return this.service.updateParentProfile(principal, body);
  }

  @Get('parent/drivers/lookup')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({
    summary:
      'Look up a registered verified Auto Driver by 10-digit mobile number and return profile + routes/stops',
  })
  lookupDriverByMobile(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query('mobile') mobile?: string,
  ) {
    return this.service.lookupDriverByMobile(principal, mobile ?? '');
  }

  @Get('parent/children/:childId/timeline')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'Last 7-day child timeline (pickup/drop times, location, onboard type)' })
  childTimeline(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('childId') childId: string,
    @Query('days') days?: string,
  ) {
    const parsed = days ? parseInt(days, 10) : 7;
    return this.service.getChildTimeline(
      principal,
      childId,
      Number.isFinite(parsed) ? parsed : 7,
    );
  }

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

  @Get('driver/roster/requests')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'List pending & accepted parent child link requests for this driver' })
  listDriverRequests(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.listDriverRosterRequests(principal);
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

  @Get('driver/profile')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Get DB-persisted driver profile, vehicle & KYC completion status' })
  getDriverProfile(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.getDriverProfile(principal);
  }

  @Put('driver/profile')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Save driver profile details to DB and mark profile completed' })
  updateDriverProfile(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: UpdateDriverProfileDto,
  ) {
    return this.service.updateDriverProfile(principal, dto);
  }

  @Put('driver/kyc')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Submit driver KYC & license details to DB and mark KYC completed' })
  submitDriverKyc(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: SubmitDriverKycDto,
    @Req() req: Request,
  ) {
    return this.service.submitDriverKyc(principal, dto, req.ip);
  }

  @Get('driver/routes')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'List all DB-persisted routes & ordered stops for the driver' })
  listRoutes(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.listDriverRoutes(principal);
  }

  @Post('driver/routes')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'One-time setup: Auto Driver creates daily route & stops in DB' })
  createRoute(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateDriverRouteDto,
  ) {
    return this.service.createDriverRoute(principal, dto);
  }

  @Put('driver/routes/:routeId')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Update existing route name & ordered stops (including inserted stops) in DB' })
  updateRoute(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('routeId') routeId: string,
    @Body() dto: UpdateDriverRouteDto,
  ) {
    return this.service.updateDriverRoute(principal, routeId, dto);
  }

  @Post('driver/routes/:routeId/stops')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Insert a new stop between 2 existing stops & re-sequence in DB' })
  insertStop(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('routeId') routeId: string,
    @Body() dto: InsertRouteStopDto,
  ) {
    return this.service.insertStopBetween(principal, routeId, dto);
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

  @Post('driver/recurring-rides/:rideId/request-confirmation')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({
    summary:
      'Driver taps student in list without ID scan: creates confirmation request with GPS & alerts parent with attention sound',
  })
  requestManualConfirmation(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
    @Body() dto: RequestManualConfirmationDto,
    @Req() req: Request,
  ) {
    return this.service.requestManualConfirmation(principal, rideId, dto, req.ip);
  }

  @Get('driver/recurring-rides/:rideId/confirmations')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'List manual pickup/drop confirmation requests & parent replies for a ride' })
  listDriverConfirmations(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
  ) {
    return this.service.listRideConfirmations(principal, rideId);
  }

  @Get('parent/confirmations/pending')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'List pending manual pickup/drop confirmation requests requiring parent attention' })
  listParentPendingConfirmations(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.service.listParentPendingConfirmations(principal);
  }

  @Post('parent/confirmations/:requestId/respond')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'Parent confirms or declines manual pickup/drop request shown with map location' })
  respondManualConfirmation(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('requestId') requestId: string,
    @Body() dto: RespondManualConfirmationDto,
    @Req() req: Request,
  ) {
    return this.service.respondManualConfirmation(principal, requestId, dto, req.ip);
  }

  @Post('driver/recurring-rides/:rideId/complete')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Complete daily ride, store DriverTripSummary in DB, and stop live GPS sharing' })
  completeRide(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('rideId') rideId: string,
    @Body() dto?: CompleteRecurringRideDto,
  ) {
    return this.service.completeRecurringRide(principal, rideId, dto);
  }

  @Get('driver/trips/today')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'List today completed trips with per-student summary from DB' })
  listTodayTrips(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.listDriverTodayTrips(principal);
  }

  @Get('driver/trips/history')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'List full trip history from DB with optional YYYY-MM-DD calendar date filter' })
  listTripHistory(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query('date') date?: string,
  ) {
    return this.service.listDriverTripHistory(principal, date);
  }

  @Get('driver/promotions')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({
    summary:
      'List dynamic hero advertisement & campaign slides (referrals, trips, new features, safety campaigns)',
  })
  listPromotions(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.listDriverPromotions(principal);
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
