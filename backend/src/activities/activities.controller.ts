import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { FirebaseAuthGuard } from '../auth/firebase-auth.guard.js';
import { UsersService } from '../users/users.service.js';
import {
  AnswerRequestDto,
  UploadDto,
  HomeDto,
  JoinRequestDto,
  MyQuestsDto,
  SendMessageDto,
  VerifyDto,
} from './activities.dto.js';
import { UploadsService } from './uploads.service.js';
import { ActivitiesService } from './activities.service.js';

type Auth = { user: DecodedIdToken };
const Id = () => Param('id', ParseIntPipe);

@ApiBearerAuth()
@UseGuards(FirebaseAuthGuard)
@Controller()
export class ActivitiesController {
  constructor(
    private readonly activities: ActivitiesService,
    private readonly users: UsersService,
    private readonly uploads: UploadsService,
  ) {}

  private async userId(request: Auth) {
    return (await this.users.findOrCreate(request.user)).id;
  }

  @Put('quests/:id/like')
  @ApiTags('likes')
  @ApiOperation({ summary: '좋아요' })
  async like(@Req() req: Auth, @Id() id: number) {
    return this.activities.like(await this.userId(req), id, true);
  }

  @Delete('quests/:id/like')
  @ApiTags('likes')
  @ApiOperation({ summary: '좋아요 취소' })
  async unlike(@Req() req: Auth, @Id() id: number) {
    return this.activities.like(await this.userId(req), id, false);
  }

  @Post('quests/:id/join')
  @ApiTags('season')
  @ApiOperation({ summary: '시즌 퀘스트 시작' })
  async join(@Req() req: Auth, @Id() id: number) {
    return this.activities.join(await this.userId(req), id);
  }

  @Delete('quests/:id/join')
  @ApiTags('season')
  @ApiOperation({ summary: '시즌 퀘스트 취소' })
  async leave(@Req() req: Auth, @Id() id: number) {
    return this.activities.leave(await this.userId(req), id);
  }

  @Post('quests/:id/requests')
  @ApiTags('requests')
  @ApiOperation({ summary: '동행 신청 (시드 퀘스트는 바로 수락)' })
  async request(
    @Req() req: Auth,
    @Id() id: number,
    @Body() body: JoinRequestDto,
  ) {
    return this.activities.request(await this.userId(req), id, body);
  }

  @Delete('quests/:id/requests')
  @ApiTags('requests')
  @ApiOperation({ summary: '내 신청 취소' })
  async cancel(@Req() req: Auth, @Id() id: number) {
    return this.activities.cancelRequest(await this.userId(req), id);
  }

  @Get('me/requests')
  @ApiTags('requests')
  @ApiOperation({ summary: '내가 받은 대기 중인 신청' })
  async received(@Req() req: Auth) {
    return this.activities.receivedRequests(await this.userId(req));
  }

  @Patch('requests/:id')
  @ApiTags('requests')
  @ApiOperation({ summary: '신청 수락·거절 (작성자)' })
  async answer(
    @Req() req: Auth,
    @Id() id: number,
    @Body() body: AnswerRequestDto,
  ) {
    return this.activities.answer(await this.userId(req), id, body.status);
  }

  @Post('quests/:id/verify')
  @ApiTags('verify')
  @ApiOperation({ summary: '사진·위치 인증 (한 번만, 수정 불가)' })
  async verify(@Req() req: Auth, @Id() id: number, @Body() body: VerifyDto) {
    return this.activities.verify(await this.userId(req), id, body);
  }

  @Get('me/home')
  @ApiTags('me')
  @ApiOperation({ summary: '홈: 월별 퍼즐 조각과 내 활동' })
  async home(@Req() req: Auth, @Query() query: HomeDto) {
    return this.activities.home(
      await this.userId(req),
      query.year,
      query.month,
    );
  }

  @Get('me/quests')
  @ApiTags('me')
  @ApiOperation({ summary: '내 퀘스트 (시즌·신청·개설·좋아요)' })
  async myQuests(@Req() req: Auth, @Query() query: MyQuestsDto) {
    return this.activities.myQuests(await this.userId(req), query.tab);
  }

  @Get('me/badges')
  @ApiTags('me')
  @ApiOperation({ summary: '내가 얻은 배지' })
  async badges(@Req() req: Auth) {
    return this.activities.badges(await this.userId(req));
  }

  @Get('me/records/:id')
  @ApiTags('me')
  @ApiOperation({ summary: '내 인증 기록 (id = 퀘스트 id)' })
  async record(@Req() req: Auth, @Id() id: number) {
    return this.activities.record(await this.userId(req), id);
  }

  @Post('uploads')
  @ApiTags('verify')
  @ApiOperation({
    summary:
      '사진 업로드 주소 받기 → uploadUrl로 PUT, photoUrl을 인증·퀘스트에 사용',
  })
  async upload(@Req() req: Auth, @Body() body: UploadDto) {
    return this.uploads.sign(await this.userId(req), body.contentType);
  }

  @Get('chats')
  @ApiTags('chats')
  @ApiOperation({ summary: '채팅방 목록' })
  async rooms(@Req() req: Auth) {
    return this.activities.rooms(await this.userId(req));
  }

  @Get('chats/:id/messages')
  @ApiTags('chats')
  @ApiOperation({ summary: '메시지 조회 + 읽음 처리 (id = 퀘스트 id)' })
  async messages(@Req() req: Auth, @Id() id: number) {
    return this.activities.messages(await this.userId(req), id);
  }

  @Post('chats/:id/messages')
  @ApiTags('chats')
  @ApiOperation({ summary: '메시지 보내기 (id = 퀘스트 id)' })
  async send(@Req() req: Auth, @Id() id: number, @Body() body: SendMessageDto) {
    return this.activities.send(await this.userId(req), id, body.content);
  }
}
