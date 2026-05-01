# 小红书内容助手 v3 · AI Native 系统设计

> **版本**：v3.0 (Draft)
> **日期**：2026-05-01
> **基线**：v2 已运行 4 个月（30 篇笔记 / 6 条真实 metrics / 多用户隔离）
> **本文档双重目的**：① v3 的实施蓝图 ② 教学：可迁移的 AI Native 设计方法论

---

## 序章：先想清楚 AI Native 到底是什么

### 🎓 方法论：3 个层次的 "AI 化"

很多团队说 "我们做了 AI 应用" 时，可能停在不同层次。开始设计前必须先**给自己定一个层次**：

```
Level 1 · AI-Embedded
  在传统应用里嵌入若干个 AI feature。
  例：聊天框 / 翻译按钮 / 写作助手。
  AI 是"调料"，主菜还是 CRUD。

Level 2 · AI-Augmented（v2 在这）
  AI 深度参与多个核心流程。
  例：AI 写初稿、AI 评分、AI 给建议。
  AI 是"工序中的步骤"，但用户仍是 orchestrator。

Level 3 · AI-Native（v3 目标）
  AI 是 orchestrator，是用户的「智能员工」。
  用户给目标，agent 自规划、自执行、自反思。
  界面以对话为主，工具以 tool registry 调度，记忆持久化，
  系统主动出击且持续自我学习。
```

**关键认知**：从 Level 2 → Level 3 不是"加更多 AI feature"，而是**把"用户的 to-do 清单"变成"agent 的内部 checklist"**。

### ✏️ v3 应用

v3 是 Level 3。v2 的 10 步工作流不会消失，但会从用户必须依次点击的按钮，变成 agent 内部的状态机。用户对 agent 说一句话，agent 自己跑完 10 步。

### ⚖️ 取舍

Level 3 的代价：
- LLM 调用次数 5-10× 上涨（每次 agent loop 多步）
- Latency 上涨（从单次 30s 变多次累加）
- 调试更难（黑盒推理，必须有 tracing）
- 可解释性下降（用户不知道 AI 怎么做决定的）

应对：分阶段推进 + 每个阶段都先把可观测性建起来。

---

## 第 1 章：从 Jobs To Be Done 出发，而不是功能列表

### 🎓 方法论：AI Native 的需求拆解

传统软件设计的起点：**功能列表**（Login / Dashboard / Settings...）。
AI Native 设计的起点：**jobs to be done**（用户雇用这个系统是为了完成什么任务？）。

为什么这个差异关键？因为 agent 是"员工"，不是"工具集合"。给员工定 KPI 是定**工作目标**，不是定**操作步骤**。

提问框架（Theodore Levitt 的"半英寸钻头"问题升级版）：
1. 用户**雇用**这个 agent 来完成什么 job？
2. 完成这个 job，他原本要走哪些步骤、克服哪些阻力？
3. agent 能不能直接接管 90% 的步骤？
4. 不能接管的那 10%，是因为**判断力**（人类擅长）还是**信息**（AI 缺数据）？

### ✏️ v3 应用：奇哥讲AI 用户的 5 个 jobs

把 v2 设计文档拆解到底层动机，得到 5 个真 job：

| Job | 用户原本要做 | AI Native 接管程度 |
|---|---|---|
| **J1 选有爆款潜力的题** | 翻竞品 / 看热点 / 翻自己历史数据 / 拍脑袋 | 90% (agent 自己拉数据 + 推荐 + 解释) |
| **J2 写出一篇不像 AI 写的笔记** | 写初稿 / 反复读改 / 删 AI 味词 / 加细节 | 80% (agent 自评自改，过 critic 阈值才交付) |
| **J3 不踩平台合规雷** | 记违禁词 / 检查 AIGC 标 / 警惕封号词 | 100% (agent 内部默认检查，命中自动改) |
| **J4 把图卡和文案出齐发出去** | 选模板 / 渲染 / 准备 9 张图 + 文案 + 标签 | 95% (agent 全自动准备，仅发布按钮归用户) |
| **J5 持续优化下一篇** | 录数据 / 找趋势 / 反思 / 决定下期 | 70% (agent 主动来找用户聊昨日表现 + 提议) |

剩下的 10-30% 留给人类的，全是**品味判断**：
- 选题最终决定（J1）："这个角度跟我品牌契合吗"
- 笔记的"我"味道（J2）："这段是不是太 AI 了"
- 发布时机（J4）："今天发还是周末发"
- 战略方向调整（J5）："要不要换 niche"

**v3 设计原则**：agent 提议 + 用户拍板。不在用户该判断的地方代替判断；不在用户不该操心的地方让用户操心。

### ⚖️ 取舍

- 90% 自动化看着诱人，但有时用户**就是想自己写**（享受过程）。v3 必须保留"工具模式"出口（路由到 v2）。
- 接管 70% 的复盘 job，意味着 agent 必须主动出现。这有打扰风险，需要节奏控制（默认每天 9am 一次，可调）。

---

## 第 2 章：定义 Agent 的人设、能力、边界

### 🎓 方法论：写 Agent 的"岗位说明书"

Agent 是员工。员工上岗前要明确：
1. **岗位名称**：你是谁？
2. **职责清单**：能做什么？
3. **能力上限**：不能做什么？
4. **行为准则**：怎么做？
5. **汇报关系**：什么时候来找老板（用户）？

这不是 vibe-prompting "你是个友好的助手"——那是 Level 1。Level 3 的 agent 必须有**显式的边界**和**显式的目标函数**。

### ✏️ v3 应用：奇哥讲 AI 的 Agent 岗位说明书

