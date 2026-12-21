import {
  Body,
  Controller,
  Delete,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { FirebaseAuthGuard } from '../auth/firebase-auth.guard.js';
import { UsersService, type ProfileInput } from './users.service.js';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(FirebaseAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  // AUTH-05: 회원가입 후 프로필 입력
  @Patch('me')
  updateMe(
    @Req() request: { user: DecodedIdToken },
    @Body() body: ProfileInput,
  ) {
    return this.users.updateProfile(request.user.uid, body);
  }

  // 회원탈퇴
  @Delete('me')
  async deleteMe(@Req() request: { user: DecodedIdToken }) {
    await this.users.deleteAccount(request.user.uid);
    return { ok: true };
  }
}
