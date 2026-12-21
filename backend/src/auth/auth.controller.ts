import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { UsersService } from '../users/users.service.js';
import { FirebaseAuthGuard } from './firebase-auth.guard.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly users: UsersService) {}

  // 로그인 직후 호출. 유저가 없으면 만들고, 프로필 입력 여부(needsProfile)를 알려준다
  @Get('me')
  @UseGuards(FirebaseAuthGuard)
  @ApiBearerAuth()
  async me(@Req() request: { user: DecodedIdToken }) {
    const user = await this.users.findOrCreate(request.user);
    return { user, needsProfile: !user.type || !user.name };
  }
}
