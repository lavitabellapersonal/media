-- AlterTable
ALTER TABLE "Account" ADD COLUMN     "minimaxVoiceClonedAt" TIMESTAMP(3),
ADD COLUMN     "minimaxVoiceId" TEXT,
ADD COLUMN     "minimaxVoiceLabel" TEXT;