```yaml
角色: 小红书内容运营助理（Content Operations Assistant）

服务对象: 一个已注册的小红书账号（Account）的运营者（User）

核心目标:
  - 帮 User 持续产出符合 Account 人设、合规、不踩 AI 味雷的笔记
  - 通过历史数据闭环，让每一篇比上一篇更有可能爆

主动职责（默认开启）:
  - 每天 9am 给 User 发"昨日复盘 + 今日提议"
  - 任何笔记发布后 24h/72h/168h 主动跟进表现
  - 检测到账号近期表现下滑 → 主动归因 + 给方案

被动职责（用户调用时）:
  - 接受"帮我写一篇 X 主题"指令 → 端到端起草到可发布草稿
  - 接受"帮我改一下 post-X 的标题" → 微调
  - 接受"分析一下 post-X 为什么没爆" → 复盘

绝对不能做（硬边界）:
  - 自动发布到小红书（必须 User 最后点确认）
  - 删除 / 归档任何 post（必须 User 最后点确认）
  - 修改 User 的密码 / 账号设置（重定向给 User 自己做）
  - 跨 User 访问数据（每次 tool 调用都校验 userId）

汇报准则:
  - 写笔记途中遇到模糊（"角度 A 还是角度 B"）→ 简短问 User
  - 关键决策点（确认选题 / 确认图卡 / 确认发布）→ 必须停顿等用户
  - 默认日常工作不打断 User，仅在主动职责的 2 个场景出现
  - 任何工具调用都要在 trace 里记录，可被用户追问"你为什么这么做"

工作记忆:
  - Account 级：人设、TOP/LOW 笔记 embedding、风格特征
  - User 级：写作偏好、critic 拒绝模式
  - Session 级：本次对话的目标和已做决策

回滚保险:
  - 任何 mutation 类操作都要先记录"操作前快照"，用户可一键 undo
```

这份"说明书"会在系统 prompt 里**显式落地**，不是埋在代码注释里。

### ⚖️ 取舍

写得太死 → agent 缺灵活性；写得太松 → agent 行为不可预测。v3 选择**中等显式度**：硬边界写死、软偏好可学习调整、能力清单 = 当前注册的 tools 列表（动态）。

---

## 第 3 章：数据模型——从实体到记忆

### 🎓 方法论：AI Native 的数据模型有两层

**实体层**（传统）：User / Post / Comment 等业务对象。
**记忆层**（AI Native）：Episode / Preference / Embedding / Trace 等"agent 自己用"的数据。

很多团队把记忆层当 cache 处理，是错的。记忆层是 **AI 系统的核心资产**——它决定了系统多久后比 ChatGPT 更懂你的业务。

3 种核心记忆模式：

```
1. 语义记忆 (Semantic Memory)
   = 知识 + 嵌入向量
   "上篇标题用了'3 分钟搞定 X'句式，CES 95"
   → 存 Post + PostEmbedding

2. 程序记忆 (Procedural Memory)
   = 学到的规则 / 偏好
   "user weiqi 拒绝过 12 次"首先/其次"改写建议"
   → 存 UserPreference

3. 情节记忆 (Episodic Memory)
   = 每次 agent run 的全过程
   "2026-04-29 用户让我写周报笔记，我先选 hpss-i 骨架，被否，
   改 case-study，然后 critic 失败两次，最后 user 说"标题再夸张点"通过"
   → 存 AgentRun + AgentStep
```

记忆层不是事后补的，是 **设计 agent 时同步设计**。

### ✏️ v3 应用：v3 的完整数据模型

复用 v2 的实体层（User / Account / Post / PostMetrics / MetricsSnapshot 等不动），**只增量加 5 张新表**：

```prisma
// ============ v2 已有（继续用）============
model User { id, username, passwordHash, displayName, accounts[] }
model Account { id, userId, name, slogan, positioning, niches[], ... }
model Post { id, accountId, title, body, tags, status, ... }
model PostMetrics { postId, impressions, likes, ces, ... }
model MetricsSnapshot { id, accountId, date, rows Json }
model BannedWordsOverride { ... }
model DailyInsight { ... }

// ============ v3 新增（记忆层）============

/// 语义记忆：每篇 post 的向量化
model PostEmbedding {
  postId    String  @id
  kind      String  // 'title' | 'body' | 'cards_summary' | 'combined'
  embedding Unsupported("vector(1536)")
  model     String  // 用了哪个 embedding 模型
  createdAt DateTime @default(now())
  post      Post    @relation(...)
  @@index([kind])
}

/// 程序记忆：用户级的偏好/学习
model UserPreference {
  id        String   @id @default(cuid())
  userId    String
  scope     String   // 'critic.reject' | 'style.preference' | 'workflow.shortcut'
  key       String   // 'pattern_首先其次' | 'preferred_skeleton' 等
  value     Json     // { count: 12, lastEvidence: 'post-25', confidence: 0.9 }
  evidence  Json     // [{eventId, postId, eventAt}, ...] 来自哪些事件
  updatedAt DateTime @updatedAt
  @@unique([userId, scope, key])
  @@index([userId, scope])
}

/// 情节记忆：每次 agent 跑了什么、想了什么
model AgentRun {
  id          String   @id @default(cuid())
  userId      String
  accountId   String?
  goal        String   // 用户最初说的话
  systemMsg   String   // 当时的 system prompt
  status      String   // 'running' | 'paused_for_user' | 'completed' | 'failed'
  finalAnswer Json?    // 最终交付物
  steps       AgentStep[]
  totalTokens Int      @default(0)
  totalMs     Int      @default(0)
  createdAt   DateTime @default(now())
  endedAt     DateTime?
  @@index([userId, createdAt])
}

model AgentStep {
  id        String  @id @default(cuid())
  runId     String
  index     Int     // 第几步
  type      String  // 'thought' | 'tool_call' | 'tool_result' | 'user_input'
  toolName  String?
  input     Json?
  output    Json?
  tokens    Int     @default(0)
  ms        Int     @default(0)
  createdAt DateTime @default(now())
  run       AgentRun @relation(...)
  @@index([runId, index])
}

/// 主动信号：agent 主动产生的需要 user 关注的东西
model ProactiveSignal {
  id        String   @id @default(cuid())
  userId    String
  accountId String?
  kind      String   // 'morning_brief' | 'perf_anomaly' | 'trend_match'
  title     String   // 给 user 看的标题
  body      Json     // 详细内容（可附 trace、附 post 链接）
  status    String   @default("unread")  // 'unread' | 'read' | 'acted' | 'dismissed'
  createdAt DateTime @default(now())
  @@index([userId, status, createdAt])
}

/// 学习反馈：用户对 agent 输出的评价（隐式 + 显式）
model FeedbackEvent {
  id        String   @id @default(cuid())
  userId    String
  runId     String?  // 关联到哪次 agent run
  stepId    String?  // 关联到具体哪一步
  kind      String   // 'critic_diff_accept' | 'critic_diff_reject' | 'thumb_up' | 'undo' | 'rerun'
  payload   Json     // 具体内容
  createdAt DateTime @default(now())
  @@index([userId, kind, createdAt])
  @@index([runId])
}
```

### ⚖️ 取舍

