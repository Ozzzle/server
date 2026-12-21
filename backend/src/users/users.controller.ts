import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { FirebaseAuthGuard } from '../auth/firebase-auth.guard.js';
import { UsersService } from './users.service.js';
import { UpdateProfileDto } from './users.dto.js';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(FirebaseAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  // MAT-01: 동행 상대 확인
  @Get(':id')
  profile(@Param('id', ParseIntPipe) id: number) {
    return this.users.publicProfile(id);
  }

  // AUTH-05: 회원가입 후 프로필 입력
  @Patch('me')
  updateMe(
    @Req() request: { user: DecodedIdToken },
    @Body() body: UpdateProfileDto,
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
