-- 채팅방 기준을 신청(matchId)에서 퀘스트(questId)로 변경. Message를 쓰는 API가 없었으므로 비어 있는 테이블
ALTER TABLE "Message" DROP CONSTRAINT "Message_matchId_fkey";
ALTER TABLE "Message" DROP COLUMN "matchId",
DROP COLUMN "readAt",
ADD COLUMN "questId" INTEGER NOT NULL,
ALTER COLUMN "content" SET DATA TYPE VARCHAR(1000);

ALTER TABLE "MatchRequest" DROP CONSTRAINT "MatchRequest_receiverId_fkey";
ALTER TABLE "MatchRequest" ALTER COLUMN "receiverId" DROP NOT NULL;

ALTER TABLE "Quest" ADD COLUMN "officialUrl" TEXT,
ADD COLUMN "photoUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "proofGuide" TEXT,
ADD COLUMN "radiusM" INTEGER NOT NULL DEFAULT 500,
ADD COLUMN "slug" TEXT,
ADD COLUMN "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];

CREATE TABLE "ChatRead" (
    "userId" INTEGER NOT NULL,
    "questId" INTEGER NOT NULL,
    "lastReadId" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ChatRead_pkey" PRIMARY KEY ("userId","questId")
);

CREATE TABLE "QuestLike" (
    "userId" INTEGER NOT NULL,
    "questId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuestLike_pkey" PRIMARY KEY ("userId","questId")
);

CREATE INDEX "Message_questId_id_idx" ON "Message"("questId", "id");
CREATE UNIQUE INDEX "Quest_slug_key" ON "Quest"("slug");

ALTER TABLE "MatchRequest" ADD CONSTRAINT "MatchRequest_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_questId_fkey" FOREIGN KEY ("questId") REFERENCES "Quest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ChatRead" ADD CONSTRAINT "ChatRead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ChatRead" ADD CONSTRAINT "ChatRead_questId_fkey" FOREIGN KEY ("questId") REFERENCES "Quest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QuestLike" ADD CONSTRAINT "QuestLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QuestLike" ADD CONSTRAINT "QuestLike_questId_fkey" FOREIGN KEY ("questId") REFERENCES "Quest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