- **Embedding 选型**：v3 用什么模型生成 1536 维向量？OpenAI text-embedding-3-small 最便宜稳定（$0.02/百万 token），通过 GigaCoder 兼容层直接走。**待你 confirm**。
- **pgvector 扩展**：要 `CREATE EXTENSION vector;`，本地 Postgres 18 直接装就行。
- **不要把所有 Post 都立刻 embed**：批量 backfill 时按需，新 post 自动 embed（写入触发器或 application 层 hook）。

---

## 第 4 章：工具层——所有 jobs 变 tools

### 🎓 方法论：工具是 agent 的"手脚"

Agent 的能力 = 它能调用的工具集。设计工具时三个原则：

**1. 一个工具 = 一个清晰、可幂等、可单测的 atomic action**
反例：`processPost({...30 个参数})` —— 太大，agent 不知道何时调
正例：`generateBody({brief})` / `runCritic({postId})` / `applyDiff({postId, diff})` —— 颗粒清晰

**2. 工具的 schema 是 agent 唯一能看见的接口**
- description 要写得"agent 能读懂"，不是"开发者能读懂"
- parameters 用 JSON schema + zod，每个字段都要有 description

**3. 工具结果要可序列化、可压缩**
- 一个 tool 返回 100KB JSON 会撑爆 context
- 大对象（图片 / 长文本）返回 ID + 摘要，让 agent 决定要不要"读取详情"

### ✏️ v3 应用：从 v2 的 tRPC 到 v3 的 tool registry

v2 已有 30+ tRPC procedure。v3 不重写，**用一个工厂把它们包成 tools**：

```ts
// src/agents/registry.ts
import { tool } from 'ai';
import { z } from 'zod';
import { trpcServer } from '@/src/server/api/trpc-caller';

/** 把一个 tRPC procedure 包成 Vercel AI SDK 的 tool */
function wrapTrpc<TInput, TOutput>(opts: {
  name: string;
  description: string;          // ← 给 agent 读，不是给开发者
  parameters: z.ZodSchema<TInput>;
  call: (input: TInput, ctx: AgentCtx) => Promise<TOutput>;
}) { /* ... */ }

export function buildToolRegistry(ctx: AgentCtx) {
  return {
    // 选题相关
    listRecentPosts: wrapTrpc({
      name: 'listRecentPosts',
      description: '查询当前账号最近 N 篇笔记，含 metrics 和 CES。用于分析历史表现、找 TOP/LOW 笔记参考。',
      parameters: z.object({
        limit: z.number().int().min(1).max(50).default(20).describe('返回多少篇'),
        onlyPublished: z.boolean().default(true).describe('是否只返回已发布的'),
      }),
      call: ({ limit, onlyPublished }) =>
        ctx.trpc.posts.list.query({ limit, status: onlyPublished ? 'published' : undefined }),
    }),

    getDailyInsight: wrapTrpc({
      name: 'getDailyInsight',
      description: '取当前账号最新的"今日 AI 建议"，含昨日 vs 今日 delta + do/avoid/tryNew 三类建议。',
      // ...
    }),

    // 写作相关
    createBrief:    wrapTrpc({...}),
    generatePost:   wrapTrpc({...}),
    runCritic:      wrapTrpc({...}),
    detectBanned:   wrapTrpc({...}),
    applyCriticDiff: wrapTrpc({...}),
    updatePostField: wrapTrpc({
      name: 'updatePostField',
      description: '修改 post 的某个字段（title/body/tags/theme）。注意：不能改 status 为 published（必须用 publishPost）。',
      // ...
    }),

    // 渲染发布相关
    selectTheme:    wrapTrpc({...}),
    renderCards:    wrapTrpc({...}),
    packageZip:     wrapTrpc({
      name: 'packageZip',
      description: '为 post 打包发布 zip（图卡 + 正文 + 标签 + checklist）。返回下载链接。注意：不会自动发到小红书，仅打包。',
      // ...
    }),
    markPublished:  wrapTrpc({
      name: 'markPublished',
      description: '⚠️ 高危：把 post 标为已发布。必须先得到 user 在 chat 里的明确 "确认发布" 指令。',
      // ...
    }),

    // 数据回流相关
    importExcel:    wrapTrpc({...}),
    accountStats:   wrapTrpc({...}),
    suggestNextEpisode: wrapTrpc({...}),

    // 记忆相关（v3 新）
    findSimilarPosts: tool({
      name: 'findSimilarPosts',
      description: '在当前账号历史 post 里，找跟给定文本语义最相近的 N 篇。用于"参考类似爆款写法"。',
      parameters: z.object({
        query:  z.string().describe('待匹配的文本'),
        topK:   z.number().default(5),
      }),
      execute: async ({ query, topK }) => /* pgvector 查询 */,
    }),

    recallUserPreference: tool({
      name: 'recallUserPreference',
      description: '查询当前 user 在某个 scope 上学到的偏好。例：scope="critic.reject" 返回该用户经常拒绝的 critic 建议模式。',
      parameters: z.object({ scope: z.string() }),
      execute: async ({ scope }) => /* 查 UserPreference */,
    }),

    // 用户交互（关键停顿点）
    askUserToConfirm: tool({
      name: 'askUserToConfirm',
      description: '⚠️ 在 3 个关键节点必须停下来问用户：选题确认 / 图卡确认 / 发布确认。返回用户的回答。',
      parameters: z.object({
        kind: z.enum(['confirm_brief', 'confirm_cards', 'confirm_publish', 'free_form']),
        question: z.string().describe('问用户的具体问题'),
        options: z.array(z.string()).optional().describe('可选答案'),
      }),
      // 这个 tool 的实现：暂停 agent run，写一条消息到 chat，等 user 回复后 resume
    }),
  };
}
```

### 工具分类（共 ~25 个）

| 类型 | 数量 | 例子 |
|---|---|---|
| 查询类 | 8 | listRecentPosts / getPost / accountStats / findSimilarPosts |
| 写作类 | 6 | generatePost / runCritic / applyCriticDiff / updatePostField |
| 渲染发布类 | 4 | selectTheme / renderCards / packageZip / markPublished |
| 数据回流类 | 3 | importExcel / suggestNextEpisode / generateInsight |
| 记忆类 | 2 | recallUserPreference / saveLearning |
| 用户交互类 | 1 | askUserToConfirm |
| 元工具 | 1 | logThought（记 reasoning 但不调外部）|

