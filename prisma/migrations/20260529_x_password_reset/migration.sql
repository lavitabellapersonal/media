-- 2026-05-29 hotfix X · 密码找回(管理员一次性重置链接)
-- 纯新建表 · 不动 User/Account/现有数据 · 回滚:DROP TABLE "PasswordResetToken"
-- tokenHash 可空(status='requested' 时为 null)· Postgres 唯一索引允许多个 NULL

CREATE TABLE IF NOT EXISTS "PasswordResetToken" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "tokenHash" TEXT,
  "status" TEXT NOT NULL DEFAULT 'requested',
  "expiresAt" TIMESTAMP(3),
  "usedAt" TIMESTAMP(3),
  "issuedByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");
CREATE INDEX IF NOT EXISTS "PasswordResetToken_userId_idx" ON "PasswordResetToken"("userId");
CREATE INDEX IF NOT EXISTS "PasswordResetToken_status_idx" ON "PasswordResetToken"("status");
