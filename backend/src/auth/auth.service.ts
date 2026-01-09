import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async signIn(username: string, pass: string): Promise<{ access_token: string; user: any }> {
    const user = await this.usersService.findOne(username);
    if (!user || !user.password) {
      throw new UnauthorizedException('用户不存在');
    }
    
    if (user.status === 'disabled') {
      throw new UnauthorizedException('该账号已被禁用，请联系管理员');
    }

    const isMatch = await bcrypt.compare(pass, user.password);
    if (!isMatch) {
      throw new UnauthorizedException();
    }
    const payload = { sub: user.id, username: user.username, role: user.role };
    return {
      access_token: await this.jwtService.signAsync(payload),
      user: { id: user.id, username: user.username, email: user.email, avatar: user.avatar, role: user.role },
    };
  }

  async register(username: string, pass: string, email?: string) {
    const user = await this.usersService.findOne(username);
    if (user) {
      throw new ConflictException('用户名已存在');
    }
    return this.usersService.create({ username, password: pass, email });
  }
}
