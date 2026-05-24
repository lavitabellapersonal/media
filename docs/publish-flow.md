# 发布流程文档

> 完整发布链路 · 从 v3 chat 到小红书已发布 · 2026-05-16 v1

## 完整流程图

```
v3 chat 创作 → status='polishing' → ChatPreview 显示发布物料
                                        ↓
                          有两条路径:
                          ↓                    ↓
            【路径 A · 扩展(推荐)】       【路径 B · 一键直达】
                          ↓                    ↓
          📤 自动填表(Chrome 扩展)     🚀 一键直达
                          ↓                    ↓
          扩展 popup 选 post           stagePublish 自动化:
                          ↓             - 打包到 ~/Desktop/v3-publish/{postId}
          拉 getStagedPayload         - 自动开 Finder
                          ↓             - 自动开 creator.xiaohongshu.com
          扩展打开创作中心             - 自动复制 title 到剪贴板
                          ↓                    ↓
          content.js 自动填:            用户手工:
          - 标题(native setter)      - 拖 5 张图(Finder → 网页)
          - 正文(execCommand)        - 粘贴标题(剪贴板已有)
          - 5 张图(DataTransfer)     - 粘贴正文(点 📋 正文按钮)
          - 4 个话题(# + 候选点选)   - 加话题(点 📋 标签按钮)
          - AIGC 勾选                 - 勾 AIGC
                          ↓                    ↓
          toast「✅ 已填好 · 请检查后点发布」
                          ↓                    ↓
                  ⚠️ 用户人工检查 + 点「发布」 ⚠️
                          ↓
              回 v3 chat 跟 agent 说「已发布」
                          ↓
              agent 调 markPublished (HIGH_RISK + askUserToConfirm gate)
                          ↓
              Post.status='published' + publishedAt=now()
                          ↓
              3-7 天后:用户去 /import 导入小红书后台数据
                          ↓
              MetricsSnapshot + DailyInsight 生成
                          ↓
              下次选题 listRecentPublishedPosts + getDailyInsight 拿真实表现
```

## 路径 A · Chrome 扩展(推荐)

**前提**:
- 已装 `chrome-extension/` 扩展(开发模式加载)
- v3 dev 在跑(localhost:3003)
- 已登录小红书创作中心

**操作**:
1. v3 chat → 右侧 ChatPreview 底部 → 「📤 自动填表(Chrome 扩展)」按钮
2. 弹提示后,点 Chrome 工具栏「小红书助手」图标
3. popup 里选 post → 点「拉取 + 跳转填表」
4. 等 5-15 秒,小红书发布页自动填好
5. 检查后**人工点发布按钮**

**详细见**: `chrome-extension/README.md`

## 路径 B · 一键直达(原半手动)

**前提**:
- v3 dev 在跑(localhost:3003)
- 已登录小红书创作中心

**操作**:
1. v3 chat → 「🚀 一键直达」按钮
2. 自动:开 Finder + 开创作中心 + 复制 title
3. 手工:拖图 / 粘标题 / 粘正文(点 📋 正文 按钮)/ 加话题 / 勾 AIGC / 点发布

**优点**:不依赖扩展,纯系统级 GUI 自动化(只控制 Finder 和打开 URL)

## 频次限制

| 24h 内已发 | 行为 |
|---|---|
| 0-1 篇 | 正常发布 |
| 2 篇 | UI 顶部弹**橙色 banner**警告 |
| 3 篇 | API 层抛 `TOO_MANY_REQUESTS` 错误 + UI banner 红色 |

实测阈值参考(2024-2026 公开资料):
- 新号日发 ≤ 2 → 100% 存活
- 新号日发 ≥ 5 → 首周 30% 限流
- 老号容忍度更高,但 ≥ 3 仍接近风控阈值

## 安全红线

1. **用户必须最后点「发布」** · 这是从 L2(10-25%)降到 L1.5(6-12%)的关键
2. **单账号专用** · 不做矩阵号轮发
3. **不用 puppeteer-stealth / 不逆向 API / 不 headless**
4. **AIGC 强制声明** · 避免被小红书 AI 内容限流
5. **频次限制硬编码** · 24h 内 ≥ 3 篇 API 层拒绝

## 后续 Phase

- **Phase 2**:扩展加视频上传支持(MP4 大文件分块传输)
- **Phase 2**:扩展加自动同步 metrics(发布后定时拉数据)
- **Phase 3**:打包 .crx 上传 Chrome Web Store
- **Phase 3**:Firefox / Edge 移植

## 相关文件

- `chrome-extension/` - 浏览器扩展
- `src/server/api/routers/publish.ts` - 后端 API(getStagedPayload, getPublishFrequency)
- `lib/publish/build-package.ts` - 打包逻辑
- `lib/publish/stage.ts` - 半手动一键直达
- `components/chat/ChatPreview.tsx:PublishActions` - UI 按钮

## 调试 tips

- 扩展 popup 不工作 → 右键扩展图标 →「检查弹出式窗口」看 console
- content script 不工作 → 小红书页面 DevTools Console 看 `[小红书助手] ...` 日志
- 后端 API 报错 → `tail -f /tmp/xhs-v3-dev.log`
