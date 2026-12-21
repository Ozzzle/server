/*
  Warnings:

  - You are about to drop the column `pickId` on the `MatchRequest` table. All the data in the column will be lost.
  - You are about to drop the column `failReason` on the `Verification` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `Verification` table. All the data in the column will be lost.
  - You are about to drop the `LocalPick` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PickPhoto` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `SavedPick` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `SavedQuest` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[userQuestId]` on the table `Verification` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "AuthorType" AS ENUM ('SEASON', 'LOCAL', 'TOURIST');

-- DropForeignKey
ALTER TABLE "LocalPick" DROP CONSTRAINT "LocalPick_authorId_fkey";

-- DropForeignKey
ALTER TABLE "LocalPick" DROP CONSTRAINT "LocalPick_regionId_fkey";

-- DropForeignKey
ALTER TABLE "MatchRequest" DROP CONSTRAINT "MatchRequest_pickId_fkey";

-- DropForeignKey
ALTER TABLE "PickPhoto" DROP CONSTRAINT "PickPhoto_pickId_fkey";

-- DropForeignKey
ALTER TABLE "SavedPick" DROP CONSTRAINT "SavedPick_pickId_fkey";

-- DropForeignKey
ALTER TABLE "SavedPick" DROP CONSTRAINT "SavedPick_userId_fkey";

-- DropForeignKey
ALTER TABLE "SavedQuest" DROP CONSTRAINT "SavedQuest_questId_fkey";

-- DropForeignKey
ALTER TABLE "SavedQuest" DROP CONSTRAINT "SavedQuest_userId_fkey";

-- AlterTable
ALTER TABLE "MatchRequest" DROP COLUMN "pickId",
ADD COLUMN     "questId" INTEGER;

-- AlterTable
ALTER TABLE "Quest" ADD COLUMN     "authorId" INTEGER,
ADD COLUMN     "authorType" "AuthorType" NOT NULL DEFAULT 'SEASON',
ADD COLUMN     "capacity" INTEGER,
ADD COLUMN     "category" TEXT,
ADD COLUMN     "coverPhotoUrl" TEXT,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "difficulty" INTEGER,
ADD COLUMN     "likeCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Verification" DROP COLUMN "failReason",
DROP COLUMN "status",
ADD COLUMN     "cropScale" DOUBLE PRECISION NOT NULL DEFAULT 1,
ADD COLUMN     "cropX" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "cropY" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "note" VARCHAR(100),
ADD COLUMN     "takenAt" TIMESTAMP(3);

-- DropTable
DROP TABLE "LocalPick";

-- DropTable
DROP TABLE "PickPhoto";

-- DropTable
DROP TABLE "SavedPick";

-- DropTable
DROP TABLE "SavedQuest";

-- DropEnum
DROP TYPE "VerifyStatus";

-- CreateIndex
CREATE INDEX "Quest_likeCount_endDate_idx" ON "Quest"("likeCount" DESC, "endDate");

-- CreateIndex
CREATE INDEX "Quest_regionId_idx" ON "Quest"("regionId");

-- CreateIndex
CREATE UNIQUE INDEX "Verification_userQuestId_key" ON "Verification"("userQuestId");

-- AddForeignKey
ALTER TABLE "Quest" ADD CONSTRAINT "Quest_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchRequest" ADD CONSTRAINT "MatchRequest_questId_fkey" FOREIGN KEY ("questId") REFERENCES "Quest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