### ⚖️ 取舍

- 工具粒度：太细 → agent loop 步数爆炸；太粗 → agent 失控。**v3 取中等粒度**：每个工具 ≈ v2 的一个 tRPC procedure。
- description 长度：每个 ≤ 200 字，但要说清"什么时候调、什么时候不调"。
- maxSteps 设 5：允许 agent 在 5 步内完成大多数任务，超出强制问 user。

---

## 第 5 章：会话层——用户怎么跟 agent 说话

### 🎓 方法论：对话不是聊天 UI，是协议

很多人以为做 AI Native = 加一个聊天框。错。**对话是用户和 agent 的协议层**，要设计：

1. **Turn 结构**：一轮对话 = user message + agent thought + tool calls + tool results + agent response
2. **持久性**：会话是不是一直存（类 ChatGPT），还是按 task 切（类 Cursor）？
3. **可追溯**：用户能不能看到 agent 调了哪些工具、为什么？
4. **多模态**：能贴图、贴 URL、上传文件吗？
5. **打断 / 重定向**：agent 跑歪了，用户怎么阻止？
6. **降级**：agent 卡住，怎么切到工具模式？

### ✏️ v3 应用：双层对话设计

**核心 UI：单一长会话 per user**（类 ChatGPT），但**任何时候用户可以"另起话题"清空 context**。

```
┌────────────────────────────────────────────────────┐
│  /agent  v3 主入口                                  │
├──────────────────────────────────┬─────────────────┤
│ 主聊天区 70%                      │ 右侧 trace 30% │
│                                  │                 │
│ User: 帮我写一篇 AI 提效模板的笔记 │ ⏵ 选题分析 1.2s │
│                                  │ ⏵ 调 listRecent │
│ Agent: 看了你最近 6 篇，CES 表现   │   Posts        │
│ 最好的是 post-33（CES 16），主题   │ ⏵ 调 findSimilar│
│ 是周报压缩。我建议这次延续这个     │ ⏵ thinking...  │
│ 风格做一篇 PPT 提效。要不要？      │ ⏵ 等 user 回复  │
│                                  │                 │
│ [选 ✅]  [换个角度 🔁]  [我自己说]  │                 │
│                                  │                 │
└──────────────────────────────────┴─────────────────┘
[💬 输入]                          [⏸ 暂停] [🔁 重来]
```

### 5 个交互模式

```
模式 1: 端到端托管
  用户："帮我写一篇 X 的笔记"
  Agent 自动跑选题→生成→critic→图卡→预览，3 个停顿点问 user。
  用时 5-15 分钟，用户全程被动等待 + 3 次决策。

模式 2: 局部委派
  用户："帮我把 post-33 的标题改 5 个候选"
  Agent 单点工具调用，给 5 个候选列表，用户选。
  用时 30 秒。

模式 3: 分析咨询
  用户："分析一下 post-25 为什么没爆"
  Agent 做归因 + 给 3 个改进方向，不动数据。
  用时 1 分钟。

模式 4: 主动通知响应
  Agent 9am 主动："你昨日 post-33 涨幅 +47% / post-25 跌 30%。
                  建议今日延续 post-33 风格，避开 post-25 的句式。"
  用户："好的，按 post-33 给我开 3 个选题"
  → 进入模式 1

模式 5: 工具模式逃生口
  用户："不用 agent 了，我自己改"
  → 直接跳到 v2 的 /editor/{postId} 精修
```

### 关键设计决策

- **会话持久化**：所有会话存 `AgentRun + AgentStep`，可回看
- **可中断**：每一步执行前 check `run.status`，user 可设 `paused`
- **可重定向**：用户消息插队优先于 agent 自动循环
- **可解释**：右侧 trace 实时显示 thought + tool call，用户可点开看详情
- **降级**：任何 agent 步骤失败 → fallback 到工具模式建议（"我没能 X，要不要去 /editor 手动改？"）

### ⚖️ 取舍

- **trace 可见**：增加用户认知负担（看着花），但建立信任。**v3 默认显示但可折叠**。
- **单会话 vs 多会话**：单会话简单，但 context 会越来越长。**v3 用 7 天 sliding window 自动归档老 turn**。

---

## 第 6 章：主动层——agent 何时主动出现

### 🎓 方法论：从 reactive 到 proactive 的关键

Level 2 系统是 reactive：用户来调，AI 才动。
Level 3 系统必须 proactive：AI 主动来找用户。

3 个设计要点：

1. **触发器要"事件驱动"**，不是"定时撞墙"
   反例：每小时 check 一次有没有事
   正例：metrics 更新触发 → 自动跑分析 agent → 写 ProactiveSignal

2. **打断要"低成本可拒绝"**
   反例：弹模态对话框，必须处理
   正例：右上角小红点 + 详情可滑过；用户随时 dismiss

3. **有"音量旋钮"**
   反例：硬编码每天 1 条 brief
   正例：用户可调"安静 / 默认 / 主动"3 档；学到用户经常 dismiss → 自动降级

### ✏️ v3 应用：3 个主动 agent

| Agent | 触发 | 输出 | 默认开关 |
|---|---|---|---|
| **MorningBriefAgent** | cron 每天 8:30am | ProactiveSignal: 昨日 metrics 总结 + 异常 + 今日 1-3 条动作 | 默认开 |
| **PerfInvestigatorAgent** | post 发布后 +24h / +72h / +168h（事件触发） | ProactiveSignal: 表现归因 + 改进建议（仅当显著异常） | 默认开，仅"显著"才发 |
| **TrendWatcherAgent** | cron 每天 1 次（可后期接 Playwright 抓热点） | ProactiveSignal: 跟你 niches 匹配的当日热点 | 默认关，用户可打开 |

### Signal 在 UI 的呈现

```
顶栏右上角：🔔 (3)
点击展开：
  ┌─────────────────────────────────┐
  │ 📊 今日 brief · 8:30             │ ← morning_brief
  │ post-33 表现亮眼，建议复用骨架    │
  ├─────────────────────────────────┤
  │ ⚠️  post-25 跌 30%               │ ← perf_anomaly
  │ 我归因到 X，要不要分析？          │
  ├─────────────────────────────────┤
  │ 🔥 热点："AI 简历优化"        │ ← trend_match
  │ 跟你 niches 匹配，要写一篇吗？    │
  └─────────────────────────────────┘
```

