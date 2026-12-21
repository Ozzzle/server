import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { FirebaseAuthGuard } from '../auth/firebase-auth.guard.js';
import { UsersService } from '../users/users.service.js';
import {
  CreateQuestDto,
  ListQuestsDto,
  MonthDto,
  UpdateQuestDto,
} from './quests.dto.js';
import { QuestsService } from './quests.service.js';

// 조회는 로그인 없이 가능, 작성·참여·인증은 로그인 필요
@ApiTags('quests')
@Controller()
export class QuestsController {
  constructor(
    private readonly quests: QuestsService,
    private readonly users: UsersService,
  ) {}

  @Get('regions')
  @ApiOperation({ summary: '주 → 도시 목록' })
  regions() {
    return this.quests.regions();
  }

  @Get('quests')
  @ApiOperation({ summary: '퀘스트 목록 (좋아요 내림차순 → 마감일 오름차순)' })
  list(@Query() query: ListQuestsDto) {
    return this.quests.list(query);
  }

  @Get('me/recommended-quests')
  @UseGuards(FirebaseAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '체류 기간에 맞춘 시즌 퀘스트 (QST-01)' })
  async recommended(
    @Req() request: { user: DecodedIdToken },
    @Query() query: MonthDto,
  ) {
    const user = await this.users.findOrCreate(request.user);
    return this.quests.recommended(user, query);
  }

  @Patch('quests/:id')
  @UseGuards(FirebaseAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '내 동행 퀘스트 수정 (LOC-03)' })
  async update(
    @Req() request: { user: DecodedIdToken },
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateQuestDto,
  ) {
    const user = await this.users.findOrCreate(request.user);
    return this.quests.update(user.id, id, body);
  }

  @Get('quests/:id')
  @ApiOperation({ summary: '퀘스트 상세' })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.quests.get(id);
  }

  @Post('quests')
  @UseGuards(FirebaseAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '동행 퀘스트 등록 (Q-11~14)' })
  async create(
    @Req() request: { user: DecodedIdToken },
    @Body() body: CreateQuestDto,
  ) {
    const user = await this.users.findOrCreate(request.user);
    if (!user.type) {
      throw new BadRequestException(
        '프로필(관광객/현지인)을 먼저 입력해주세요',
      );
    }
    return this.quests.create(user.id, user.type, body);
  }
}
