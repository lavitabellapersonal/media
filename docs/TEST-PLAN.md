# v0.2 测试计划 · 全面回归

> 对应 Day 0a-7 所有已交付功能。每项要么 ✅ / ❌ / 部分。
> 不用"实际上能工作"糊弄 —— 跑不通就是跑不通。

---

## A · 数据库 & Prisma

| ID | 测试点 | 方法 |
|---|---|---|
| A1 | Postgres 18.2 连得通，用户 weiqi 无密码 | `psql -U weiqi -d xhs_v2 -c "SELECT 1;"` |
| A2 | 5 业务表 + 2 enum 都存在 | `\dt` + `\dT+` |
| A3 | Post → Account / PostMetrics → Post 等 4 组外键 CASCADE 配置对 | `\d "Post"` 核对 FK |
| A4 | 索引：Account.isDefault / Post.(accountId,status) / Post.(accountId,publishedAt) / DailyInsight.(date,accountId) unique | `\d` 核索引 |
| A5 | v0.1 数据幂等迁入（重跑 `npm run migrate:v01` 不新增） | 跑两次观察「0 新建」|

## B · tRPC 核心链路

| ID | 测试点 | 方法 |
|---|---|---|
| B1 | system.hello 返回 greeting+timestamp | curl |
| B2 | system.ping 返回真实 DB count | curl |
| B3 | **类型闭环**：改 server 返回字段 → tsc 报错 | 改 + tsc |
| B4 | 无 cookie 时调 accountProcedure → PRECONDITION_FAILED | curl 不带 cookie |
| B5 | Zod 失败时返回 BAD_REQUEST + zodError | curl 传错 input |

## C · Accounts router

| ID | 测试点 | 方法 |
|---|---|---|
| C1 | list 按 isDefault desc 排序 | curl list |
| C2 | create 第一个账号自动 default | 空 DB 起，create，查 isDefault |
| C3 | create 带 isDefault=true 清其他 | create 2 账号 |
| C4 | setDefault 清其他 + 设新 | setDefault id2 → id1.isDefault=false |
| C5 | update 改 name 生效 | update + list |
| C6 | delete 阻止删最后一个 | 只剩 1 时删 |
| C7 | delete 默认账号时自动提升下一个 | delete 默认 → 剩下最新的变 default |

## D · 违禁词系统（继承 v0.1，但 getBannedDict 是 v0.2 stub）

| ID | 测试点 | 方法 |
|---|---|---|
| D1 | getBannedDict 返回 10 分类 154 词 | tsx 脚本 |
| D2 | detectBanned 识别 block/warn | 脚本 |
| D3 | SAFE_PHRASES 放行「最好用」「第一次」 | 脚本 |
| D4 | 长词优先：命中「最好」不再命中「最」 | 脚本 |
| D5 | `scripts/verify-banned.ts` 15/15 pass | npm run verify:banned |

## E · Posts + Brief 状态机

| ID | 测试点 | 方法 |
|---|---|---|
| E1 | posts.list 按 accountId 过滤 | 建两账号+各 1 post，切换 cookie 查 |
| E2 | posts.get 跨账号访问 → FORBIDDEN | 用账号 A 的 cookie 访问账号 B 的 post |
| E3 | createBrief → status=brief + 写入 brief JSON | curl + Prisma 查 |
| E4 | nextPostId 兼容 post-XX 格式 | 查返回 id 格式 |
| E5 | generate 真跑 AI：调 runWithQualityGate，写回全量字段 | 已在 Day 2 验过 ✅ |
| E6 | generate 返回的 status=draft | 验 |
| E7 | applyDiff before 不存在时 400 | 故意传不存在的 before |
| E8 | applyDiff 成功后 status=polishing | 验 |
| E9 | delete 级联删 PostMetrics | delete + 查 metrics 空 |
| E10 | upsertMetrics 写入 + recordedAt 刷新 | 调用 |

## F · AI Chat