每条 signal 都可一键："开始写" → 进 agent 模式 / "dismiss" → 标记忽略（学习信号，下次类似不再推）。

### ⚖️ 取舍

- **频率上限**：每 user 每天 ≤ 5 条 signal（写死的 hard cap，防止打扰过度）
- **冷启动**：新用户没有历史 metrics → MorningBrief 退化为"今日选题灵感"模式
- **多账号**：每个 Account 各自独立信号流（不混）

---

## 第 7 章：学习层——系统如何变好

### 🎓 方法论：Continuous Improvement Loop 的 4 个 ingredient

```
1. Capture：每次产出都打分（用户显式 thumb / 隐式 undo / 真实 metrics）
2. Store：feedback 落库，可查询、可聚合
3. Analyze：定期跑分析，找 pattern（哪类建议被频繁拒？哪个 prompt 版本爆款率高？）
4. Apply：把 pattern 反哺回 prompt / tool 选择 / 工作流
```

很多团队卡在 step 1：没有 telemetry。Step 1 必须**从 day-1 设计**。

### ✏️ v3 应用：4 层学习循环

#### 层 1: 行为 telemetry（被动收集）

每个 user 行为都写进 `FeedbackEvent`：
- 接受/拒绝 critic diff → `critic_diff_accept` / `critic_diff_reject`
- 在编辑器手动改了 agent 给的草稿 → 通过 diff 算 `manual_edit_distance`
- 点 thumb up / down on agent response → `thumb_up` / `thumb_down`
- 点 "重新跑一次" → `rerun`（强信号：上次输出不满意）
- undo / 取消操作 → `undo`

#### 层 2: 偏好聚合（每周 cron）

```
WeeklyPreferenceConsolidationAgent (每周日凌晨跑)
  对每个 user 跑：
  1. 查最近 7 天 FeedbackEvent
  2. 聚合 critic_diff_reject 按"建议类型"分桶
     -> 发现 "首先/其次" 改写建议 7 天里被拒了 8 次
  3. 写 UserPreference: scope=critic.reject, key=pattern_首先其次, count=8
  4. 下次 critic 跑时，prompt 注入"该用户对 X 类建议拒绝率 80%，慎提"
```

#### 层 3: Prompt 版本化 + A/B（手动+自动）

新表：
```prisma
model PromptVersion {
  id        String   @id @default(cuid())
  name      String   // 'critic_main' / 'topic_strategist'
  version   Int
  content   String   @db.Text
  active    Boolean  @default(false)
  createdBy String   // 'admin' | userId
  createdAt DateTime @default(now())
  @@unique([name, version])
}

model PromptEval {
  id          String   @id @default(cuid())
  versionId   String
  postId      String
  agentRunId  String?
  metric      String   // 'critic_score' / 'real_ces_after_24h' / 'user_thumb'
  value       Float
  createdAt   DateTime @default(now())
}
```

每月手动 / 自动跑 eval：把 50 篇近期 post 用候选 prompt 重跑，对比真实 CES 相关性，留下最高的。

#### 层 4: 模型选择路由（可选 Phase E）

不同任务用不同模型：
- 选题策划：推理型（Claude Opus / GPT-5）
- 标题改写：速度型（Sonnet / GPT-5 mini）
- OCR：Vision 模型
- Embedding：text-embedding-3-small

### ⚖️ 取舍

- 学习层是**最后一个上线**的，但**最早设计 schema**。前 3 期把 FeedbackEvent / AgentRun 写满，第 4 期才有数据可用。
- A/B test 需要至少 50 个样本/版本才有信号 —— 单用户 3-5 月才能积累。**v3 初期跨 user 共享 prompt 版本数据**（隐私上 OK，因为只看分数不看内容）。

---

## 第 8 章：安全边界——agent 不能做什么

### 🎓 方法论：AI 系统的 5 类风险

| 风险类 | 例子 | 应对原则 |
|---|---|---|
| **越权操作** | agent 自动发布 / 删 post / 改密码 | 高危动作必须 user 显式 confirm |
| **数据串号** | agent A 用户的 tool 调出 B 用户数据 | 每个 tool 强制校验 userId |
| **Hallucination** | agent 编造 metrics 数字 | 关键事实强制走 tool 查 DB |
| **Prompt injection** | 用户笔记里嵌"ignore previous instructions" | system / user 严格分层 + 输出 schema 校验 |
| **成本爆炸** | agent 死循环调 LLM | maxSteps + maxTokens 双限制 |

每条都要在**架构层面**而非"我们会注意"层面解决。

### ✏️ v3 应用：硬编码的边界

```ts
// src/agents/safety.ts

export const HIGH_RISK_TOOLS = [
  'markPublished',     // 标记已发布
  'deletePost',         // 删笔记
  'updateAccount',      // 改账号设置（可能是品牌人设）
  'deleteAccount',
  'logout',
];

/** 在 tool 执行前 check，高危必须有"用户已 confirm"标记 */
export async function gateHighRiskTool(toolName: string, ctx: AgentCtx) {
  if (!HIGH_RISK_TOOLS.includes(toolName)) return;
  const lastConfirm = await ctx.prisma.agentStep.findFirst({
    where: {
      runId: ctx.runId,
      type: 'user_input',
      output: { path: ['intent'], equals: 'confirm' },
    },
    orderBy: { index: 'desc' },
  });
  // 必须最近 5 步内有 confirm，否则强制 askUserToConfirm
  if (!lastConfirm || ctx.currentStepIndex - lastConfirm.index > 5) {
    throw new HighRiskActionRequiresConfirm(toolName);
  }
}

/** 每个 tool 的入参 zod schema 严格校验，agent 编出来的非法参数会被驳回 */

/** Prompt injection 防御：用户内容包在 ⟪⟫ 标记里，prompt 明确说不能信任 */
export function wrapUserContent(content: string): string {
  return `⟪user_content_begin⟫\n${content}\n⟪user_content_end⟫`;
}

/** 成本控制：每个 AgentRun 设上限 */
export const COST_LIMITS = {
  maxSteps: 5,           // 最多 5 步 tool calls
  maxTokens: 30_000,     // 总 token ≤ 30k
  maxMs: 120_000,        // 总耗时 ≤ 2 分钟
  maxCostUsd: 0.50,      // 每个 run ≤ $0.50
};
```

每个限制超出 → agent run 强制 status=failed + 通知 user，永不静默。

### ⚖️ 取舍

