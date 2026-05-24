# 小红书助手 · 极简剪贴板桥接(Chrome 扩展 v3.0.0)

> 配合 v3 系统使用 · **不点小红书 DOM** · 只做剪贴板预备 + 多步向导

## 设计哲学(2026-05-17 重写)

我们 **不跟小红书 DOM 拼力气**。

小红书 React SPA 每周都在变,做 DOM 自动填表是无底洞。**v1.0.0 → v2.0.0 都失败了**(实测连切 tab 都做不到)。

**这个扩展不点任何小红书的 DOM**。它只做 3 件事:
1. 跳转小红书发布页(`chrome.tabs.create`)
2. 触发 Finder 打开打包目录(让你方便拖文件)
3. 在右下角弹一个多步向导 panel · 每步把要粘的内容写到剪贴板

**你做 3 件事**:
1. 切 tab(自己点上面那 4 个 tab — 上传视频 / 上传图文 / 写长文 / 发播客)
2. 拖文件(从 Finder 拖到浏览器)
3. ⌘V 粘贴(标题、正文、话题已经预备好)

**收益**:单条发布从 5-10 分钟降到 1-2 分钟。小红书改 DOM 也不会让扩展坏。**永远不会自动点「发布」按钮**(合规红线)。

## 流程

### 视频路径(short_video / long_video)· 7 步向导

```
[1/7] 📍 切到「上传视频」tab(自己点)
[2/7] 📂 拖入 short.mp4(Finder 已打开)
[3/7] 🖼 拖入 cover.png 到「自定义封面」位置(可跳)
[4/7] 📋 标题已写剪贴板 → ⌘V 粘贴
[5/7] 📋 正文+话题已写剪贴板 → ⌘V 粘贴
[6/7] ✅ 选 AIGC 内容类型声明(下拉里选 AI 创作/辅助)
[7/7] 🚀 检查 + 点小红书底部「发布」
```

### 图文路径(image_cards / image_ai)· 6 步

```
[1/6] 📍 切到「上传图文」tab
[2/6] 📂 拖入 cover.png + page-N.png(一次多选拖入)
[3/6] 📋 标题 → ⌘V
[4/6] 📋 正文+话题 → ⌘V
[5/6] ✅ 选 AIGC
[6/6] 🚀 发布
```

### 长文路径(text)· 4 步(只第一步页)

```
[1/4] 📍 切到「写长文」tab
[2/4] 📋 标题 → ⌘V(顶部输入框)
[3/4] 📋 正文 → ⌘V(下方编辑器)
[4/4] 🚀 点「一键排版」进入下一步(话题/AIGC/发布在那里 · 用户手工)
```

## 架构

```
chrome-extension/
├── manifest.json            # v3.0.0 · content_scripts.js 仅 2 个文件
├── background.js            # 跟 v3 IPC + chrome.storage(不变)
├── popup.html / popup.js    # 选 post + 大按钮(微调文案)
├── content.js               # 主入口 · 选 3 套步骤 · 调 showGuide
└── adapters/
    └── common.js            # 核心 · window.__xhs 命名空间 · showGuide / writeClipboard / sleep
```

**对比 v2.0.0**:删了 3 个 adapter 文件(video / image / longform),common.js 从 488 行瘦身到 ~280 行,**没有任何 DOM selector 代码**。

## 安装步骤

### 1. 加载扩展

1. Chrome 地址栏:`chrome://extensions`
2. 右上角打开「开发者模式」
3. 点「加载已解压的扩展程序」· 选 `/Users/weiqi/xiaohongshu/system-v3/chrome-extension/`
4. 工具栏出现「小红书助手」图标(可能要点 puzzle 钉住)
5. **重要**:从 v2 升级请点 🔄 刷新 · 版本应为 **v3.0.0**

### 2. 启动 v3 系统

```bash
cd /Users/weiqi/xiaohongshu/system-v3
nohup npm run dev -- -p 3003 > /tmp/xhs-v3-dev.log 2>&1 &
```

### 3. 登录小红书

浏览器手动登录 https://creator.xiaohongshu.com

## 使用流程

1. v3 chat 把 post 做到 `status=draft` 或更晚
2. 右侧预览栏点「📤 自动填表(Chrome 扩展)· 推荐」
3. 后端调 `prepareExtensionPublish`:
   - 跑 `buildPackage`(确保 outputDir 是最新的 publish.md / cover.png / 视频 / 图片)
   - 触发 Finder 打开 `XHS_POSTS_DIR/post-N/`
4. 前端 alert 引导你点扩展图标
5. 扩展 popup 选 post + 点「准备发布材料 + 跳转小红书」
6. 新 tab 跳转 `creator.xiaohongshu.com/publish/publish`
7. **右下角浮动 panel 弹出** · 跟着多步向导:
   - 每步 [✅ 下一步] · 标题/正文自动写剪贴板
   - 可选 [跳过] · 不强制每步都做
   - 右上角 [↻] 重置向导
8. 第 7 步 / 6 步 / 4 步(看 contentForm)走完 → 你点小红书「发布」
9. 回 v3 跟 agent 说「已发布」→ metrics 同步

## 调试

**Panel 不出现?**
- F12 console 找 `[小红书助手] content script loaded · v3.0.0`
- 找 `[小红书助手] payload 就绪 · postId=...`
- 没看到 = popup 没正确写 storage · 重做 popup 流程

**剪贴板没写进?**
- macOS 安全要求 user gesture · 必须点 [✅ 下一步] 按钮触发(不能自动调)
- v3.0.0 设计上每步进入时(用户点[下一步]时)写剪贴板,符合 gesture 要求
- 检查 console `[小红书助手] writeClipboard 失败:...` 错误

**向导被刷新页面冲掉?**
- 当前 step 存 `chrome.storage.local['xhs-guide-step-<postId>']` · 刷新自动恢复
- 想完全重置 · panel 右上角点 [↻]

## 风控注意事项

| 做这些 | 风险 |
|---|---|
| ✅ 单账号 + 日发 ≤ 2 + 最后人工点 | < 5% 封号 |
| ✅ 装本扩展 + 日发 ≤ 3 + 最后人工点 | < 5%(v3.0.0 不点 DOM · 比 v1/v2 更安全) |
| ❌ 多账号轮发 | Canvas 指纹一锅端 |

## 不支持

- ❌ 自动点「发布」按钮(红线)
- ❌ 自动切 tab / 自动填字段 / 自动选 AIGC(v3.0.0 设计哲学 · 不点 DOM)
- ❌ 自动上传视频(让用户从 Finder 拖)
- ❌ 长文「一键排版」二级页指引(用户手工)
- ❌ 发播客 tab
- ❌ Windows / Linux(macOS 专用 · Finder reveal 不跨平台)

## 版本历史

- **v3.0.0 (2026-05-17)** · **设计哲学转向** · 极简剪贴板助手 · 不点 DOM · 多步向导 panel · 单条发布 1-2 分钟
- v2.0.0 (2026-05-17) · 4 tab adapter 架构 · **实测失败**(连切 tab 都做不到)· 已 archive
- v1.0.0 - v1.0.3 (2026-05-16/17) · 单流程盲填 · 失败
