-- 2026-05-20 v10 · 真实样本库 · few-shot 注入 LLM prompt 的数据源

CREATE TABLE IF NOT EXISTS "HumanSample" (
  "id"             TEXT PRIMARY KEY,
  "accountId"      TEXT,
  "source"         TEXT NOT NULL,                              -- 'seed' | 'self_top' | 'manual'
  "vertical"       TEXT NOT NULL,                              -- knowledge_ai / beauty / ...
  "skeleton"       TEXT,                                       -- hpss-i / list / ...
  "openingStyle"   TEXT,                                       -- 反差吐槽 / 痛点疑问 / ...
  "title"          TEXT NOT NULL,
  "body"           TEXT NOT NULL,
  "ces"            DOUBLE PRECISION,
  "saves"          INTEGER,
  "notes"          TEXT,
  "manualVerified" BOOLEAN NOT NULL DEFAULT false,
  "enabled"        BOOLEAN NOT NULL DEFAULT true,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "HumanSample_vertical_manualVerified_enabled_idx"
  ON "HumanSample"("vertical", "manualVerified", "enabled");

CREATE INDEX IF NOT EXISTS "HumanSample_accountId_idx"
  ON "HumanSample"("accountId");