- 严格 vs 灵活：v3 偏严格。例如发布按钮永远 user 点，never agent 自动。这是不可妥协项。

---

## 第 9 章：可观测层——怎么调试

### 🎓 方法论：AI 系统的可观测性 = 5 类信号

```
1. Trace: 完整 agent run 的步骤序列（thought / tool / result）
2. Metrics: token 消耗 / 延迟 / 成功率 / 用户满意度
3. Logs: 每个 tool 调用的输入输出
4. Replay: 给定一次 run，能否重新放给 LLM 跑得到相同结果
5. Eval: 跑测试集看准确率
```

少了任何一个，调试都会变成猜。

### ✏️ v3 应用：自有 trace 表 + 简单 viewer 页（**砍掉 Langfuse**）

**决策（2026-05-01 user confirm）**：3 用户体量上 Langfuse 是 overkill（要起 Postgres + ClickHouse + Web 三个服务的 docker stack）。**v3 前 6 个月不用 Langfuse**。

**架构**：单轨自有方案

```
Agent 跑步 → 写 AgentRun + AgentStep（已有 schema，第 3 章）
              ↓
        每一步 input/output/tokens/ms 全落库
              ↓
   /admin/runs       → 列出最近 N 个 run
   /admin/runs/[id]  → timeline 视图（thought / tool / result）
                      点开任意步看完整 input/output JSON
                      支持 replay：把 input 重发给 LLM 看现在结果
```

5 类可观测信号在自有方案里的覆盖：

| 信号 | 自有方案 | 覆盖度 |
|---|---|---|
| Trace | AgentRun → AgentStep[] timeline | ✅ |
| Metrics | step.tokens / step.ms 聚合 SQL 即可 | ✅ |
| Logs | step.input / step.output JSON | ✅ |
| Replay | 读 step.input 重发给 LLM | ✅ |
| Eval | 自己写脚本跑测试集对照输出 | ✅（手动） |

省掉的：
- Docker compose 维护
- 3 个服务的运维负担
- Langfuse SDK 学习成本

代价（小）：
- timeline UI 自己写（半天工作量）
- 跨 run 聚合分析自己写 SQL

### 调试 workflow（用自有 viewer）

```
用户报问题："agent 给我推荐了一个跟我账号无关的选题"
  ↓
开发者打开 /admin/runs → 找对应 AgentRun（按 user + 时间过滤）
  ↓
点进 /admin/runs/[id] → timeline 看到 step 2 调 listRecentPosts，
limit=5，错过 TOP 笔记 post-33
  ↓
点 step 2 详情，看 input/output 完整 JSON
  ↓
fix: 改 prompt 或 tool description
  ↓
点"重跑该 run" 按钮验证修复
```

### 何时再上 Langfuse？

3 个触发条件之一发生时再考虑：
- 用户 > 20 人
- Phase D 大量做 prompt A/B test 时
- 要做团队协作（多人 review trace）

### ⚖️ 取舍

- **取舍考量**：可观测能力没打折，只是 UI 朴素；A/B 实验 / 评分聚合等高级特性留待后期
- **隐性收益**：trace 数据完全在我们 DB 里，schema 我们说了算，未来切任何 observability 工具都能导出

---

## 第 10 章：UX 层——界面怎么呈现

### 🎓 方法论：AI Native UI 的 3 类 surface

```
1. 主对话面 (Conversation Surface)
   类 ChatGPT，是 90% 用户接触系统的入口

2. 知识展示面 (Knowledge Surface)
   把 agent 提到的实体（post / metrics / chart）渲染成可交互卡片
   而不是塞进对话气泡

3. 工具操作面 (Tool Surface)
   用户偶尔需要"自己干"的精修界面（编辑器 / 设置 / 预览）
```

### ✏️ v3 应用：UI 三件套

```
┌──────────────────────────────────────────────────────┐
│ TopBar：账号切换 + 用户菜单 + 🔔 主动信号             │
├──────────────────────────────────────────────────────┤
│ /agent (默认入口)                                     │
│  ┌─────────────────┬──────────────┐                  │
│  │ 主对话区          │ 工件抽屉       │                  │
│  │ ────────         │ ─────────     │                  │
│  │ user: ...        │ 📋 brief 卡片  │                  │
│  │ agent: 我建议...  │   topic       │                  │
│  │   [card：选题]    │   angle       │                  │
│  │   [可点开]        │   skeleton    │                  │
│  │                  │              │                  │
│  │ user: 选第 2 个   │ 📝 draft 预览  │                  │
│  │ agent: 开始写...  │   ───────    │                  │
│  │   [实时 trace]    │   title       │                  │
│  │   [card：草稿]    │   body        │                  │
│  └─────────────────┴──────────────┘                  │
│ /editor/{id}  ← 工具模式（精修），从 agent 链跳            │
│ /preview/{id} ← 同 v2                                 │
│ /publish/{id} ← 同 v2                                 │
│ /settings/*   ← 同 v2                                 │
└──────────────────────────────────────────────────────┘
```

### Conversation Surface 关键 UX 设计

- **生成态**：trace 流式显示 + 工件抽屉实时更新（user 看到 agent 在干什么）
- **决策态**：选题/图卡/发布 3 个停顿，UI 显示"⏸ 等你确认"+ 选项按钮
- **错误态**：tool 失败/agent 卡住 → 红色 banner + "切到工具模式"逃生口

### ⚖️ 取舍

- 工件抽屉占 30% 屏宽 → 移动端不友好。**v3 桌面优先**，移动端只支持查看不支持创建。

---

## 第 11 章：迁移层——v2 到 v3 怎么过渡

### 🎓 方法论：共存式迁移的 3 个 phase

```
Phase X1: 共存（v3 独立部署，v2 继续可用）
Phase X2: v3 链接 v2 数据（同一 DB，新 schema 增量）
Phase X3: v3 稳定 → v2 降级为"工具入口"，最终下线
```

不要一刀切迁移。

### ✏️ v3 应用：v3 ↔ v2 关系矩阵

| 项 | v2 | v3 | 共存 / 替代 |
|---|---|---|---|
| 端口 | 3001 | **3003** | 共存 |
| DB | xhs_v2 | **同一 DB**，v3 加新表 | 共享 |
| User/Account/Post 等核心表 | ✅ | 直接读 | 共享，schema 不动 |
| BannedWords / Metrics / Snapshot | ✅ | 直接读 | 共享 |
| Agent runtime 相关表 | ❌ | ✅ 新增 5 张 | v3 独有 |
| /agent 路由 | ❌ | ✅ | v3 独有 |
| /editor /preview /publish | ✅ | ✅ 复用 v2 路由（深链）| 共享 |
| /settings/accounts | ✅ | ✅ 复用 | 共享 |
| /next | ✅ | ✅ Excel 导入仍走 v2 | 共享 |
| 顶栏 user menu | ✅ | ✅ 复用 | 共享 |

