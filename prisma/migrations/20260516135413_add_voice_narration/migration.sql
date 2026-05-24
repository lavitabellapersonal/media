-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "voiceNarrationGeneratedAt" TIMESTAMP(3),
ADD COLUMN     "voiceNarrationLen" INTEGER,
ADD COLUMN     "voiceNarrationUrl" TEXT;
