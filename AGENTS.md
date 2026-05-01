<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# v3 项目约定（强制）

**项目位置**：`/Users/weiqi/xiaohongshu/system-v3/`
**dev server 固定端口：`3002`**（v2 在 3001，v0.1 在 3000）

启动：
```bash
cd /Users/weiqi/xiaohongshu/system-v3
npm run dev   # 已默认 -p 3002
```

杀残留：
```bash
lsof -iTCP:3002 -sTCP:LISTEN 2>/dev/null | awk 'NR>1 {print $2}' | xargs -I {} kill -9 {} 2>/dev/null
```

## DB / Auth 共享

- **共享 v2 的 PostgreSQL `xhs_v2`**（同一个 DATABASE_URL）
- v3 schema 只 ADD 新表（不改 v2 已有 model）
- 共享 v2 的 `xhs_session` cookie，登录态互通

## v2 ↔ v3 关系

| | v2 | v3 |
|---|---|---|
| 端口 | 3001 | 3002 |
| 角色 | 工具模式（精修 / 表单驱动） | Agent 模式（对话 / 自规划） |
| LLM | OpenAI Responses 直调 | Vercel AI SDK + 同 GigaCoder API |

v3 顶栏「⚒️ 工具模式」按钮深链 v2，反之 v2 没有 v3 入口。

## API 约束（GigaCoder 真实状态，已验证 2026-05-02）

- **唯一可用模型**：`gpt-5.4`（gpt-5/gpt-4.1/o3/o1 都报 MODEL_NOT_SUPPORTED）
- **支持 endpoints**：`/responses`、`/v1/chat/completions`
- **Tools 字段**：✅ 支持（chat/completions 协议），但单次 LLM call ~120s
- **Embeddings**：❌ 不提供
  → Phase A 不依赖；Phase B 时按需补 OpenAI 直 key

## Agent 设计纪律（来自 SYSTEM_DESIGN.md）

- **maxSteps=5**（不要超）：单次 agent run 总 token < 30k，总时长 < 5min（含 LLM 等待）
- **3 个停顿点必须等用户**：选题确认 / 内容确认 / 发布确认
- **HIGH_RISK_TOOLS**：`markPublished` 等高危动作必须最近 5 步内有 user confirm
- **每步落库**：AgentRun + AgentStep 全 input/output 持久化
