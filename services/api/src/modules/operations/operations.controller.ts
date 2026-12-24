import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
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
  CreateChildDto,
  CreateDriverDto,
  CreateJourneyDto,
  CreateRouteDto,
  CreateScheduleDto,
  CreateVehicleDto,
  LinkGuardianDto,
  ReviewDriverVerificationDto,
  SubmitDriverVerificationDto,
  UpdateVehicleStatusDto,
} from './dto/operations.dto';
import { OperationsService } from './operations.service';

@ApiTags('admin-operations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin')
export class OperationsController {
  constructor(private readonly ops: OperationsService) {}

  // --- Children & Guardian Links ---

  @Post('children')
  @RequirePermissions(Permission.CHILD_MANAGE)
  @ApiOperation({ summary: 'Create a child record (full name encrypted at rest)' })
  createChild(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateChildDto,
    @Req() req: Request,
  ) {
    return this.ops.createChild(principal, dto, req.ip);
  }

  @Get('children')
  @RequirePermissions(Permission.CHILD_READ)
  @ApiOperation({ summary: 'List children within caller organization scope' })
  listChildren(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Req() req: Request,
  ) {
    return this.ops.listChildren(principal, req.ip);
  }

  @Post('children/:childId/guardians')
  @RequirePermissions(Permission.GUARDIAN_MANAGE)
  @ApiOperation({ summary: 'Link and verify a guardian for a child' })
  linkGuardian(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('childId') childId: string,
    @Body() dto: LinkGuardianDto,
    @Req() req: Request,
  ) {
    return this.ops.linkGuardian(principal, childId, dto, req.ip);
  }

  @Post('children/:childId/guardians/:linkId/revoke')
  @RequirePermissions(Permission.GUARDIAN_MANAGE)
  @ApiOperation({ summary: 'Revoke a guardian-child authorization link' })
  revokeGuardian(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('childId') childId: string,
    @Param('linkId') linkId: string,
    @Req() req: Request,
  ) {
    return this.ops.revokeGuardianLink(principal, childId, linkId, req.ip);
  }

  // --- Drivers & Verification ---

  @Post('drivers')
  @RequirePermissions(Permission.DRIVER_MANAGE)
  @ApiOperation({ summary: 'Create a driver record in caller organization' })
  createDriver(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateDriverDto,
    @Req() req: Request,
  ) {
    return this.ops.createDriver(principal, dto, req.ip);
  }

  @Get('drivers')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'List drivers and verification status' })
  listDrivers(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.ops.listDrivers(principal);
  }

  @Post('drivers/:driverId/verifications')
  @RequirePermissions(Permission.DRIVER_MANAGE)
  @ApiOperation({ summary: 'Submit private object-storage verification evidence' })
  submitVerification(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('driverId') driverId: string,
    @Body() dto: SubmitDriverVerificationDto,
    @Req() req: Request,
  ) {
    return this.ops.submitDriverVerification(principal, driverId, dto, req.ip);
  }

  @Post('drivers/:driverId/verifications/:verificationId/review')
  @RequirePermissions(Permission.DRIVER_VERIFY)
  @ApiOperation({ summary: 'Approve or reject driver verification' })
  reviewVerification(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('driverId') driverId: string,
    @Param('verificationId') verificationId: string,
    @Body() dto: ReviewDriverVerificationDto,
    @Req() req: Request,
  ) {
    return this.ops.reviewDriverVerification(
      principal,
      driverId,
      verificationId,
      dto,
      req.ip,
    );
  }

  // --- Fleet: Vehicles, Routes & Schedules ---

  @Post('vehicles')
  @RequirePermissions(Permission.VEHICLE_MANAGE)
  @ApiOperation({ summary: 'Register a vehicle in caller organization' })
  createVehicle(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateVehicleDto,
    @Req() req: Request,
  ) {
    return this.ops.createVehicle(principal, dto, req.ip);
  }

  @Get('vehicles')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'List vehicles in caller organization' })
  listVehicles(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.ops.listVehicles(principal);
  }

  @Patch('vehicles/:vehicleId/status')
  @RequirePermissions(Permission.VEHICLE_MANAGE)
  @ApiOperation({ summary: 'Update vehicle approval status' })
  updateVehicleStatus(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('vehicleId') vehicleId: string,
    @Body() dto: UpdateVehicleStatusDto,
    @Req() req: Request,
  ) {
    return this.ops.updateVehicleStatus(principal, vehicleId, dto.status, req.ip);
  }

  @Post('routes')
  @RequirePermissions(Permission.ROUTE_MANAGE)
  @ApiOperation({ summary: 'Create a route with ordered stops' })
  createRoute(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateRouteDto,
    @Req() req: Request,
  ) {
    return this.ops.createRoute(principal, dto, req.ip);
  }

  @Get('routes')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'List routes and ordered stops' })
  listRoutes(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.ops.listRoutes(principal);
  }

  @Post('schedules')
  @RequirePermissions(Permission.ROUTE_MANAGE)
  @ApiOperation({ summary: 'Create a recurring route schedule' })
  createSchedule(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateScheduleDto,
    @Req() req: Request,
  ) {
    return this.ops.createSchedule(principal, dto, req.ip);
  }

  @Get('schedules')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'List schedules in caller organization' })
  listSchedules(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.ops.listSchedules(principal);
  }

  // --- Journeys ---

  @Post('journeys')
  @RequirePermissions(Permission.JOURNEY_MANAGE)
  @ApiOperation({
    summary:
      'Create a planned journey (enforces approved driver, approved vehicle, and verified guardian links)',
  })
  createJourney(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateJourneyDto,
    @Req() req: Request,
  ) {
    return this.ops.createJourney(principal, dto, req.ip);
  }

  @Get('journeys')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'List journeys in caller organization' })
  listJourneys(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.ops.listJourneys(principal);
  }

  @Post('journeys/:journeyId/publish')
  @RequirePermissions(Permission.JOURNEY_MANAGE)
  @ApiOperation({ summary: 'Publish a PLANNED journey assignment' })
  publishJourney(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('journeyId') journeyId: string,
    @Req() req: Request,
  ) {
    return this.ops.publishJourney(principal, journeyId, req.ip);
  }

  @Get('live-rides')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'List active journeys, recurring rides, and direct rides with real GPS telemetry' })
  listLiveRides(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.ops.listLiveRides(principal);
  }

  @Get('referrals')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'List parent referrals within caller organization scope' })
  listReferrals(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.ops.listReferrals(principal);
  }
}