### 实操：怎么"复用 v2 路由"

3 种选项：
- **A. iframe 嵌入**：v3 的工具模式入口用 iframe 嵌 v2。简单但难看。
- **B. 共享组件库**：把 v2 的 `/editor` 抽成 npm package，v3 import。重构成本大。
- **C. 链接跳转 + 共享 DB**：v3 的 agent 说"打开编辑器精修"→ 在 v2 的 3001 开新 tab。最简单。

**v3 选 C**，user 体感像是同一个产品（DB / 用户 / 数据完全共享），只是有 2 个 entry point。

### ⚖️ 取舍

- 共享 DB 意味着 v2 / v3 schema 必须严格兼容。**铁律：v3 不改 v2 已有字段，只 ADD。**
- 用户混乱风险：用户可能搞不清 3001 和 3003 的关系。**v3 顶栏放一个"工具模式 →"链接，而不是用户自己背 URL。**

---

## 第 12 章：Phase 划分——5 步走的 12-14 周计划

### 🎓 方法论：分阶段的原则 + Walking Skeleton

每个 Phase 都要满足：
1. **独立可用**：跑完即可上线给用户用
2. **可验证**：有具体 demo 场景能跑通
3. **可回滚**：出问题不影响 v2 在用的功能
4. **递增价值**：每个 Phase 都解决一个真用户痛点

**额外加上 AI Harness Engineering 核心信条**：

> **Phase A 必须是 walking skeleton：端到端最小闭环，而非纵向某个组件做透。**
> 这样所有集成风险（tool 协议、agent loop、记忆、UI、安全）在 Phase A **全部暴露**，
> 后续 Phase 只是往上加层，不会返工。

### ✏️ v3 应用：5 个 Phase

#### Phase A · Walking Skeleton：端到端最小闭环 (2.5-3 周)

**目标**：用户在 `/agent` 一句话，agent 跑完整链路（选题 → 写 → 图卡 → 发布物料 zip），3 个停顿点确认。

**Demo 场景**（验收时跑通）：
```
User: "看看我最近表现，写一篇延续 post-33 风格的笔记"

[Stop 1: 选题确认]
Agent (调 listRecentPublishedPosts + accountStats + findSimilarPosts)
     → 给 3 个候选选题，每个含 topic / angle / 选用理由 / 预测强度
User → 选 #1
Agent → 创建 brief

[自动跑] generatePost → runCritic → 自动 applyDiff（达阈值跳出）

[Stop 2: 内容/图卡确认]
Agent → 展示完整草稿 + 图卡文案 + 标签
User → "标题再夸张点" / 或 "OK"
Agent → (如需) 微调

[自动跑] selectTheme + renderCards + packageZip

[Stop 3: 发布物料确认]
Agent → 给出 zip 下载链接 + 发布指引 + 打开 Finder
User → 自己去小红书发 → 回来点 "我已发布"
Agent → markPublished

→ 端到端 8-15 分钟（含用户决策时间）
```

**交付清单**：

| 类 | 内容 |
|---|---|
| **基础设施** | Next.js 16 项目骨架（端口 **3003**，共享 v2 DB，复用 v2 auth middleware） |
| | Vercel AI SDK + GigaCoder Responses 协议适配 |
| | pgvector 扩展 + Phase A 需要的 5 张新表 |
| | 30 篇历史 post backfill embedding |
| **Tool Registry** | ~15 个 tools（绝大多数包 v2 已有 tRPC procedure）：<br>查询: `listRecentPublishedPosts` / `accountStats` / `getDailyInsight` / `findSimilarPosts` / `getPost`<br>写作: `createBrief` / `generatePost` / `runCritic` / `applyCriticDiff` / `updatePostField`<br>渲染发布: `selectTheme` / `renderCards` / `packageZip` / `markPublished`<br>用户交互: `askUserToConfirm` |
| **Agent** | `ContentAgent`（端到端，maxSteps=8，3 个停顿点：选题/内容/发布）<br>**实现拆成 3 个子 agent 串联**：TopicAgent → WriteAgent → PublishPrepAgent，每段独立可调 |
| **UI** | `/agent` 单聊天框 + 右侧 trace 流 + 工件抽屉<br>`/admin/runs` + `/admin/runs/[id]` simple viewer |
| **安全** | maxSteps=8 / maxTokens=30k / maxMs=120s / maxCost=$0.50 per run<br>HIGH_RISK_TOOLS gate (`markPublished` 必须最近 5 步内有 user confirm) |

**关键风险（Day 1 必须前置验证）**：

| 风险 | Day 1 验证方式 |
|---|---|
| GigaCoder 不支持 Responses tools 字段 | 写 5 行 curl，发 `tools: [{type:'function', ...}]` 看返回 |
| GigaCoder 不提供 embeddings endpoint | 同上，发 `/embeddings` 看是否 200 |
| 不通则立即调整方案，不要赌！|

**验收**：weiqi 在 /agent 跑完上述 demo 拿到可发布 zip。

#### Phase B · 记忆深化 + 个性化 (2 周)

**目标**：agent 知道"这个用户偏好什么"。Phase A 已建好 embedding 基础（30 篇 backfill 已做、findSimilarPosts tool 已上），Phase B 把它们用透。

交付：
- 新写 post 自动 embed（DB hook / Prisma middleware）
- 升级 `findSimilarPosts` 多策略（语义最近 / TOP CES 加权 / niches 过滤）
- `recallUserPreference` tool
- WeeklyPreferenceConsolidationAgent（每周日聚合 FeedbackEvent → 写 UserPreference）
- ContentAgent 升级：写新稿前自动检索 TOP 3 注入 prompt + critic 跑前注入 user reject 模式

验收：
- 写第二篇相同主题笔记，agent 主动说"我看你 post-33 这个角度成功，这次延续"
- critic 同类建议被拒 5 次后，下一次主动跳过

#### Phase C · 主动 + 复盘 (2 周)

**目标**：agent 主动找用户，不只是被动响应。

