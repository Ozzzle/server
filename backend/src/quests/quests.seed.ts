import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

// 데모용 시즌 퀘스트. 퀘스트 테이블이 비어 있을 때만 서버 시작 시 한 번 넣는다
const REGIONS: Record<string, string[]> = {
  'New South Wales': ['Sydney'],
  Victoria: ['Melbourne'],
  Queensland: ['Brisbane', 'Gold Coast', 'Cairns'],
  'Western Australia': ['Perth'],
  Tasmania: ['Hobart'],
};

type SeedQuest = {
  city: string;
  title: string;
  description: string;
  place: string;
  lat: number;
  lng: number;
  endDate: string;
  likeCount: number;
  category: string;
  difficulty: number;
  durationMin: number;
  reward: string;
};

const QUESTS: SeedQuest[] = [
  {
    city: 'Sydney',
    title: '본다이 비치 일출 보기',
    description:
      '여름 새벽, 본다이 비치에서 해가 뜨는 걸 보고 인증샷을 남겨요.',
    place: 'Bondi Beach',
    lat: -33.8908,
    lng: 151.2743,
    endDate: '2027-02-28',
    likeCount: 42,
    category: '자연',
    difficulty: 2,
    durationMin: 90,
    reward: 'Sunrise Badge',
  },
  {
    city: 'Sydney',
    title: '오페라하우스 하버 산책',
    description:
      '시드니 하버를 따라 걸으며 오페라하우스와 하버브리지를 한 프레임에 담아요.',
    place: 'Sydney Opera House',
    lat: -33.8568,
    lng: 151.2153,
    endDate: '2027-02-28',
    likeCount: 38,
    category: '산책',
    difficulty: 1,
    durationMin: 60,
    reward: 'Harbour Badge',
  },
  {
    city: 'Melbourne',
    title: '호지어 레인 스트리트 아트',
    description: '멜버른 골목의 그래피티 벽화 앞에서 나만의 사진을 찍어요.',
    place: 'Hosier Lane',
    lat: -37.8168,
    lng: 144.9693,
    endDate: '2027-03-15',
    likeCount: 35,
    category: '문화',
    difficulty: 1,
    durationMin: 45,
    reward: 'Street Art Badge',
  },
  {
    city: 'Melbourne',
    title: '퀸 빅토리아 마켓에서 여름 과일',
    description: '현지 시장에서 제철 과일 하나를 골라 맛보고 기록해요.',
    place: 'Queen Victoria Market',
    lat: -37.8076,
    lng: 144.9568,
    endDate: '2027-02-14',
    likeCount: 27,
    category: '음식',
    difficulty: 1,
    durationMin: 60,
    reward: 'Market Badge',
  },
  {
    city: 'Gold Coast',
    title: '버리 헤즈 해변 산책',
    description: '골드코스트 해안선을 따라 걷고 바다가 보이는 곳에서 인증해요.',
    place: 'Burleigh Heads',
    lat: -28.0997,
    lng: 153.4503,
    endDate: '2027-03-31',
    likeCount: 21,
    category: '자연',
    difficulty: 2,
    durationMin: 120,
    reward: 'Coast Badge',
  },
  {
    city: 'Brisbane',
    title: '사우스뱅크 인공 해변 즐기기',
    description: '브리즈번 사우스뱅크 파크랜드에서 도심 속 해변을 즐겨요.',
    place: 'South Bank Parklands',
    lat: -27.4748,
    lng: 153.02,
    endDate: '2027-03-01',
    likeCount: 15,
    category: '휴식',
    difficulty: 1,
    durationMin: 90,
    reward: 'River Badge',
  },
  {
    city: 'Perth',
    title: '코테슬로 비치 일몰',
    description: '퍼스에서 인도양으로 지는 해를 보며 하루를 마무리해요.',
    place: 'Cottesloe Beach',
    lat: -31.9937,
    lng: 115.751,
    endDate: '2027-02-21',
    likeCount: 12,
    category: '자연',
    difficulty: 1,
    durationMin: 60,
    reward: 'Sunset Badge',
  },
  {
    city: 'Hobart',
    title: '살라망카 마켓 둘러보기',
    description:
      '호바트 토요 시장에서 현지 수공예품이나 간식을 구경하고 기록해요.',
    place: 'Salamanca Market',
    lat: -42.887,
    lng: 147.33,
    endDate: '2027-01-30',
    likeCount: 8,
    category: '문화',
    difficulty: 1,
    durationMin: 60,
    reward: 'Market Badge',
  },
];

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
    if ((await this.prisma.quest.count()) > 0) return;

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

    await this.prisma.quest.createMany({
      data: QUESTS.map(({ city, endDate, ...q }) => ({
        ...q,
        regionId: cityIds.get(city)!,
        authorType: 'SEASON' as const,
        startDate: new Date('2026-12-01'),
        endDate: new Date(endDate),
      })),
    });
    this.logger.log(`시즌 퀘스트 ${QUESTS.length}개 시드 완료`);
  }
}
