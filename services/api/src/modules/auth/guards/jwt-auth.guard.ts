import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthenticatedPrincipal } from '@kid-t/shared';
import { AuthService } from '../auth.service';

export interface AuthenticatedRequest extends Request {
  principal: AuthenticatedPrincipal;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header.');
    }

    const token = header.slice('Bearer '.length).trim();
    const principal = await this.authService.verifyAccessToken(token);
    request.principal = principal;
    return true;
  }
}
