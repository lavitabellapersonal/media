# 声音克隆 + TTS 配音流程文档

> 2026-05-16 v1 短视频升级 · Minimax 声音克隆 + 短/长视频自动配音

## 总览

完整链路:

```
[ 一次性配置 ]
用户去 /settings/accounts → 「🎙️ 声音克隆」section
  ↓
浏览器 MediaRecorder 录 30s-1min 普通话朗读
  或 拖入 mp3/wav 文件
  ↓
点 [🚀 开始克隆] → 后端 accounts.uploadVoiceSample → Minimax 拿 fileId
  ↓                                ↓
                            accounts.cloneVoice → Minimax 出 voice_id
  ↓
落 Account.minimaxVoiceId / Label / ClonedAt
  ↓
输入文本 → 点 [▶ 试听] → accounts.testTTS → 浏览器播放 base64 mp3

[ 后续创作短视频 / 长视频时 ]
v3 chat · contentForm=short_video / long_video
  ↓
generateScript(读 post.theme · 默认 INS 清新 #FAFAFA)
  ↓
askUserToConfirm(confirm_visual_script)
  ↓ 用户确认
generateVoiceForVideo({ postId })
  ↓
读 account.minimaxVoiceId + post.body 前 1500 字
  ↓
Minimax TTS · 落 public/audio/{postId}/narration.mp3
  ↓
更新 post.voiceNarrationUrl
  ↓
renderShortVideoHyperframes / renderLongVideoRemotion
  ↓
[ short_video ] hyperframes 出无音 MP4 → ffmpeg 合成 MP4 + MP3 → 终版
[ long_video ] Remotion VideoProps.cover.audioSrc 已填 · 原生支持
  ↓
askUserToConfirm(confirm_content) · 用户看带配音 MP4
```

## 配置 Minimax API Key

1. 申请 https://platform.minimax.io · 实名认证
2. 复制 API Key
3. 在 v3 项目 `.env` 加:
   ```
   MINIMAX_API_KEY=mxa_your_real_key_here
   ```
4. 重启 dev:`npm run dev -- -p 3003`

## UI 路径

### 录制 + 克隆

进 `http://localhost:3003/settings/accounts` → 看到「🎙️ 声音克隆」section

**录音**:
- 点 [🔴 开始录音] → 浏览器请权限 → 朗读 30 秒-1 分钟普通话
- 推荐文本:小红书一段你常发的话题(自然口语 · 别背"测试 1 2 3")
- 点 [⏹ 停止录音] → 出现 audio 播放条
- 试听确认效果 OK

**或上传文件**:点 [📁 上传 mp3/wav] → 选 30s-5min 的录音

**克隆**:
- 输入标签(如「奇哥的声音」)
- 点 [🚀 开始克隆]
- 等 5-15s · 状态:`⏳ 上传中 → 🧬 克隆中 → ✓ 已克隆`

### 试听

克隆成功后 UI 展开「🔊 试听克隆音」:
- 输入测试文本(2-200 字 · 默认 "你好,今天和大家聊聊职场 AI 提效")
- 点 [▶ 试听]
- 3-8s 后浏览器播放 base64 mp3

### 删除重克隆

点 [🗑 删除克隆] → 清本地三字段(Minimax 那边 voice_id 不会主动删)→ 回到录音状态

## 创作时自动调用

进 v3 chat · 跟 agent 说 "做一个短视频,主题 AI 写周报":

1. agent 走 short_video 路径 · `generateShortScript`
2. agent 调 `askUserToConfirm(confirm_visual_script)` 让你确认 4 帧脚本
3. 你 OK 后 · **agent 调 `generateVoiceForVideo({postId})`**
   - 用 post.body 前 1500 字 + 你的 voice_id 调 Minimax TTS
   - 落 `public/audio/{postId}/narration.mp3` · 更新 `post.voiceNarrationUrl`