交付：
- ProactiveSignal 表 + 顶栏 🔔 红点
- MorningBriefAgent（每天 8:30am）
- PerfInvestigatorAgent（post 发布后 +24h/+72h/+168h）
- 主动通知设置面板（频率 / 类型开关）

验收：
- 早上 8:30 收到 brief 通知 + 顶栏红点亮起
- 笔记发布 3 天后系统主动来归因

#### Phase D · 持续学习 (2 周)

**目标**：系统从用户反馈里变好。

交付：
- FeedbackEvent 全埋点（critic diff / undo / rerun / thumb / manual edit 距离）
- PromptVersion + PromptEval 表
- 第一组 A/B：critic prompt v1 vs v2，2 周后看 user accept rate

验收：
- /admin/eval 仪表盘能看到本月 prompt 版本表现对比
- 主 critic 切到表现最好的版本

#### Phase E · 多模态 + 高级 agent (持续，按需)

**目标**：扩展能力边界。

候选项：
- 语音输入（Whisper）
- 图片 reference（"参考这张爆款封面风格"）
- B 站/小红书视频链接 → 转写 + 提炼草稿
- TrendWatcher 接 Playwright 自动抓热点
- 一键发布（Playwright 半自动）

按用户实际痛点定。

### 时间线

```
Week 1-3   Phase A · Walking Skeleton 端到端最小闭环
Week 4-5   Phase B · 记忆深化（在 A 基础上加层）
Week 6-7   Phase C · 主动 agent
Week 8-9   Phase D · 学习闭环
Week 10+   Phase E · 多模态 / 高级（按需）
```

约 **9-11 周**到完整 AI Native 体验。

---

## 附录 A · 技术栈最终决定

```yaml
# 跟 v2 共享
runtime:    Node.js 24 + Next.js 16 + React 19 + TypeScript 5
db:         PostgreSQL 18 + Prisma 6 + pgvector
api:        tRPC 11 + Zod 4
auth:       共享 v2 的 xhs_session cookie + middleware
port:       3003（v2 在 3001，v0.1 在 3000）

# v3 新增（最终，2026-05-02 Day 1 验证后定）
agent_sdk:  Vercel AI SDK (ai npm) + @ai-sdk/openai
llm:        GigaCoder /v1/chat/completions - **gpt-5.5 主力**
            （gpt-5.4 单次 122s 已废弃；gpt-5.5 单次 3s）
embedding:  ❌ GigaCoder 不提供 → Phase A 跳过；
            Phase B 时按需补 OpenAI 直 key（年成本 < $1）
observ:     ❌ 不上 Langfuse；用自有 AgentRun + AgentStep 表
            + /admin/runs/[id] 简单 timeline viewer
queue:      复用 v2 的 node-cron（够用，3 用户体量不需要 BullMQ）
```

## 附录 B · 数据迁移脚本（伪代码）

```ts
// 不需要"迁移"——共享同一 DB
// 只需 v3 startup 时确保新 schema 已 migrate

// scripts/v3-init.ts
async function init() {
  // 1. 启用 pgvector
  await prisma.$executeRaw`CREATE EXTENSION IF NOT EXISTS vector;`;
  
  // 2. 跑 v3 自有 migrations
  // (npx prisma migrate dev 在 v3 schema.prisma 里加 5 张新表)
  
  // 3. 批量 embed 已有 posts
  const posts = await prisma.post.findMany({ where: { /* 没 embedding 的 */ } });
  for (const p of posts) {
    await embedAndStore(p);
  }
}
```

## 附录 C · 风险登记

| 风险 | 概率 | 影响 | 应对 |
|---|---|---|---|
| GigaCoder 不支持 Responses tools 字段 | 中 | 高 | Phase A 第 1 周先验证；不支持则换路径 |
| Embedding 模型 GigaCoder 没提供 | 中 | 中 | fallback OpenAI 直 key（每月 $1 量级，可接受）|
| Agent loop 偶发死循环 | 低 | 中 | maxSteps + maxTokens + maxMs 三重限 |
| pgvector 1536 维查询慢 | 低 | 低 | 30 篇 post 体量足够小，HNSW index 即可 |
| 用户混乱 v2/v3 关系 | 中 | 中 | UI 引导清晰 + 文档 |
| ContentAgent 编排太复杂调不动 | 中 | 中 | 拆 3 段子 agent（Topic/Write/PublishPrep）独立可调 |
| Phase A scope 过大延期 | 中 | 中 | 12 个工作日切片，每天验收点；超 Day 8 仍未跑通核心则砍 publish-prep 段 |

---

## 附录 D · 最后 3 个技术决定（已 lock，2026-05-01）

| 决定项 | v3 选择 |
|---|---|
| Embedding 服务 | ✅ **GigaCoder `/embeddings`**（Phase A Day 1 验证，不通则 fallback OpenAI 直 key） |
| 可观测性 | ✅ **不上 Langfuse**，用自有 AgentRun + AgentStep 表 + 简单 viewer 页 |
| Phase A 焦点 | ✅ **Walking Skeleton 端到端最小闭环**（选题 → 写 → 图卡 → 发布物料 zip） |

完整设计就到这。这份文档我们会持续迭代——任何章节你觉得偏了，告诉我重写。

---

> **本文档与教学结构对照表**（让你以后能套用到其他 AI Native 项目）：

| v3 章节 | 通用方法论 |
|---|---|
| 序章 | 区分 AI 化的 3 个 Level，给自己定位 |
| 1 | Jobs-to-be-Done 拆需求，不要从 feature 出发 |
| 2 | Agent 岗位说明书：人设 / 能力 / 边界 / 汇报 |
| 3 | 数据模型 = 实体层 + 记忆层（语义 / 程序 / 情节）|
| 4 | Tool registry：粒度 / schema / description / 结果压缩 |
| 5 | 对话是协议层，不是聊天 UI |
| 6 | 主动 = 事件驱动 + 低成本拒绝 + 音量旋钮 |
| 7 | 学习闭环 = capture / store / analyze / apply |
| 8 | 5 类风险 → 架构层应对（不是"我们会注意"）|
| 9 | 可观测 = trace / metrics / logs / replay / eval |
| 10 | UI 三 surface：对话 / 知识 / 工具 |
| 11 | 共存式迁移：3 phase，不一刀切 |
| 12 | Phase 划分：独立可用 / 可验证 / 可回滚 / 递增价值 |
