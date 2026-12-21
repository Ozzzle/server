import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { QuestsService } from './quests.service.js';

// 시즌 퀘스트는 공개 정보라 조회는 로그인 없이 가능 (참여·인증 API는 로그인 필요)
@ApiTags('quests')
@Controller('quests')
export class QuestsController {
  constructor(private readonly quests: QuestsService) {}

  // GET /quests?regionId=3
  @Get()
  @ApiOperation({ summary: '퀘스트 목록 (좋아요 내림차순 → 마감일 오름차순)' })
  @ApiQuery({
    name: 'regionId',
    required: false,
    description: '도시 ID로 필터',
  })
  list(@Query('regionId') regionId?: string) {
    const id = regionId ? Number(regionId) : undefined;
    return this.quests.list(id && Number.isInteger(id) ? id : undefined);
  }

  @Get(':id')
  @ApiOperation({ summary: '퀘스트 상세' })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.quests.get(id);
  }
}
