import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedPrincipal } from '@kid-t/shared';

export const CurrentPrincipal = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedPrincipal => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ principal: AuthenticatedPrincipal }>();
    return request.principal;
  },
);
