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
  RecordPickupDropDto,
  SubmitLocationDto,
} from './dto/mobile-journey.dto';
import { MobileJourneyService } from './mobile-journey.service';

@ApiTags('mobile-journeys')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller()
export class MobileJourneyController {
  constructor(private readonly service: MobileJourneyService) {}

  // --- Driver App Endpoints ---

  @Get('driver/journeys')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'List journeys assigned to the authenticated driver' })
  listDriverJourneys(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.listDriverAssignedJourneys(principal);
  }

  @Post('driver/journeys/:journeyId/start')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Start an assigned PUBLISHED journey' })
  startJourney(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('journeyId') journeyId: string,
    @Req() req: Request,
  ) {
    return this.service.startJourney(principal, journeyId, req.ip);
  }

  @Post('driver/journeys/:journeyId/location')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Submit timestamped GPS sample for an ACTIVE journey' })
  submitLocation(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('journeyId') journeyId: string,
    @Body() dto: SubmitLocationDto,
  ) {
    return this.service.submitLocation(principal, journeyId, dto);
  }

  @Post('driver/journeys/:journeyId/events')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Record an idempotent pickup or drop event' })
  recordPickupDrop(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('journeyId') journeyId: string,
    @Body() dto: RecordPickupDropDto,
    @Req() req: Request,
  ) {
    return this.service.recordPickupDrop(principal, journeyId, dto, req.ip);
  }

  @Post('driver/journeys/:journeyId/complete')
  @RequirePermissions(Permission.JOURNEY_VIEW_ASSIGNED)
  @ApiOperation({ summary: 'Complete an ACTIVE journey and stop live tracking' })
  completeJourney(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('journeyId') journeyId: string,
    @Req() req: Request,
  ) {
    return this.service.completeJourney(principal, journeyId, req.ip);
  }

  // --- Parent App Endpoints ---

  @Get('parent/children')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({ summary: 'List children with active verified guardian link' })
  listParentChildren(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.listParentChildren(principal);
  }

  @Get('parent/children/:childId/active-journey')
  @RequirePermissions(Permission.JOURNEY_VIEW_CHILD)
  @ApiOperation({
    summary:
      'Get authorized child journey status, freshness-labelled live location (ACTIVE only), and milestones',
  })
  getChildActiveJourney(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('childId') childId: string,
    @Req() req: Request,
  ) {
    return this.service.getParentChildActiveJourney(principal, childId, req.ip);
  }
}
