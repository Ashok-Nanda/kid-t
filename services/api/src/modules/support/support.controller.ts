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
import {
  CreateSupportTicketDto,
  ReplySupportTicketDto,
  UpdateSupportTicketDto,
} from './dto/support.dto';
import { SupportService } from './support.service';

@ApiTags('support')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('support')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get('overview')
  @RequirePermissions(Permission.SUPPORT_READ)
  @ApiOperation({ summary: 'Get real-time support desk queue metrics' })
  getOverview(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.supportService.getOverview(principal);
  }

  @Get('tickets')
  @ApiOperation({ summary: 'List support tickets (all org tickets for support/admin, own tickets for parent/driver)' })
  listTickets(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('category') category?: string,
    @Query('assignedToMe') assignedToMe?: string,
    @Query('search') search?: string,
  ) {
    return this.supportService.listTickets(principal, {
      status,
      priority,
      category,
      assignedToMe: assignedToMe === 'true',
      search,
    });
  }

  @Get('tickets/:ticketId')
  @ApiOperation({ summary: 'Get support ticket detail and encrypted conversation thread' })
  getTicketDetail(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('ticketId') ticketId: string,
  ) {
    return this.supportService.getTicketDetail(principal, ticketId);
  }

  @Post('tickets')
  @ApiOperation({ summary: 'Create a new support ticket' })
  createTicket(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateSupportTicketDto,
    @Req() req: Request,
  ) {
    return this.supportService.createTicket(principal, dto, req.ip);
  }

  @Post('tickets/:ticketId/messages')
  @ApiOperation({ summary: 'Reply to a support ticket' })
  replyToTicket(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('ticketId') ticketId: string,
    @Body() dto: ReplySupportTicketDto,
    @Req() req: Request,
  ) {
    return this.supportService.replyToTicket(principal, ticketId, dto, req.ip);
  }

  @Patch('tickets/:ticketId')
  @RequirePermissions(Permission.SUPPORT_MANAGE)
  @ApiOperation({ summary: 'Update support ticket status, priority, or assignee' })
  updateTicket(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('ticketId') ticketId: string,
    @Body() dto: UpdateSupportTicketDto,
    @Req() req: Request,
  ) {
    return this.supportService.updateTicket(principal, ticketId, dto, req.ip);
  }

  @Get('lookup')
  @RequirePermissions(Permission.SUPPORT_READ)
  @ApiOperation({ summary: 'Data-minimized and audited support lookup across parents, children, drivers, and rides' })
  lookup(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query('q') q: string | undefined,
    @Req() req: Request,
  ) {
    return this.supportService.lookup(principal, q ?? '', req.ip);
  }

  @Get('live-rides')
  @RequirePermissions(Permission.SUPPORT_READ)
  @ApiOperation({ summary: 'Monitor active rides with freshness-labelled GPS telemetry for support triage' })
  listLiveRides(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.supportService.listLiveRides(principal);
  }

  @Get('trips')
  @RequirePermissions(Permission.SUPPORT_READ)
  @ApiOperation({ summary: 'List driver trip history with optional driverId & YYYY-MM-DD calendar date filter and record-created GPS locations' })
  listDriverTrips(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query('driverId') driverId?: string,
    @Query('date') date?: string,
  ) {
    return this.supportService.listDriverTripHistory(principal, {
      driverId,
      date,
    });
  }
}
