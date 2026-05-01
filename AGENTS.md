<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# v3 项目约定（强制 / 用户口径，2026-05-02 update）

**项目位置**：`/Users/weiqi/xiaohongshu/system-v3/`
**dev server 固定端口：`3003`**（v2 在 3001，v0.1 在 3000）
**默认 LLM 模型：`gpt-5.5`**（gpt-5.4 单次需 122s 已弃用；gpt-5.5 单次 ~3s）

启动：
```bash
cd /Users/weiqi/xiaohongshu/system-v3
npm run dev   # 已默认 -p 3003
```

杀残留：
```bash
lsof -iTCP:3003 -sTCP:LISTEN 2>/dev/null | awk 'NR>1 {print $2}' | xargs -I {} kill -9 {} 2>/dev/null
```

## DB / Auth 共享

- **共享 v2 的 PostgreSQL `xhs_v2`**（同一个 DATABASE_URL）
- v3 schema 只 ADD 新表（不改 v2 已有 model）
- 共享 v2 的 `xhs_session` cookie，登录态互通

## v2 ↔ v3 关系

| | v2 | v3 |
|---|---|---|
| 端口 | 3001 | **3003** |
| 角色 | 工具模式（精修 / 表单驱动） | Agent 模式（对话 / 自规划） |
| LLM | gpt-5.4 OpenAI Responses 直调 | gpt-5.5 Vercel AI SDK + 同 GigaCoder API |

v3 顶栏「⚒️ 工具模式」按钮深链 v2，反之 v2 没有 v3 入口。

## API 约束（GigaCoder 真实状态，2026-05-02 user 提供 + 验证）

- **默认模型**：`gpt-5.5`（用户口径：肯定能用且响应快）
  - 已验证：单次 chat 3s / 单次 chat+tools 3s
- **/models 列出但不工作**：gpt-5 / gpt-4.1 / gpt-4.1-mini / o3 / o1
- **gpt-5.4 已弃用**：单次需 ~122s，agent loop 不可用
- **支持 endpoints**：`/v1/chat/completions`（也支持 `/responses` 但 v3 走 chat/completions 协议）
- **Tools 字段**：✅ 支持
- **Embeddings**：❌ 不提供 → Phase A 不依赖；Phase B 按需补 OpenAI 直 key

## Agent 设计纪律（来自 SYSTEM_DESIGN.md）

- **maxSteps=8**（gpt-5.5 快了，可以放宽）：单次 agent run 总 token < 30k
- **3 个停顿点必须等用户**：选题确认 / 内容确认 / 发布确认
- **HIGH_RISK_TOOLS**：`markPublished` 等高危动作必须最近 5 步内有 user confirm
- **每步落库**：AgentRun + AgentStep 全 input/output 持久化
