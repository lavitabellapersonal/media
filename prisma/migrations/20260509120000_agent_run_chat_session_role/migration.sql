-- AlterTable
ALTER TABLE "AgentRun" ADD COLUMN     "currentStep" "ChatStep" NOT NULL DEFAULT 'brief',
ADD COLUMN     "meta" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "title" TEXT NOT NULL DEFAULT '新对话';

-- CreateIndex
CREATE UNIQUE INDEX "AgentRun_postId_key" ON "AgentRun"("postId");

-- AddForeignKey
ALTER TABLE "AgentRun" ADD CONSTRAINT "AgentRun_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE SET NULL ON UPDATE CASCADE;

