import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthenticatedPrincipal } from '@kid-t/shared';
import { AuthService } from './auth.service';
import { CurrentPrincipal } from './decorators/current-principal.decorator';
import { LoginDto } from './dto/login.dto';
import { GoogleAuthDto, SendOtpDto, VerifyOtpDto } from './dto/otp-google.dto';
import {
  TwoFactorChallengeDto,
  TwoFactorCodeDto,
  UpdateProfileDto,
} from './dto/profile-2fa.dto';
import { RefreshTokenDto, RestoreSessionDto } from './dto/refresh.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate user and issue rotating session tokens' })
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto.email, dto.password, dto.organizationSlug, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('otp/send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send OTP to mobile number (debug common OTP: 130120 in non-prod)' })
  sendOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendOtp(dto.phone, dto.role);
  }

  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify OTP and sign in or auto sign up user' })
  verifyOtp(@Body() dto: VerifyOtpDto, @Req() req: Request) {
    return this.authService.verifyOtp(
      dto.phone,
      dto.otp,
      dto.role,
      dto.displayName,
      {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
    );
  }

  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Continue with Google (verifies Google ID token when provided)' })
  googleAuth(@Body() dto: GoogleAuthDto, @Req() req: Request) {
    return this.authService.loginWithGoogle(
      {
        idToken: dto.idToken,
        email: dto.email,
        displayName: dto.displayName,
        role: dto.role,
      },
      {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
    );
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue a fresh access token' })
  refresh(@Body() dto: RefreshTokenDto, @Req() req: Request) {
    return this.authService.refresh(dto.refreshToken, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('session/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Restore active local dev session stored in backend (non-production loopback only)',
  })
  restoreSession(@Body() dto: RestoreSessionDto, @Req() req: Request) {
    return this.authService.restoreLocalSession(dto.role, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke the current session' })
  logout(@CurrentPrincipal() principal: AuthenticatedPrincipal, @Req() req: Request) {
    return this.authService.logout(principal, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return current authenticated principal and permissions' })
  me(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return principal;
  }

  @Get('sessions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List active logged-in devices/sessions for the current user' })
  listSessions(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.authService.listActiveSessions(principal);
  }

  @Delete('sessions/:sessionId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Log out a specific logged-in device/session remotely' })
  revokeSession(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('sessionId') sessionId: string,
    @Req() req: Request,
  ) {
    return this.authService.revokeSessionById(principal, sessionId, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('sessions/revoke-others')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Log out all other devices except the current session' })
  revokeOtherSessions(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Req() req: Request,
  ) {
    return this.authService.revokeOtherSessions(principal, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user profile and 2FA status' })
  getProfile(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.authService.getProfile(principal);
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update profile display name, phone, language, or password' })
  updateProfile(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: UpdateProfileDto,
    @Req() req: Request,
  ) {
    return this.authService.updateProfile(principal, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('2fa/setup')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate TOTP secret and otpauth URI to enroll 2FA' })
  setupTwoFactor(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    return this.authService.setupTwoFactor(principal);
  }

  @Post('2fa/verify-setup')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify 6-digit TOTP code and enable 2FA with backup codes' })
  verifySetupTwoFactor(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: TwoFactorCodeDto,
    @Req() req: Request,
  ) {
    return this.authService.verifySetupTwoFactor(principal, dto.code, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('2fa/disable')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Disable 2FA after verifying TOTP or backup code' })
  disableTwoFactor(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: TwoFactorCodeDto,
    @Req() req: Request,
  ) {
    return this.authService.disableTwoFactor(principal, dto.code, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('2fa/challenge')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete login when 2FA is enabled' })
  completeTwoFactorChallenge(
    @Body() dto: TwoFactorChallengeDto,
    @Req() req: Request,
  ) {
    return this.authService.completeTwoFactorChallenge(
      dto.challengeToken,
      dto.code,
      {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
    );
  }
}
