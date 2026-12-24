import {
  Body,
  Controller,
  Get,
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
import { AssistantService } from './assistant.service';
import { AskAssistantDto } from './dto/assistant.dto';

@ApiTags('command-center-and-assistant')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller()
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Get('admin/command-center')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'Evaluate live end-to-end transport flow issues and required admin actions' })
  getAdminCommandCenter(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query('panel') panel?: string,
  ) {
    return this.assistantService.getCommandCenter(
      principal,
      panel === 'support' ? 'support' : 'admin',
    );
  }

  @Get('support/command-center')
  @RequirePermissions(Permission.SUPPORT_READ)
  @ApiOperation({ summary: 'Evaluate live flow issues and required support actions' })
  getSupportCommandCenter(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.assistantService.getCommandCenter(principal, 'support');
  }

  @Post('assistant/ask')
  @RequirePermissions(Permission.ORG_READ)
  @ApiOperation({ summary: 'Ask the Personal Operations Assistant about live DB status and latest updates' })
  askAssistant(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: AskAssistantDto,
    @Req() req: Request,
  ) {
    return this.assistantService.askAssistant(
      principal,
      dto.question,
      dto.panelContext ?? 'admin',
      req.ip,
    );
  }
}
