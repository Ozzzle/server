import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { FirebaseAuthGuard } from './firebase-auth.guard.js';

@Controller('auth')
export class AuthController {
  @Get('me')
  @UseGuards(FirebaseAuthGuard)
  me(@Req() request: { user: DecodedIdToken }) {
    const { uid, email, name, picture } = request.user;
    return { uid, email, name, picture };
  }
}
