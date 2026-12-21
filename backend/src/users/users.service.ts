import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { PrismaService } from '../prisma/prisma.service.js';

export type ProfileInput = {
  type?: 'TOURIST' | 'LOCAL';
  stayType?: 'SHORT' | 'LONG' | null;
  name?: string;
  age?: number;
  photoUrl?: string | null;
  bio?: string | null;
  regionId?: number | null;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // 로그인할 때마다 호출: 처음이면 만들고, 있으면 그대로 가져온다
  findOrCreate(token: DecodedIdToken) {
    return this.prisma.user.upsert({
      where: { firebaseUid: token.uid },
      update: {},
      create: {
        firebaseUid: token.uid,
        email: token.email ?? null,
        name: token.name ?? null,
        photoUrl: token.picture ?? null,
      },
    });
  }

  // 다른 사용자에게 보여줄 정보만
  async publicProfile(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        age: true,
        bio: true,
        photoUrl: true,
        type: true,
      },
    });
    if (!user) throw new NotFoundException('사용자를 찾을 수 없어요');
    return user;
  }

  async updateProfile(uid: string, body: ProfileInput) {
    const data = this.validate(body);
    return this.prisma.user.update({ where: { firebaseUid: uid }, data });
  }

  // 회원탈퇴: 이 유저가 남긴 데이터를 순서대로 지우고, Firebase 계정도 삭제한다
  async deleteAccount(uid: string) {
    const user = await this.prisma.user.findUnique({
      where: { firebaseUid: uid },
    });
    if (user) {
      const id = user.id;
      const mine = { OR: [{ requesterId: id }, { receiverId: id }] };
      await this.prisma.$transaction([
        this.prisma.message.deleteMany({ where: { senderId: id } }),
        this.prisma.chatRead.deleteMany({ where: { userId: id } }),
        this.prisma.quest.updateMany({
          where: { likes: { some: { userId: id } } },
          data: { likeCount: { decrement: 1 } },
        }),
        this.prisma.questLike.deleteMany({ where: { userId: id } }),
        this.prisma.matchRequest.deleteMany({ where: mine }),
        this.prisma.verification.deleteMany({
          where: { userQuest: { userId: id } },
        }),
        this.prisma.userQuest.deleteMany({ where: { userId: id } }),
        this.prisma.quest.updateMany({
          where: { authorId: id },
          data: { authorId: null },
        }),
        this.prisma.user.delete({ where: { id } }),
      ]);
    }
    await getAuth().deleteUser(uid);
  }

  private validate(body: ProfileInput): ProfileInput {
    const data: ProfileInput = {};

    if (body.type !== undefined) {
      if (body.type !== 'TOURIST' && body.type !== 'LOCAL') {
        throw new BadRequestException('type은 TOURIST 또는 LOCAL');
      }
      data.type = body.type;
      // 체류 구분은 관광객만
      data.stayType = body.type === 'TOURIST' ? (body.stayType ?? null) : null;
    }
    if (body.stayType !== undefined && body.type === undefined) {
      data.stayType = body.stayType;
    }
    if (
      data.stayType &&
      data.stayType !== 'SHORT' &&
      data.stayType !== 'LONG'
    ) {
      throw new BadRequestException('stayType은 SHORT 또는 LONG');
    }
    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || !body.name.trim()) {
        throw new BadRequestException('이름을 입력해주세요');
      }
      data.name = body.name.trim();
    }
    if (body.age !== undefined) {
      if (!Number.isInteger(body.age) || body.age < 1 || body.age > 120) {
        throw new BadRequestException('나이가 올바르지 않아요');
      }
      data.age = body.age;
    }
    if (body.photoUrl !== undefined) data.photoUrl = body.photoUrl;
    if (body.bio !== undefined) data.bio = body.bio;
    if (body.regionId !== undefined) data.regionId = body.regionId;
    return data;
  }
}
