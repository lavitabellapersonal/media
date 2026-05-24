-- CreateTable
CREATE TABLE "XhsTrendSnapshot" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'user_paste',
    "titles" TEXT[],
    "rawText" TEXT,
    "query" TEXT,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "XhsTrendSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "XhsTrendSnapshot_accountId_capturedAt_idx" ON "XhsTrendSnapshot"("accountId", "capturedAt");

-- AddForeignKey
ALTER TABLE "XhsTrendSnapshot" ADD CONSTRAINT "XhsTrendSnapshot_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;