4. agent 调 `renderShortVideoHyperframes({postId})`
   - hyperframes 出无音 MP4(浅灰背景 INS 清新)
   - **ffmpeg 自动合成 MP4 + MP3** · 输出带配音版
5. 你看到带你声音配音的短视频成品

## 如果没装声音

agent 在 Step 4.5 调 `generateVoiceForVideo` 失败时(`errorKind='NO_VOICE_ID'`):
- 告诉你"账号还没克隆声音,先去 /settings/accounts 「🎙️ 声音克隆」"
- 询问你是先去配,还是跳过配音直接出无声视频

## 文件路径约定

- 声音样本(上传过程):不存,直接发给 Minimax 拿 fileId
- 克隆 voice_id:存 `Account.minimaxVoiceId`
- 试听音频:base64 → 浏览器播 · 不落盘
- 配音 mp3:`public/audio/{postId}/narration.mp3` · 相对 URL `/audio/{postId}/narration.mp3`
- 带音 MP4:`public/video/{postId}/short.mp4` 或 `long.mp4`(覆盖原无音版)

## 安全 / 隐私

- 声音样本只传 Minimax · 不落 v3 本地
- voice_id 只是引用 · Minimax 那边保留
- 删除克隆只清本地字段 · 想真正删 Minimax 那边的数据要去 Minimax 后台

## 风险 / 限制

| 风险 | 缓解 |
|---|---|
| MINIMAX_API_KEY 没配 | tRPC 调用前 check · 报清晰错误 |
| 文本太长(> 5000 字)| Minimax 限制 · v3 默认截 1500 字 |
| TTS 慢(20-60s)| hd 模式 5-15s · turbo 模式 2-5s · 默认试听用 turbo |
| 录音太短(< 10s)| 上传时 check · 拒绝 < 10KB 的样本 |
| 录音太大(> 20MB)| 上传时 check · 拒绝 > 20MB |
| ffmpeg 没装 | hyperframes 渲染时 fallback 输出无音 MP4 · log warning |
| 文本字数过多 | 默认 1500 字 · 后续 Phase 2 加 LLM 分段 |

## 短视频背景配色(2026-05-16 v1 改造)

之前硬写 `#FF2442` 大红 → 现在跟 post.theme 联动,默认 INS 清新 `#FAFAFA`(浅灰)。

推荐 theme(在 ChatPreview 切):
- `ins-clean` · 浅灰 #FAFAFA · **默认**
- `ios-note` · 纯白 #FFFFFF
- `pastel-soft` · 浅粉 #FFF0F5
- `warm-minimal` · 浅米 · 暖色系
- 其他 38 个 THEME_COLORS 都可用

## 工程文件

| 文件 | 用途 |
|---|---|
| `lib/minimax.ts` | Minimax HTTP client(uploadVoiceSample / cloneVoice / textToSpeech)|
| `lib/templates.ts:getVideoBackgroundByTheme` | post.theme → bgColor/textColor/accentColor |
| `src/server/api/routers/accounts.ts` | 5 个 tRPC route(upload / clone / delete / testTTS / getState)|
| `components/settings/VoiceCloneSection.tsx` | UI · 录音 + 克隆 + 试听 |
| `src/agents/tools/video-short.ts:generateVoiceForVideo` | agent tool |
| `lib/video/hyperframes.ts` | 渲染 + ffmpeg 合成 |
| `src/agents/tools/video-long.ts` | 给 Remotion VideoProps.cover.audioSrc 填值 |

## 调试 tips

- 看后端 log:`tail -f /tmp/xhs-v3-dev.log | grep -iE "minimax|tts|hyperframes"`
- 看 ffmpeg 合成是否成功:`ls -la public/video/{postId}/` 应该有 short.mp4
- 看 TTS 文件:`ls -la public/audio/{postId}/` 应该有 narration.mp3
- 浏览器试听:UI 的 [试听] 按钮直接走 base64 · 不依赖文件
- Minimax 错误码:看 `https://platform.minimax.io/docs/api-reference/error_code`
