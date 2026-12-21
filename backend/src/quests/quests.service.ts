import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  monthRange,
  STATE_CODES,
  today,
  withRegion,
  withStateCode,
} from '../common/region.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateQuestDto,
  ListQuestsDto,
  MonthDto,
  UpdateQuestDto,
} from './quests.dto.js';

// 상세에서 보여줄 작성자 정보 (이메일 등은 내보내지 않는다)
const withAuthor = {
  author: {
    select: { id: true, name: true, photoUrl: true, bio: true, type: true },
  },
} as const;

@Injectable()
export class QuestsService {
  constructor(private readonly prisma: PrismaService) {}

  regions() {
    return this.prisma.region.findMany({
      where: { parentId: null },
      select: {
        id: true,
        name: true,
        children: {
          select: { id: true, name: true },
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  // 기본 정렬: 좋아요 내림차순 → 마감일 오름차순. 마감이 지난 퀘스트는 제외
  async list({ regionId, state, type, q, year, month }: ListQuestsDto) {
    const where: Prisma.QuestWhereInput = {
      endDate: { gte: today() },
      ...monthRange(year, month),
    };
    if (regionId) where.regionId = regionId;
    if (type) where.authorType = type;
    if (state) {
      const name = Object.keys(STATE_CODES).find(
        (n) => STATE_CODES[n] === state,
      );
      where.region = { parent: { name } };
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { place: { contains: q, mode: 'insensitive' } },
        { tags: { has: q } },
      ];
    }
    const quests = await this.prisma.quest.findMany({
      where,
      orderBy: [{ likeCount: 'desc' }, { endDate: 'asc' }, { id: 'asc' }],
      include: withRegion,
    });
    return quests.map(withStateCode);
  }

  async get(id: number) {
    const quest = await this.prisma.quest.findUnique({
      where: { id },
      include: {
        ...withRegion,
        ...withAuthor,
        _count: { select: { matches: { where: { status: 'ACCEPTED' } } } },
      },
    });
    if (!quest) throw new NotFoundException('퀘스트를 찾을 수 없어요');
    const { _count, ...rest } = quest;
    return { ...withStateCode(rest), memberCount: _count.matches };
  }

  async create(userId: number, type: 'LOCAL' | 'TOURIST', dto: CreateQuestDto) {
    const { city, startDate, endDate, photoUrls, ...data } = dto;
    const start = new Date(startDate.slice(0, 10));
    const end = new Date(endDate.slice(0, 10));
    if (start < today() || end < start) {
      throw new BadRequestException('날짜가 올바르지 않아요');
    }
    const region = await this.prisma.region.findFirst({
      where: { name: city, parentId: { not: null } },
    });
    if (!region) throw new BadRequestException('지원하지 않는 도시예요');

    const quest = await this.prisma.quest.create({
      data: {
        ...data,
        startDate: start,
        endDate: end,
        photoUrls,
        coverPhotoUrl: photoUrls[0],
        proofGuide: 'Verify with 1 photo and your location',
        authorId: userId,
        authorType: type,
        regionId: region.id,
      },
    });
    return this.get(quest.id);
  }

  // QST-01: 단기 체류자(SHORT)는 미니 퀘스트를 위로. 일반 퀘스트도 함께 보여준다
  async recommended(
    user: { id: number; stayType: 'SHORT' | 'LONG' | null },
    { year, month }: MonthDto,
  ) {
    const quests = await this.prisma.quest.findMany({
      where: {
        authorType: 'SEASON',
        endDate: { gte: today() },
        ...monthRange(year, month),
      },
      orderBy: [{ likeCount: 'desc' }, { endDate: 'asc' }, { id: 'asc' }],
      include: {
        ...withRegion,
        participants: {
          where: { userId: user.id },
          select: { status: true },
        },
      },
    });
    if (user.stayType === 'SHORT') {
      quests.sort((a, b) => Number(b.isMini) - Number(a.isMini));
    }
    return quests.map(({ participants, ...quest }) => ({
      ...withStateCode(quest),
      myStatus: participants[0]?.status ?? null,
    }));
  }

  // LOC-03: 작성자만 수정
  async update(userId: number, id: number, dto: UpdateQuestDto) {
    const quest = await this.prisma.quest.findUnique({ where: { id } });
    if (!quest) throw new NotFoundException('퀘스트를 찾을 수 없어요');
    if (quest.authorId !== userId) {
      throw new ForbiddenException('작성자만 수정할 수 있어요');
    }
    const { city, startDate, endDate, photoUrls, ...data } = dto;
    const start = startDate
      ? new Date(startDate.slice(0, 10))
      : quest.startDate;
    const end = endDate ? new Date(endDate.slice(0, 10)) : quest.endDate;
    const moved = start.getTime() !== quest.startDate.getTime();
    if (end < start || (moved && start < today())) {
      throw new BadRequestException('날짜가 올바르지 않아요');
    }
    if (data.capacity !== undefined) {
      const members = await this.prisma.matchRequest.count({
        where: { questId: id, status: 'ACCEPTED' },
      });
      if (data.capacity < members) {
        throw new BadRequestException(`이미 ${members}명이 참여 중이에요`);
      }
    }
    let regionId: number | undefined;
    if (city !== undefined) {
      const region = await this.prisma.region.findFirst({
        where: { name: city, parentId: { not: null } },
      });
      if (!region) throw new BadRequestException('지원하지 않는 도시예요');
      regionId = region.id;
    }
    await this.prisma.quest.update({
      where: { id },
      data: {
        ...data,
        regionId,
        startDate: start,
        endDate: end,
        ...(photoUrls ? { photoUrls, coverPhotoUrl: photoUrls[0] } : {}),
      },
    });
    return this.get(id);
  }
}
