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
import { CreateIncidentDto, UpdateIncidentDto } from './dto/incident.dto';
import { IncidentsService } from './incidents.service';

@ApiTags('incidents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller()
export class IncidentsController {
  constructor(private readonly service: IncidentsService) {}

  @Post('incidents')
  @ApiOperation({ summary: 'Report an operational or safety exception within caller organization' })
  reportIncident(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateIncidentDto,
    @Req() req: Request,
  ) {
    return this.service.reportIncident(principal, dto, req.ip);
  }

  @Get('admin/incidents')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'List incidents within caller organization scope' })
  listIncidents(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.service.listIncidents(principal);
  }

  @Patch('admin/incidents/:incidentId')
  @RequirePermissions(Permission.INCIDENT_MANAGE)
  @ApiOperation({ summary: 'Acknowledge or resolve an incident' })
  updateIncident(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('incidentId') incidentId: string,
    @Body() dto: UpdateIncidentDto,
    @Req() req: Request,
  ) {
    return this.service.updateIncident(principal, incidentId, dto, req.ip);
  }
}
