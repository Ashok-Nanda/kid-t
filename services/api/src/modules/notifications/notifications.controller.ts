import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedPrincipal } from '@kid-t/shared';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RegisterDeviceTokenDto } from './dto/notification.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Post('devices')
  @ApiOperation({ summary: 'Register a push notification device token' })
  registerDevice(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: RegisterDeviceTokenDto,
  ) {
    return this.service.registerDevice(principal, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List authenticated user notification history' })
  list(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query('limit') limit?: string,
  ) {
    const parsed = limit ? Number.parseInt(limit, 10) : 30;
    return this.service.listForUser(
      principal,
      Number.isFinite(parsed) ? parsed : 30,
    );
  }
}
