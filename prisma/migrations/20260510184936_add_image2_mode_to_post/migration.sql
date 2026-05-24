-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "imageMode" TEXT DEFAULT 'cards',
ADD COLUMN     "imagePrompts" JSONB,
ADD COLUMN     "imageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[];

