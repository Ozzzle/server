import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { QUESTS, REGIONS } from './quests.data.js';

// 서버 시작 때 지역과 시드 퀘스트를 넣는다. 이미 있는 것(slug)은 건드리지 않는다
@Injectable()
export class QuestsSeedService implements OnModuleInit {
  private readonly logger = new Logger(QuestsSeedService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    try {
      await this.seed();
    } catch (e) {
      // 시드 실패가 서버 시작을 막지 않도록 로그만 남긴다
      this.logger.error(
        '퀘스트 시드 실패',
        e instanceof Error ? e.stack : String(e),
      );
    }
  }

  private async seed() {
    const cityIds = new Map<string, number>();
    for (const [state, cities] of Object.entries(REGIONS)) {
      const parent =
        (await this.prisma.region.findFirst({
          where: { name: state, parentId: null },
        })) ?? (await this.prisma.region.create({ data: { name: state } }));
      for (const city of cities) {
        const row =
          (await this.prisma.region.findFirst({
            where: { name: city, parentId: parent.id },
          })) ??
          (await this.prisma.region.create({
            data: { name: city, parentId: parent.id },
          }));
        cityIds.set(city, row.id);
      }
    }

    const { count } = await this.prisma.quest.createMany({
      data: QUESTS.map(({ city, startDate, endDate, tags, ...q }) => ({
        ...q,
        tags: [...tags],
        regionId: cityIds.get(city)!,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      })),
      skipDuplicates: true,
    });
    // 소요 시간이 비어 있는 시드 퀘스트만 채운다 (데모용 추정값, 쉬움 = 미니)
    for (const { slug, difficulty, title } of QUESTS) {
      await this.prisma.quest.updateMany({
        where: { slug, reward: null },
        data: { reward: `${title} Badge` },
      });
      await this.prisma.quest.updateMany({
        where: { slug, durationMin: null },
        data: {
          durationMin: [60, 120, 240][difficulty - 1],
          isMini: difficulty === 1,
        },
      });
    }
    if (count) this.logger.log(`시드 퀘스트 ${count}개 추가`);
  }
}
