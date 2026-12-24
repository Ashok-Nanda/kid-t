import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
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
import { DeveloperService } from './developer.service';
import { TestIntegrationDto, UpsertIntegrationDto } from './dto/developer.dto';

@ApiTags('admin-developer')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/developer')
export class DeveloperController {
  constructor(private readonly developerService: DeveloperService) {}

  @Get('overview')
  @RequirePermissions(Permission.DEVELOPER_READ)
  @ApiOperation({ summary: 'Get live runtime diagnostics and integration health summary' })
  getOverview(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.developerService.getOverview(principal);
  }

  @Get('integrations')
  @RequirePermissions(Permission.DEVELOPER_READ)
  @ApiOperation({ summary: 'List all platform integration configurations with masked secrets' })
  listIntegrations(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.developerService.listIntegrations(principal);
  }

  @Get('map-config')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'Get non-secret Maps provider and telemetry settings for live map UI' })
  getMapConfig(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.developerService.getClientMapConfig(principal);
  }

  @Put('integrations/:category')
  @RequirePermissions(Permission.DEVELOPER_MANAGE)
  @ApiOperation({ summary: 'Save and encrypt integration configuration for an organization' })
  upsertIntegration(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('category') category: string,
    @Body() dto: UpsertIntegrationDto,
    @Req() req: Request,
  ) {
    return this.developerService.upsertIntegration(principal, category, dto, req.ip);
  }

  @Post('integrations/:category/test')
  @RequirePermissions(Permission.DEVELOPER_MANAGE)
  @ApiOperation({ summary: 'Validate and test connectivity for an integration category' })
  testIntegration(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('category') category: string,
    @Body() dto: TestIntegrationDto,
    @Req() req: Request,
  ) {
    return this.developerService.testIntegration(principal, category, dto, req.ip);
  }

  @Post('integrations/:category/templates/preview')
  @RequirePermissions(Permission.DEVELOPER_READ)
  @ApiOperation({ summary: 'Render a preview of an integration template with variables' })
  previewTemplate(
    @Param('category') category: string,
    @Body()
    dto: {
      body: string;
      subject?: string;
      variables?: Record<string, string>;
    },
  ) {
    return this.developerService.previewTemplate(
      category,
      dto.body ?? '',
      dto.subject,
      dto.variables,
    );
  }
}
