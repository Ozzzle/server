import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

// 목록·상세에서 같이 내려줄 지역 정보 (도시 → 주)
const withRegion = {
  region: {
    select: {
      id: true,
      name: true,
      parent: { select: { id: true, name: true } },
    },
  },
} as const;

@Injectable()
export class QuestsService {
  constructor(private readonly prisma: PrismaService) {}

  // 기본 정렬: 좋아요 내림차순 → 마감일 오름차순. 마감이 지난 퀘스트는 제외
  list(regionId?: number) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    return this.prisma.quest.findMany({
      where: { endDate: { gte: today }, ...(regionId ? { regionId } : {}) },
      orderBy: [{ likeCount: 'desc' }, { endDate: 'asc' }, { id: 'asc' }],
      include: withRegion,
    });
  }

  async get(id: number) {
    const quest = await this.prisma.quest.findUnique({
      where: { id },
      include: withRegion,
    });
    if (!quest) throw new NotFoundException('퀘스트를 찾을 수 없어요');
    return quest;
  }
}
