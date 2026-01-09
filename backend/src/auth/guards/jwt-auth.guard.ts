import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    // 在这里可以添加自定义的逻辑
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    // 你可以抛出一个自定义的异常
    if (err || !user) {
      throw err || new UnauthorizedException();
    }
    return user;
  }
}
