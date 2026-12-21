import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { addDays, today, withRegion, withStateCode } from '../common/region.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  JoinRequestDto,
  MyQuestsDto,
  VerifyDto,
} from './activities.dto.js';

const person = { select: { id: true, name: true, photoUrl: true } } as const;

// 두 좌표 사이 거리(m), 하버사인 공식
export function distance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) *
      Math.cos(lat2 * rad) *
      Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(a)));
}

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

  private async quest(id: number) {
    const quest = await this.prisma.quest.findUnique({ where: { id } });
    if (!quest) throw new NotFoundException('퀘스트를 찾을 수 없어요');
    return quest;
  }

  // 48시간 동안 답이 없는 신청은 자동 거절
  private expireRequests() {
    return this.prisma.matchRequest.updateMany({
      where: {
        status: 'PENDING',
        createdAt: { lt: new Date(Date.now() - 48 * 3_600_000) },
      },
      data: { status: 'REJECTED' },
    });
  }

  // ───── 좋아요 ─────
  async like(userId: number, questId: number, liked: boolean) {
    await this.quest(questId);
    return this.prisma.$transaction(async (tx) => {
      const key = { userId, questId };
      const { count } = liked
        ? await tx.questLike.createMany({ data: key, skipDuplicates: true })
        : await tx.questLike.deleteMany({ where: key });
      const quest = await tx.quest.update({
        where: { id: questId },
        data: { likeCount: { increment: liked ? count : -count } },
      });
      return { liked, likeCount: quest.likeCount };
    });
  }

  // ───── 시즌 퀘스트 시작·취소 ─────
  async join(userId: number, questId: number) {
    const quest = await this.quest(questId);
    if (quest.authorType !== 'SEASON') {
      throw new BadRequestException('동행 퀘스트는 참여 신청을 해주세요');
    }
    if (quest.endDate < today()) {
      throw new BadRequestException('끝난 퀘스트예요');
    }
    return this.prisma.userQuest.upsert({
      where: { userId_questId: { userId, questId } },
      update: {},
      create: { userId, questId },
    });
  }

  async leave(userId: number, questId: number) {
    const mine = await this.prisma.userQuest.findUnique({
      where: { userId_questId: { userId, questId } },
    });
    if (mine?.status === 'COMPLETED') {
      throw new BadRequestException('인증한 퀘스트는 취소할 수 없어요');
    }
    await this.prisma.userQuest.deleteMany({
      where: { userId, questId, status: 'JOINED' },
    });
    return { ok: true };
  }

  // ───── 동행 신청 ─────
  async request(userId: number, questId: number, dto?: JoinRequestDto) {
    await this.expireRequests();
    const quest = await this.quest(questId);
    if (quest.authorType === 'SEASON') {
      throw new BadRequestException('시즌 퀘스트는 신청 없이 시작해요');
    }
    if (quest.authorId === userId) {
      throw new BadRequestException('내가 만든 퀘스트예요');
    }
    if (quest.endDate < today()) {
      throw new BadRequestException('끝난 퀘스트예요');
    }
    // 작성자가 없는 것 중 시드 퀘스트만 데모용으로 바로 수락한다
    const auto = !quest.authorId && !!quest.slug;
    if (!quest.authorId && !auto) {
      throw new BadRequestException('작성자가 없는 퀘스트예요');
    }
    const wishDate = dto?.wishDate ? new Date(dto.wishDate.slice(0, 10)) : null;
    if (wishDate && (wishDate < quest.startDate || wishDate > quest.endDate)) {
      throw new BadRequestException('희망 일정은 퀘스트 기간 안이어야 해요');
    }
    const existing = await this.prisma.matchRequest.findFirst({
      where: {
        requesterId: userId,
        questId,
        status: { in: ['PENDING', 'ACCEPTED'] },
      },
    });
    if (existing) throw new ConflictException('이미 신청했어요');
    await this.checkCapacity(questId, quest.capacity);

    const match = await this.prisma.matchRequest.create({
      data: {
        requesterId: userId,
        receiverId: quest.authorId,
        questId,
        wishDate,
        message: dto?.message ?? null,
        status: auto ? 'ACCEPTED' : 'PENDING',
      },
    });
    if (auto) await this.addMember(userId, questId);
    return match;
  }

  private addMember(userId: number, questId: number) {
    return this.prisma.userQuest.upsert({
      where: { userId_questId: { userId, questId } },
      update: {},
      create: { userId, questId },
    });
  }

  private async checkCapacity(questId: number, capacity: number | null) {
    const members = await this.prisma.matchRequest.count({
      where: { questId, status: 'ACCEPTED' },
    });
    if (capacity !== null && members >= capacity) {
      throw new ConflictException('모집이 끝났어요');
    }
  }

  async cancelRequest(userId: number, questId: number) {
    const mine = await this.prisma.userQuest.findUnique({
      where: { userId_questId: { userId, questId } },
    });
    if (mine?.status === 'COMPLETED') {
      throw new BadRequestException('인증한 퀘스트는 취소할 수 없어요');
    }
    await this.prisma.$transaction([
      this.prisma.matchRequest.updateMany({
        where: {
          requesterId: userId,
          questId,
          status: { in: ['PENDING', 'ACCEPTED'] },
        },
        data: { status: 'CANCELED' },
      }),
      this.prisma.userQuest.deleteMany({ where: { userId, questId } }),
    ]);
    return { ok: true };
  }

  async receivedRequests(userId: number) {
    await this.expireRequests();
    return this.prisma.matchRequest.findMany({
      where: { receiverId: userId, status: 'PENDING' },
      include: {
        requester: {
          select: { ...person.select, age: true, bio: true, type: true },
        },
        quest: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async answer(userId: number, id: number, status: 'ACCEPTED' | 'REJECTED') {
    await this.expireRequests();
    const match = await this.prisma.matchRequest.findUnique({
      where: { id },
      include: { quest: true },
    });
    if (!match || match.receiverId !== userId) {
      throw new NotFoundException('신청을 찾을 수 없어요');
    }
    if (match.status !== 'PENDING') {
      throw new ConflictException('이미 처리된 신청이에요');
    }
    if (status === 'ACCEPTED' && match.questId) {
      await this.checkCapacity(match.questId, match.quest?.capacity ?? null);
      await this.addMember(match.requesterId, match.questId);
    }
    return this.prisma.matchRequest.update({
      where: { id },
      data: { status },
    });
  }

  // ───── 인증 (수정·삭제 없음) ─────
  async verify(userId: number, questId: number, dto: VerifyDto) {
    const quest = await this.quest(questId);
    const mine = await this.prisma.userQuest.findUnique({
      where: { userId_questId: { userId, questId } },
    });
    const host = quest.authorId === userId;
    if (!mine && !host) {
      throw new BadRequestException('먼저 퀘스트를 시작하거나 참여해주세요');
    }
    if (mine?.status === 'COMPLETED') {
      throw new ConflictException('이미 인증했어요');
    }
    // 동행 퀘스트는 끝나고 6일까지 인증할 수 있다
    const last =
      quest.authorType === 'SEASON' ? quest.endDate : addDays(quest.endDate, 6);
    if (today() < quest.startDate || today() > last) {
      throw new BadRequestException('인증 가능한 기간이 아니에요');
    }
    if (dto.takenAt) {
      const taken = new Date(dto.takenAt.slice(0, 10));
      if (taken < quest.startDate || taken > quest.endDate) {
        throw new BadRequestException('퀘스트 기간에 찍은 사진이 아니에요');
      }
    }
    const metres = distance(dto.lat, dto.lng, quest.lat, quest.lng);
    if (metres > quest.radiusM) {
      throw new BadRequestException(
        `장소에서 ${Math.round(metres)}m 떨어져 있어요 (${quest.radiusM}m 이내)`,
      );
    }
    const { takenAt, ...data } = dto;
    const done = { status: 'COMPLETED' as const, completedAt: new Date() };
    const verification = {
      create: { ...data, takenAt: takenAt ? new Date(takenAt) : null },
    };
    const result = await this.prisma.userQuest.upsert({
      where: { userId_questId: { userId, questId } },
      update: { ...done, verification },
      create: { userId, questId, ...done, verification },
      include: { verification: true },
    });

    // QST-04: 이번 달 그 주(state)의 첫 인증이면 퍼즐 조각을 얻는다. ACT는 조각 없음
    const all = await this.completed(userId);
    const record = all.find((r) => r.questId === questId);
    const code = record?.quest.stateCode ?? null;
    const month = (d: Date | null) => d?.toISOString().slice(0, 7);
    const earlier = all.some(
      (r) =>
        r.questId !== questId &&
        r.quest.stateCode === code &&
        month(r.completedAt) === month(result.completedAt),
    );
    const pieceEarned = !!code && code !== 'ACT' && !earlier;
    return {
      ...result,
      stateCode: code,
      pieceEarned,
      alreadyHadPiece: !!code && code !== 'ACT' && earlier,
      reward: quest.reward,
    };
  }

  // ───── 내 기록 ─────
  private async completed(userId: number) {
    const rows = await this.prisma.userQuest.findMany({
      where: { userId, status: 'COMPLETED' },
      include: { verification: true, quest: { include: withRegion } },
      orderBy: { completedAt: 'asc' },
    });
    return rows.map((r) => ({ ...r, quest: withStateCode(r.quest) }));
  }

  async record(userId: number, questId: number) {
    const rows = await this.completed(userId);
    const found = rows.find((r) => r.questId === questId);
    if (!found) throw new NotFoundException('인증 기록이 없어요');
    return found;
  }

  // 홈 지도: 그 달에 주(state)별로 처음 인증한 것이 퍼즐 조각. ACT는 조각 없음
  async home(userId: number, year?: number, month?: number) {
    const format = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Australia/Sydney',
      year: 'numeric',
      month: '2-digit',
    });
    const key =
      year && month
        ? `${year}-${String(month).padStart(2, '0')}`
        : format.format(new Date());
    const all = await this.completed(userId);
    const pieces = new Map<string, (typeof all)[number]>();
    for (const row of all) {
      const code = row.quest.stateCode;
      if (!code || code === 'ACT' || pieces.has(code)) continue;
      if (format.format(row.completedAt!) === key) pieces.set(code, row);
    }
    return {
      month: key,
      pieceCount: pieces.size,
      totalPieces: 7,
      pieces: [...pieces].map(([stateCode, r]) => ({
        stateCode,
        questId: r.questId,
        verification: r.verification,
      })),
      activities: all.reverse(),
    };
  }

  // 인증으로 얻은 배지 (퀘스트의 reward)
  async badges(userId: number) {
    const rows = await this.completed(userId);
    return rows
      .filter((r) => r.quest.reward)
      .map((r) => ({
        badge: r.quest.reward,
        questId: r.questId,
        title: r.quest.title,
        earnedAt: r.completedAt,
      }));
  }

  async myQuests(userId: number, tab: MyQuestsDto['tab']) {
    await this.expireRequests();
    const where = {
      season: {
        authorType: 'SEASON' as const,
        participants: { some: { userId } },
      },
      applied: { matches: { some: { requesterId: userId } } },
      hosted: { authorId: userId },
      liked: { likes: { some: { userId } } },
    }[tab];
    const quests = await this.prisma.quest.findMany({
      where,
      include: {
        ...withRegion,
        participants: { where: { userId }, select: { status: true } },
        matches: {
          where: { requesterId: userId },
          select: { status: true },
          orderBy: { id: 'desc' },
          take: 1,
        },
      },
      orderBy: { endDate: 'asc' },
    });
    return quests.map(({ participants, matches, ...q }) => ({
      ...withStateCode(q),
      myStatus: participants[0]?.status ?? null,
      requestStatus: matches[0]?.status ?? null,
    }));
  }

  // ───── 채팅 ─────
  // 채팅방 멤버 = 작성자 + 수락된 신청자
  private async room(userId: number, questId: number) {
    const quest = await this.prisma.quest.findUnique({
      where: { id: questId },
      include: {
        author: person,
        matches: {
          where: { status: 'ACCEPTED' },
          include: { requester: person },
        },
      },
    });
    const members = [
      ...(quest?.author ? [quest.author] : []),
      ...(quest?.matches.map((m) => m.requester) ?? []),
    ];
    if (!quest || !members.some((m) => m.id === userId)) {
      throw new ForbiddenException('이 채팅방에 참여하고 있지 않아요');
    }
    return { quest, members };
  }

  async rooms(userId: number) {
    const quests = await this.prisma.quest.findMany({
      where: {
        OR: [
          { authorId: userId, matches: { some: { status: 'ACCEPTED' } } },
          { matches: { some: { requesterId: userId, status: 'ACCEPTED' } } },
        ],
      },
      include: {
        messages: {
          orderBy: { id: 'desc' },
          take: 1,
          include: { sender: person },
        },
        chatReads: { where: { userId } },
      },
    });
    const rooms = await Promise.all(
      quests.map(async ({ messages, chatReads, ...quest }) => ({
        questId: quest.id,
        title: quest.title,
        coverPhotoUrl: quest.coverPhotoUrl,
        lastMessage: messages[0] ?? null,
        unread: await this.prisma.message.count({
          where: {
            questId: quest.id,
            senderId: { not: userId },
            id: { gt: chatReads[0]?.lastReadId ?? 0 },
          },
        }),
      })),
    );
    return rooms.sort(
      (a, b) => (b.lastMessage?.id ?? 0) - (a.lastMessage?.id ?? 0),
    );
  }

  // 메시지를 가져오면 읽음 처리한다
  async messages(userId: number, questId: number) {
    const { quest, members } = await this.room(userId, questId);
    const latest = await this.prisma.message.findMany({
      where: { questId },
      include: { sender: person },
      orderBy: { id: 'desc' },
      take: 200,
    });
    const lastReadId = latest[0]?.id ?? 0;
    await this.prisma.chatRead.upsert({
      where: { userId_questId: { userId, questId } },
      update: { lastReadId },
      create: { userId, questId, lastReadId },
    });
    return { title: quest.title, members, messages: latest.reverse() };
  }

  async send(userId: number, questId: number, content: string) {
    await this.room(userId, questId);
    if (!content.trim()) throw new BadRequestException('내용을 입력해주세요');
    return this.prisma.message.create({
      data: { questId, senderId: userId, content: content.trim() },
      include: { sender: person },
    });
  }
}