| ID | 测试点 | 方法 |
|---|---|---|
| F1 | ai.chat 无 insight 时 prompt 不含「最近账号表现」| 清 insights → 调 chat → 观察 |
| F2 | ai.chat 有 insight 时自动注入 | 生成 insight → 调 chat |
| F3 | parseBriefFromText 解析 📋 大纲块 | 跑用例 |
| F4 | /topic 页能跟 AI 对话（UI 触发）| 浏览器手测 |

## G · 编辑器

| ID | 测试点 | 方法 |
|---|---|---|
| G1 | /editor/[id] 打开 | curl 200 |
| G2 | ?autoGenerate=1 + status=brief 自动触发 generate | 手测 |
| G3 | title/body/tags 输入后保存 | 手测 |
| G4 | 状态 chip 切换 | 手测 |
| G5 | CriticAdvisor「诊断」拿结果 | curl mutation |
| G6 | applyDiff 通过诊断面板走一遍 | UI 或 curl |

## H · 版式预览

| ID | 测试点 | 方法 |
|---|---|---|
| H1 | /preview/[id] 打开 | curl 200 |
| H2 | CardRenderer 渲染不报错（服务端 SSR） | 看 HTML |
| H3 | 6 项自检计算正确 | 查 post + 对照 |
| H4 | 「确认上线」→ status=ready | curl update mutation |

## I · 发布打包

| ID | 测试点 | 方法 |
|---|---|---|
| I1 | /publish/[id] 打开 | curl 200 |
| I2 | publish.package 真产出 cover.png + page-N.png + 5 文本 | 调用 + 看文件 |
| I3 | publish.packageZip 返回 base64，zip 能解压 | 调用 + 解压验 |
| I4 | publish-checklist.txt 包含 AIGC 提醒 + 操作指引 | 看内容 |
| I5 | revealInFinder 不报错 | 调用 |
| I6 | 「已发布」按钮 mutate status=published + 自动补 publishedAt | curl |

## J · Insights 闭环

| ID | 测试点 | 方法 |
|---|---|---|
| J1 | insights.generate 有数据时产出 summary + 3×3 suggestions | 已测 ✅ |
| J2 | insights.generate 无 published post 时返回友好兜底 | 切到空账号调 |
| J3 | 第二次 generate upsert（不增行）| 连跑 2 次 + 查 DailyInsight count |
| J4 | ai.chat 自动注入 latest insight 到 prompt | 验 prompt 包含 |
| J5 | /topic TodayInsightCard 展示最新 | 打开页面看 |
| J6 | /insights 历史列表 + 删除 | UI + curl |

## K · /next CES 表

| ID | 测试点 | 方法 |
|---|---|---|
| K1 | 只显示 published | 看 |
| K2 | CES = likes+saves+4×comments+4×shares+8×follows | 手动对照一篇 |
| K3 | 排序 published → ces 切换 | 点按钮看顺序变化 |
| K4 | inline 编辑 metric onBlur 触发 upsertMetrics | 改数字 + 看 DB |
| K5 | 「🔄 重算建议」调 insights.generate | curl |

## L · Cron & 通知

| ID | 测试点 | 方法 |
|---|---|---|
| L1 | `instrumentation.ts` register 在 dev 启动时打印注册日志 | 看 /tmp/dev-v2.log |
| L2 | runReminderNow 无昨天发布 → 跳过通知（写日志）| 手动触发 |
| L3 | runReminderNow 有昨天发布 → 发送 notification（osascript） | 临时改 publishedAt 再触发 |
| L4 | system.triggerDailyReminder tRPC 调用成功 | curl |

## M · 页面 + 顶栏

| ID | 测试点 | 方法 |
|---|---|---|
| M1 | 7 个页面全 200（/ /topic /next /insights /settings/accounts /editor/[id] /preview/[id] /publish/[id]） | curl |
| M2 | TopBar 显示 AccountSwitcher + 3 个 nav | HTML 源码 |

---

**汇报格式**：全部跑完后输出 ✅/❌ 矩阵；失败项给根因和修复方案。
