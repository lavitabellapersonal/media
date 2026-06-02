'use client';

// 智能创作 chat 的实时预览面板
// 复刻 v2 chat ChatPreview 的设计:作品(Post)状态实时同步显示

import { useState, useEffect, useRef } from 'react';
import { trpc } from '@/lib/trpc';
import { toast } from '@/lib/toast';
import { CardCarousel } from '@/components/CardCarousel';
import type { CardData, ThemeId } from '@/lib/types';
import { SKELETON_LABELS } from '@/lib/types'; // 2026-06-02 · 骨架英文值翻中文显示
import { THEME_LABELS, THEME_ORDER } from '@/lib/templates';
// 2026-05-27 hotfix R · accountToBrand 改从 @/lib/brand 引(server-safe),
// 避免 Next.js 16 RSC 在 SSR 阶段调 'use client' module 函数报错
import { BrandProvider } from '@/lib/brand-context';
import { accountToBrand } from '@/lib/brand';
import { ScenePlanner } from '@/components/chat/ScenePlanner';
import type { ScenePlanItem } from '@/lib/image2/scene-prompts';
import { BodyQualityPanel } from '@/components/chat/BodyQualityPanel';

const STEP_LABEL_SHORT: Record<string, string> = {
  brief: '🎯 选题',
  mediaType: '🧭 类型',
  generate: '✨ 生成',
  media: '🎨 媒体',
  publish: '🚀 发布',
  review: '📊 复盘',
};

// 4 种内容形式的显示标签(顶部 header 用)· 2026-05-19 v8 · 合并短/长视频
const CONTENT_FORM_LABEL: Record<string, string> = {
  text: '📝 纯文字',
  image_cards: '📷 文+图卡',
  image_ai: '🎨 文+AI 图',
  video: '🎬 视频',
  // legacy(老 post 显示)
  short_video: '🎬 短视频',
  long_video: '🎥 长视频',
};

type ContentForm =
  | 'text'
  | 'image_cards'
  | 'image_ai'
  | 'video'
  // legacy 老 post 兼容
  | 'short_video'
  | 'long_video';

type VideoTypeLite =
  | 'classic_text_overlay'
  | 'ppt_diagram'
  | 'screen_demo'
  | 'tools_list';

/** 2026-05-19 v8 · 判断"是视频形式"(兼容 video + legacy) */
function isVideoForm(cf: string | null | undefined): boolean {
  return cf === 'video' || cf === 'short_video' || cf === 'long_video';
}

/** 2026-05-27 hotfix U · 用 post.updatedAt 做 cache-bust,防浏览器复用旧视频/图片
 *  当 agent 重新渲染视频或换封面时 post.updatedAt 会更新, query string 跟着变
 *  浏览器无法 cache hit → 强制重新拉新资源
 */
function withCacheBust(
  url: string | null | undefined,
  version: Date | string | null | undefined,
): string {
  if (!url) return '';
  const v = version ? new Date(version).getTime() : Date.now();
  const u = url.startsWith('/') || url.startsWith('http') ? url : `/${url}`;
  return `${u}${u.includes('?') ? '&' : '?'}v=${v}`;
}

/** 2026-05-19 v8 · 推断 videoType(老 post 没 videoType 字段,按 contentForm 推) */
function getVideoType(
  cf: string | null | undefined,
  vt: VideoTypeLite | string | null | undefined,
): VideoTypeLite | null {
  if (vt && typeof vt === 'string') return vt as VideoTypeLite;
  if (cf === 'short_video') return 'classic_text_overlay';
  if (cf === 'long_video') return 'tools_list';
  return null;
}

/** 安全解析 post.scenePlan JSON 字段为数组 */
function readScenePlan(raw: unknown): ScenePlanItem[] {
  if (!raw || !Array.isArray(raw)) return [];
  return raw as ScenePlanItem[];
}
function getScenePlanCount(raw: unknown): number {
  return readScenePlan(raw).length;
}

export function ChatPreview({ sessionId }: { sessionId: string }) {
  const utils = trpc.useUtils();
  const [zoomedCardIdx, setZoomedCardIdx] = useState<number | null>(null);
  // 2026-06-02 信息架构重排:
  //  - briefOpenOverride: 选题骨架折叠态。null = 跟随 stage 默认(选题阶段展开/出正文后折叠);
  //    用户手动点过之后才固定为 true/false,避免和 stage 默认打架
  //  - bodyExpanded: 正文块「展开全文/收起」(长正文默认折叠,不挤面板)
  const [briefOpenOverride, setBriefOpenOverride] = useState<boolean | null>(null);
  const [bodyExpanded, setBodyExpanded] = useState(false);

  const sessQ = trpc.agentChat.getSession.useQuery(
    { id: sessionId },
    {
      // 2026-05-29 rev1 · 轮询门控:只在 agent running 时轮询(预览面板空闲不打 DB)
      // running 时图卡/视频在变需要刷新;done/paused 后定格,post.updatedAt effect 也不再需要
      refetchInterval: (q) =>
        (q.state.data as { session?: { status?: string } } | undefined)?.session
          ?.status === 'running'
          ? 1500
          : false,
    },
  );

  // 2026-05-27 hotfix U · post.updatedAt 变化时立即 invalidate, 让子组件吃到新数据
  //   (轮询 1.5s 拉到新 updatedAt → 此 effect 触发 → invalidate → 各子组件 src cache-bust 跟着变)
  const lastUpdatedAtRef = useRef<string | null>(null);
  useEffect(() => {
    const ts = sessQ.data?.session?.post?.updatedAt;
    const tsStr = ts ? new Date(ts).toISOString() : null;
    if (tsStr && tsStr !== lastUpdatedAtRef.current) {
      lastUpdatedAtRef.current = tsStr;
      void utils.agentChat.getSession.invalidate({ id: sessionId });
    }
  }, [sessQ.data?.session?.post?.updatedAt, sessionId, utils]);

  // 2026-05-25 hotfix H1 · 拿当前 account 给图卡签名档动态化用
  const currentAccountQ = trpc.accounts.getCurrent.useQuery(undefined, {
    staleTime: 60_000,
  });
  const brand = accountToBrand(currentAccountQ.data ?? null);
  // 切换图卡主题:用户在 preview 里 dropdown 选,即时刷新 CardCarousel
  const updateThemeM = trpc.posts.update.useMutation({
    onSuccess: () => {
      void utils.agentChat.getSession.invalidate({ id: sessionId });
    },
  });
  // 切换作品形式(contentForm 5 种):点 chip 切换
  const setMetaM = trpc.agentChat.setSessionMeta.useMutation({
    onSuccess: () => {
      void utils.agentChat.getSession.invalidate({ id: sessionId });
    },
  });

  if (sessQ.isLoading) {
    return (
      <aside style={paneStyle}>
        <div style={{ padding: 24, color: '#94a3b8', fontSize: 12 }}>加载中...</div>
      </aside>
    );
  }

  const session = sessQ.data?.session;
  const post = sessQ.data?.session?.post;
  if (!session || !post) {
    return (
      <aside style={paneStyle}>
        <div style={{ padding: 24, color: '#94a3b8', fontSize: 12 }}>
          会话数据加载失败
        </div>
      </aside>
    );
  }

  const step = session.currentStep;
  const meta = (session.meta as Record<string, unknown> | null) ?? {};
  const stepLabel = STEP_LABEL_SHORT[step] ?? step;
  const pausedKind = (session.pausedQuestion as { kind?: string } | null)?.kind;
  // 当 agent 暂停在 confirm_body 时自动展开质检面板;其他时候用户手动展开
  const autoShowQuality = pausedKind === 'confirm_body';

  // 根据 post 实际数据推导 stage(不依赖 session.currentStep,因为那个不可靠)
  // - empty:  没标题没正文没 brief → 刚开会话,在聊选题
  // - brief:  有 brief / title 但 body 为空 → 选题已选,等出大纲/正文
  // - draft:  有 body → 看完整作品
  // - done:   status=published → 发布完成,引导复盘
  const stage: 'empty' | 'brief' | 'draft' | 'done' =
    post.status === 'published'
      ? 'done'
      : (post.body?.length ?? 0) > 0
        ? 'draft'
        : post.title && post.title !== '未命名作品' && post.title !== '(尚未生成)'
          ? 'brief'
          : 'empty';

  // 选题骨架折叠默认:选题/空阶段展开(此刻它是主角),出正文后折叠(正文成主角);
  // 用户手动点过(briefOpenOverride 非 null)则尊重其选择
  const briefOpen = briefOpenOverride ?? (stage === 'empty' || stage === 'brief');

  return (
    <BrandProvider brand={brand}>
    <aside style={paneStyle}>
      {/* 顶部 header:类型 / step / status / 标题 集中展示 */}
      <div
        style={{
          padding: '18px 20px 14px',
          borderBottom: '1px solid #f3f4f6',
          background: '#fafafa',
        }}
      >
        <div
          style={{
            fontSize: 11,
            color: '#9ca3af',
            marginBottom: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span>{CONTENT_FORM_LABEL[post.contentForm] ?? post.contentForm}</span>
          <span>·</span>
          <span>当前 {stepLabel}</span>
          <span>·</span>
          <span style={{ color: post.status === 'published' ? '#10b981' : '#9ca3af' }}>
            {post.status}
          </span>
        </div>
        <div
          style={{
            fontSize: 17,
            fontWeight: 600,
            color: '#0f172a',
            lineHeight: 1.4,
            wordBreak: 'break-word',
          }}
        >
          {post.title || '(尚未生成)'}
        </div>

        {/* 作品形式切换:5 个 chip,跟当前 contentForm 状态同步 */}
        <ModeSwitcher
          contentForm={post.contentForm}
          disabled={setMetaM.isPending}
          onPick={(form) =>
            setMetaM.mutate({ sessionId, contentForm: form })
          }
        />
      </div>

      {/* 主滚动区:所有 section + 浮动 mini panel 都放这里,避免 chat-layout overflow:hidden 裁掉
          2026-05-15 修:之前三个 mini panel 在滚动区外,被 grid overflow:hidden 裁,看不全也滚不动 */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        {/* 📈 你的数据 mini panel · 选题/未发布阶段自动展开(让用户看历史数据找选题方向) */}
        <AccountDataMiniPanel defaultOpen={stage === 'empty' || stage === 'brief'} />

        {/* 下一步引导卡片 · 根据 stage 给不同 CTA */}
        <NextStepHint stage={stage} post={post} />

        {/* 注意:XhsTrendsMiniPanel 已经移到 ChatStream 顶部(2026-05-15 v2),
            因为它是"选题阶段辅助",跟对话流贴近;ChatPreview 只保留"作品预览"语义 */}

        {/* 选题骨架 · 2026-06-02 信息架构重排:从面板最底部提到这里当主角
            (选题阶段一眼可见,不再沉底);draft/done 默认折叠成可展开摘要,减轻"面板太长太杂" */}
        {post.brief && typeof post.brief === 'object' && (
          <div style={{ marginBottom: 16 }}>
            <button
              type="button"
              onClick={() => setBriefOpenOverride(!briefOpen)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                width: '100%',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 700,
                color: '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                marginBottom: briefOpen ? 6 : 0,
              }}
            >
              <span
                style={{
                  fontSize: 9,
                  display: 'inline-block',
                  transition: 'transform .15s',
                  transform: briefOpen ? 'rotate(90deg)' : 'none',
                }}
              >
                ▶
              </span>
              选题骨架(主题/角度/受众/要点)
            </button>
            {briefOpen && <BriefView brief={post.brief as Record<string, unknown>} />}
          </div>
        )}

        {/* image_ai · ScenePlanner(Stage B) — 列分镜 + 逐张生 + 单张重生 */}
        {post.contentForm === 'image_ai' && (
          <Section label={`AI 演示图 · ${getScenePlanCount(post.scenePlan)} 个分镜`}>
            <ScenePlanner
              postId={post.id}
              scenes={readScenePlan(post.scenePlan)}
              onChange={() => void utils.agentChat.getSession.invalidate({ id: sessionId })}
            />
          </Section>
        )}

        {/* 正文 · 仅在已有 body 或处于 brief/draft 阶段时显示(stage='empty' 时不显示空 section) */}
        {(post.body || stage === 'brief' || stage === 'draft' || stage === 'done') && (
          <Section label={`📄 正文 (${post.body?.length ?? 0} 字)`}>
            {post.body ? (
              <div>
                {/* 2026-06-02 重样式:像"文档"一样排版(大字号/松行距/近白底),
                    去掉原 maxHeight:560 嵌套小滚动窗;长正文默认折叠 + 渐隐 + 展开全文 */}
                <div
                  style={{
                    padding: 16,
                    background: '#ffffff',
                    borderRadius: 10,
                    fontSize: 14.5,
                    lineHeight: 1.85,
                    color: '#1f2937',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    border: '1px solid #eef0f2',
                    ...(bodyExpanded || post.body.length <= 360
                      ? {}
                      : {
                          maxHeight: 300,
                          overflow: 'hidden',
                          WebkitMaskImage:
                            'linear-gradient(180deg, #000 72%, transparent)',
                          maskImage: 'linear-gradient(180deg, #000 72%, transparent)',
                        }),
                  }}
                >
                  {post.body}
                </div>
                {post.body.length > 360 && (
                  <button
                    type="button"
                    onClick={() => setBodyExpanded((v) => !v)}
                    style={{
                      marginTop: 6,
                      background: 'none',
                      border: 'none',
                      color: '#3b82f6',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: '2px 0',
                    }}
                  >
                    {bodyExpanded ? '▴ 收起' : '▾ 展开全文'}
                  </button>
                )}
              </div>
            ) : (
              <div style={emptyStyle}>未生成 — 选题确定后 agent 会写正文</div>
            )}
          </Section>
        )}

        {/* 标签 · 跟正文同屏 — 用户反馈"tag 跟正文一起生成 + 一起看"
            2026-05-12 从原文末挪到正文紧邻位置 */}
        {post.tags?.length > 0 ? (
          <Section label={`🏷 标签 (${post.tags.length} 个)`}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {post.tags.map((t) => (
                <span
                  key={t}
                  style={{
                    fontSize: 12.5,
                    padding: '4px 11px',
                    background: '#fef3c7',
                    color: '#92400e',
                    borderRadius: 999,
                    fontWeight: 500,
                  }}
                >
                  #{t}
                </span>
              ))}
            </div>
          </Section>
        ) : post.body ? (
          <Section label="🏷 标签">
            <div style={emptyStyle}>未生成 — 跑 generatePost 会一起出 tags</div>
          </Section>
        ) : null}

        {/* 内容质检 · 违禁词 + critic 二合一 BodyQualityPanel
            自动展开:agent 暂停在 confirm_body 时
            手动展开:其他时候用户点 details 主动跑 */}
        {post.body && post.body.length > 50 && (
          <Section
            label={
              autoShowQuality
                ? '✅ 内容质检(agent 暂停等你拍板)'
                : '✅ 内容质检 · 可选'
            }
          >
            <details open={autoShowQuality}>
              <summary
                style={{
                  cursor: 'pointer',
                  fontSize: 12,
                  color: autoShowQuality ? '#0f172a' : '#9ca3af',
                  fontWeight: autoShowQuality ? 600 : 400,
                  marginBottom: 8,
                  userSelect: 'none',
                }}
              >
                {autoShowQuality
                  ? '🚦 自动跑了违禁词扫描 + critic 评分,看下要不要应用建议'
                  : '点击展开跑违禁词扫描 + critic 评分(约 5-15s)'}
              </summary>
              <BodyQualityPanel postId={post.id} sessionId={sessionId} />
            </details>
          </Section>
        )}

        {/* 2026-05-20 v9 P0.6 · 发布前 9 维度质量评分(scorePostForPublish 跑过后才有 qualityScore) */}
        {post.body && (post.qualityScore as { total?: number } | null)?.total !== undefined && (() => {
          const q = post.qualityScore as {
            total: number;
            grade: 'A' | 'B' | 'C' | 'D' | 'F';
            dimensions: Record<string, { score: number; reasons: string[] }>;
            topIssues: string[];
            topSuggestions: string[];
            scoredAt: string;
          };
          const isYellow = q.total < 70;
          const isGreen = q.total >= 85;
          return (
            <Section label={`🏆 发布前质量评分 · ${q.grade} 级 ${q.total}/100`}>
              <div
                style={{
                  padding: '12px',
                  background: isYellow ? '#fefce8' : isGreen ? '#f0fdf4' : '#f1f5f9',
                  border: `1px solid ${isYellow ? '#fde68a' : isGreen ? '#bbf7d0' : '#cbd5e1'}`,
                  borderRadius: 8,
                  fontSize: 12,
                  color: isYellow ? '#92400e' : isGreen ? '#15803d' : '#475569',
                }}
              >
                {isYellow && (
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>
                    ⚠️ 黄牌警告 · 总分 {q.total} &lt; 70 · 建议先改再发
                  </div>
                )}
                {isGreen && (
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>
                    ✨ A 级笔记 · 总分 {q.total} · 直接发
                  </div>
                )}
                {!isYellow && !isGreen && (
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>
                    ✅ B 级笔记 · 总分 {q.total} · 可发 · 有小改进空间
                  </div>
                )}
                {q.topIssues && q.topIssues.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>主要扣分:</div>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {q.topIssues.slice(0, 3).map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {q.topSuggestions && q.topSuggestions.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>修改建议:</div>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {q.topSuggestions.slice(0, 3).map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {q.dimensions && (
                  <details style={{ marginTop: 10 }}>
                    <summary style={{ cursor: 'pointer', fontSize: 11, color: '#6b7280' }}>
                      9 维度明细
                    </summary>
                    <table style={{ marginTop: 6, fontSize: 11, width: '100%' }}>
                      <tbody>
                        {Object.entries(q.dimensions).map(([k, v]) => (
                          <tr key={k}>
                            <td style={{ paddingRight: 10, color: '#6b7280' }}>{k}</td>
                            <td style={{ fontWeight: 600 }}>{v.score}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                )}
              </div>
            </Section>
          );
        })()}

        {/* image_cards · 图卡风格 + 图卡 + 放大 modal + 发布物料 */}
        {post.contentForm === 'image_cards' && (
          <>
            <Section label="图卡风格">
              <ThemePicker
                current={(post.theme as ThemeId) ?? 'warm-minimal'}
                onChange={(t) => updateThemeM.mutate({ id: post.id, theme: t })}
                isPending={updateThemeM.isPending}
              />
            </Section>

            <Section
              label={
                Array.isArray(post.cards) && (post.cards as unknown[]).length > 0
                  ? `图卡 (${(post.cards as unknown[]).length} 张) · 点图卡可放大`
                  : '图卡'
              }
            >
              {Array.isArray(post.cards) && (post.cards as unknown[]).length > 0 ? (
                <div
                  onClick={() => setZoomedCardIdx(0)}
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    padding: '4px 0 8px',
                    cursor: 'zoom-in',
                  }}
                  title="点击放大查看"
                >
                  <CardCarousel
                    cards={post.cards as unknown as CardData[]}
                    theme={(post.theme as ThemeId) ?? 'warm-minimal'}
                    displayWidth={420}
                  />
                </div>
              ) : (
                <div style={emptyStyle}>未生成</div>
              )}
            </Section>

            {zoomedCardIdx !== null && Array.isArray(post.cards) && (
              <ZoomModal
                cards={post.cards as unknown as CardData[]}
                theme={(post.theme as ThemeId) ?? 'warm-minimal'}
                initialIdx={zoomedCardIdx}
                onClose={() => setZoomedCardIdx(null)}
              />
            )}

          </>
        )}

        {/* image_ai 空状态已经在 ScenePlanner 里处理(scenes=[] 时提示让 agent 调 planVisualScenes) */}

        {/* 2026-05-19 v8 · 视频(4 种 videoType 统一分支 · 兼容 legacy short_video/long_video) */}
        {isVideoForm(post.contentForm) && (() => {
          const vt = getVideoType(post.contentForm, post.videoType as string | null | undefined);
          const engineLabel =
            vt === 'classic_text_overlay' ? '📰 经典视频(Hyperframes · 背景图+大字)'
              : vt === 'ppt_diagram' ? '📊 PPT 图解视频(Remotion · 模板)'
              : vt === 'screen_demo' ? '💻 系统演示视频(Hyperframes · 模拟界面)'
              : vt === 'tools_list' ? '🛠 工具盘点视频(Remotion · 卡片清单)'
              : '🎬 视频(等用户选 videoType)';
          return (
            <>
              <Section label={engineLabel}>
                <ShortVideoStatusView post={post} />
                {vt === null && (
                  <div style={{ marginTop: 6, fontSize: 11, color: '#a16207', background: '#fefce8', border: '1px solid #fde68a', padding: '6px 8px', borderRadius: 6 }}>
                    ⚠️ 还未选视频风格 · 等用户在 confirm_video_type 处选 4 种之一
                  </div>
                )}
                {vt === 'tools_list' && (
                  <div style={{ marginTop: 6, fontSize: 11, color: '#9ca3af', lineHeight: 1.5 }}>
                    工具盘点风 · Remotion 渲染 · 首次会下 Chrome Headless Shell(~150MB)
                  </div>
                )}
              </Section>
              {/* 配音 mp3 试听 · 4 种 videoType 共用 */}
              {post.voiceNarrationUrl && (
                <Section label={`📢 配音(Minimax TTS · ${post.voiceNarrationLen ? (post.voiceNarrationLen / 1000).toFixed(1) + 's' : ''})`}>
                  <VoiceNarrationView
                    url={post.voiceNarrationUrl}
                    lenMs={post.voiceNarrationLen}
                    generatedAt={post.voiceNarrationGeneratedAt as Date | string | null}
                  />
                </Section>
              )}
              {/* 脚本预览 · 按 videoType 显示不同视图 */}
              {(vt === 'classic_text_overlay' || vt === 'screen_demo') && (
                <Section label="脚本(LLM 出的帧列表)">
                  <ShortVideoScriptView videoProps={post.videoProps} />
                </Section>
              )}
              {vt === 'tools_list' && (
                <Section label="脚本预览(VideoProps)">
                  <LongVideoScriptView videoProps={post.videoProps} />
                </Section>
              )}
              {vt === 'ppt_diagram' && (
                <Section label="脚本预览(PPT slides)">
                  {/* PPT 预览组件 Stage 7 中新建 · 暂用 JSON 兜底 */}
                  <pre style={{ fontSize: 11, color: '#6b7280', whiteSpace: 'pre-wrap', maxHeight: 200, overflow: 'auto', background: '#f9fafb', padding: 8, borderRadius: 6 }}>
                    {JSON.stringify(post.videoProps, null, 2)?.slice(0, 800) ?? '(尚无脚本)'}
                  </pre>
                </Section>
              )}
            </>
          );
        })()}

        {/* text · 纯文字形式无需图卡/AI 图/视频,正文已经在通用 Section 渲染 */}
        {post.contentForm === 'text' && post.body && (
          <div
            style={{
              padding: '10px 12px',
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: 8,
              fontSize: 12,
              color: '#15803d',
              marginTop: 8,
            }}
          >
            ✓ 纯文字形式 · 不需要图卡/AI 图/视频,正文即为全部内容
          </div>
        )}

        {/* 标签 Section 已挪到正文旁(L188),这里不再重复 */}

        {/* 选题(brief)已于 2026-06-02 上移到 NextStepHint 之后当主角(可折叠),此处不再重复 */}

        {/* ============================================
            发布物料 · 通用区(2026-05-13 从 image_cards 分支挪出)
            按 contentForm 判断是否显示 + 显示什么提示
            ============================================ */}
        {publishReady(post) && (
          <>
            <Section label="📦 发布物料 · 打包下载">
              <PackageActions postId={post.id} contentForm={post.contentForm} />
            </Section>

            <Section label="🚀 一键直达 · 半自动发到小红书">
              <PublishActions postId={post.id} contentForm={post.contentForm} />
            </Section>
          </>
        )}
      </div>
    </aside>
    </BrandProvider>
  );
}

/** 判断 post 是否到了"可以打包下载"阶段
 *  按 contentForm 分支:
 *    image_cards → cards 有内容
 *    image_ai    → scenePlan 至少 1 张有 imageUrl(已生成)
 *    short/long_video → videoUrl 非空(已渲染)
 *    text        → body 有内容
 */
function publishReady(post: {
  contentForm: string;
  cards: unknown;
  imageUrls: string[];
  scenePlan: unknown;
  videoUrl: string | null;
  body: string;
}): boolean {
  if (post.contentForm === 'image_cards') {
    return Array.isArray(post.cards) && (post.cards as unknown[]).length > 0;
  }
  if (post.contentForm === 'image_ai') {
    // scenePlan 至少 1 张有 imageUrl,或 imageUrls 非空(兼容老数据)
    const scenes = Array.isArray(post.scenePlan) ? post.scenePlan : [];
    const hasSceneImage = scenes.some(
      (s) => s && typeof s === 'object' && (s as { imageUrl?: string }).imageUrl,
    );
    return hasSceneImage || (post.imageUrls?.length ?? 0) > 0;
  }
  if (isVideoForm(post.contentForm)) {
    return !!post.videoUrl;
  }
  if (post.contentForm === 'text') {
    return !!post.body && post.body.length > 50;
  }
  return false;
}

function BriefView({ brief }: { brief: Record<string, unknown> }) {
  const fields: Array<[string, string]> = [
    ['topic', '主题'],
    ['angle', '角度'],
    ['audience', '受众'],
    ['skeleton', '骨架'],
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {fields.map(([key, label]) => {
        const v = brief[key];
        if (!v || (typeof v === 'string' && !v.trim())) return null;
        return (
          <div key={key} style={{ fontSize: 12, lineHeight: 1.55 }}>
            <span style={{ color: '#9ca3af', marginRight: 6 }}>{label}</span>
            <span style={{ color: '#374151' }}>
              {key === 'skeleton' && typeof v === 'string'
                ? ((SKELETON_LABELS as Record<string, string>)[v] ?? v)
                : typeof v === 'string'
                  ? v
                  : JSON.stringify(v)}
            </span>
          </div>
        );
      })}
      {Array.isArray(brief.points) && brief.points.length > 0 && (
        <div style={{ fontSize: 12, lineHeight: 1.55 }}>
          <span style={{ color: '#9ca3af' }}>要点</span>
          <ul style={{ margin: '4px 0 0 0', paddingLeft: 20, color: '#374151' }}>
            {(brief.points as unknown[]).slice(0, 8).map((p, i) => (
              <li key={i}>{String(p)}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const STATUS_LABEL: Record<string, { text: string; color: string; bg: string }> = {
  idle: { text: '未渲染', color: '#64748b', bg: '#f1f5f9' },
  queued: { text: '排队中', color: '#92400e', bg: '#fef3c7' },
  rendering: { text: '渲染中…', color: '#1e40af', bg: '#dbeafe' },
  done: { text: '✓ 已渲染', color: '#065f46', bg: '#d1fae5' },
  failed: { text: '❌ 失败', color: '#991b1b', bg: '#fee2e2' },
};

function ShortVideoStatusView({
  post,
}: {
  post: {
    id: string;
    videoRenderStatus: string;
    videoUrl: string | null;
    videoDurationSec: number | null;
    videoRenderError: string | null;
    /** 2026-05-27 hotfix U · cache-bust 版本号 */
    updatedAt?: Date | string | null;
  };
}) {
  const s = STATUS_LABEL[post.videoRenderStatus] ?? STATUS_LABEL.idle;
  const isDone = post.videoRenderStatus === 'done' && post.videoUrl;
  return (
    <div>
      <div
        style={{
          display: 'inline-block',
          fontSize: 12,
          padding: '4px 10px',
          borderRadius: 999,
          background: s.bg,
          color: s.color,
          fontWeight: 600,
          marginBottom: 8,
        }}
      >
        {s.text}
        {post.videoDurationSec ? ` · ${post.videoDurationSec.toFixed(1)}s` : ''}
      </div>
      {post.videoRenderError && (
        <div
          style={{
            marginTop: 4,
            padding: 8,
            background: '#fef2f2',
            borderRadius: 6,
            fontSize: 11,
            color: '#991b1b',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {post.videoRenderError}
        </div>
      )}
      {isDone && (
        <div style={{ marginTop: 8 }}>
          <video
            src={withCacheBust(post.videoUrl, post.updatedAt)}
            controls
            style={{
              width: '100%',
              borderRadius: 8,
              background: '#000',
              maxHeight: 640,
            }}
          />
          <div style={{ marginTop: 6, display: 'flex', gap: 8 }}>
            <a
              href={withCacheBust(post.videoUrl, post.updatedAt)}
              download={`${post.id}-short.mp4`}
              style={{
                padding: '6px 12px',
                fontSize: 12,
                color: '#3b82f6',
                border: '1px solid #dbeafe',
                borderRadius: 6,
                textDecoration: 'none',
              }}
            >
              ⬇ 下载 MP4
            </a>
          </div>
        </div>
      )}
      {!isDone && post.videoRenderStatus === 'idle' && (
        <div style={emptyStyle}>
          还没生成 — 跟 agent 说「开始渲染短视频」触发(LLM 出脚本 + Hyperframes 渲染,1-3 分钟)
        </div>
      )}
    </div>
  );
}

/// 📢 配音 audio 试听组件 · 2026-05-16 v1 短视频升级
/// 给 ChatPreview 的 short_video / long_video section 用,展示 post.voiceNarrationUrl
function VoiceNarrationView({
  url,
  lenMs,
  generatedAt,
}: {
  url: string;
  lenMs: number | null | undefined;
  generatedAt: Date | string | null | undefined;
}) {
  return (
    <div
      style={{
        padding: '10px 12px',
        background: '#ecfdf5',
        border: '1px solid #a7f3d0',
        borderRadius: 8,
        fontSize: 12,
        color: '#065f46',
        lineHeight: 1.6,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{ fontWeight: 600 }}>✓ 已生成配音</span>
        {lenMs && (
          <span style={{ color: '#047857', fontSize: 11 }}>
            · {(lenMs / 1000).toFixed(1)}s
          </span>
        )}
        {generatedAt && (
          <span style={{ color: '#047857', fontSize: 11 }}>
            · {typeof generatedAt === 'string' ? new Date(generatedAt).toLocaleString('zh-CN', { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' }) : generatedAt.toLocaleString('zh-CN', { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
          </span>
        )}
      </div>
      <audio
        controls
        src={withCacheBust(url, generatedAt)}
        style={{ width: '100%', height: 32 }}
      />
      <div style={{ marginTop: 6, fontSize: 11, color: '#047857' }}>
        💡 渲染视频时会自动 ffmpeg 合成 MP4 + 这段配音
      </div>
    </div>
  );
}

function ShortVideoScriptView({ videoProps }: { videoProps: unknown }) {
  const props = (videoProps as { shortScript?: { frames?: Array<{
    duration: number; bigText: string; smallText?: string; animation?: string;
  }>; title?: string } } | null) ?? null;
  const frames = props?.shortScript?.frames;
  if (!frames || frames.length === 0) {
    return <div style={emptyStyle}>脚本未生成 — agent 调 generateShortScript 后才会有</div>;
  }
  const total = frames.reduce((s, f) => s + (f.duration || 0), 0);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ fontSize: 11, color: '#9ca3af' }}>
        {frames.length} 帧 · 总 {total}s
      </div>
      {frames.map((f, i) => (
        <div
          key={i}
          style={{
            padding: '8px 10px',
            background: '#f8fafc',
            borderRadius: 6,
            fontSize: 12,
            lineHeight: 1.5,
          }}
        >
          <div style={{ color: '#9ca3af', fontSize: 11 }}>
            #{i + 1} · {f.duration}s · {f.animation || 'fade_scale'}
          </div>
          <div style={{ fontWeight: 600, color: '#0f172a' }}>{f.bigText}</div>
          {f.smallText && (
            <div style={{ color: '#475569', fontSize: 11, marginTop: 2 }}>{f.smallText}</div>
          )}
        </div>
      ))}
    </div>
  );
}

function LongVideoScriptView({ videoProps }: { videoProps: unknown }) {
  const props = videoProps as {
    title?: string;
    subtitle?: string;
    cover?: { durationInSeconds?: number; captions?: Array<{ text?: string }> };
    tools?: Array<{
      name?: string;
      tagline?: string;
      scene?: string;
      durationInSeconds?: number;
      captions?: Array<{ text?: string; start?: number; end?: number }>;
    }>;
  } | null;
  if (!props || !props.tools || props.tools.length === 0) {
    return <div style={emptyStyle}>脚本未生成 — agent 调 generateLongScript 后才会有</div>;
  }
  const coverDur = Number(props.cover?.durationInSeconds) || 0;
  const totalDur = coverDur + props.tools.reduce((s, t) => s + (Number(t.durationInSeconds) || 0), 0);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ fontSize: 11, color: '#9ca3af' }}>
        {props.tools.length} 个工具卡片 · 总 {totalDur}s
      </div>
      <div style={{ padding: '8px 10px', background: '#fef3c7', borderRadius: 6, fontSize: 12 }}>
        <div style={{ color: '#92400e', fontSize: 11 }}>封面 · {coverDur}s</div>
        <div style={{ fontWeight: 600 }}>{props.title || '(无标题)'}</div>
        <div style={{ color: '#475569', fontSize: 11 }}>{props.subtitle || ''}</div>
      </div>
      {props.tools.map((t, i) => (
        <div
          key={i}
          style={{
            padding: '8px 10px',
            background: '#f8fafc',
            borderRadius: 6,
            fontSize: 12,
            lineHeight: 1.5,
          }}
        >
          <div style={{ color: '#9ca3af', fontSize: 11 }}>
            工具 #{i + 1} · {t.durationInSeconds}s · {t.captions?.length ?? 0} 字幕
          </div>
          <div style={{ fontWeight: 600, color: '#0f172a' }}>{t.name}</div>
          {t.tagline && (
            <div style={{ color: '#475569', fontSize: 11, marginTop: 2 }}>{t.tagline}</div>
          )}
          {t.scene && (
            <div style={{ color: '#94a3b8', fontSize: 11, marginTop: 1 }}>{t.scene}</div>
          )}
        </div>
      ))}
    </div>
  );
}

function VideoRenderStatusView({
  post,
}: {
  post: {
    id: string;
    videoRenderStatus: string;
    videoUrl: string | null;
    videoDurationSec: number | null;
    videoRenderError: string | null;
    /** 2026-05-27 hotfix U · cache-bust 版本号 */
    updatedAt?: Date | string | null;
  };
}) {
  const s = STATUS_LABEL[post.videoRenderStatus] ?? STATUS_LABEL.idle;
  const isDone = post.videoRenderStatus === 'done' && post.videoUrl;
  return (
    <div>
      <div
        style={{
          display: 'inline-block',
          fontSize: 12,
          padding: '4px 10px',
          borderRadius: 999,
          background: s.bg,
          color: s.color,
          fontWeight: 600,
          marginBottom: 8,
        }}
      >
        {s.text}
        {post.videoDurationSec ? ` · ${post.videoDurationSec.toFixed(1)}s` : ''}
      </div>
      {post.videoRenderError && (
        <div
          style={{
            marginTop: 4,
            padding: 8,
            background: '#fef2f2',
            borderRadius: 6,
            fontSize: 11,
            color: '#991b1b',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {post.videoRenderError}
        </div>
      )}
      {isDone && (
        <div style={{ marginTop: 8 }}>
          <video
            src={withCacheBust(`/api/videos/${post.id}`, post.updatedAt)}
            controls
            style={{
              width: '100%',
              borderRadius: 8,
              background: '#000',
              maxHeight: 480,
            }}
          />
          <a
            href={withCacheBust(`/api/videos/${post.id}`, post.updatedAt)}
            download={`${post.id}.mp4`}
            style={{
              display: 'inline-block',
              marginTop: 8,
              padding: '6px 12px',
              fontSize: 12,
              color: '#3b82f6',
              border: '1px solid #dbeafe',
              borderRadius: 6,
              textDecoration: 'none',
            }}
          >
            ⬇ 下载 mp4
          </a>
        </div>
      )}
    </div>
  );
}

function CoverGalleryView({ postId }: { postId: string }) {
  // 直接尝试加载 3 个 palette 的封面 PNG;onError 时隐藏
  const palettes = ['warm', 'dark', 'gradient'] as const;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
      {palettes.map((p) => (
        <CoverThumb key={p} src={`/covers/${postId}-${p}.png`} label={p} />
      ))}
    </div>
  );
}

function CoverThumb({ src, label }: { src: string; label: string }) {
  const [zoomed, setZoomed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  // Esc 关闭放大(跟 ScenePlanner.SceneCard 同模式)
  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomed(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomed]);

  // 图加载失败 → 整个 thumb 隐藏(跟旧逻辑兼容)
  if (imgFailed) return null;

  return (
    <>
      <div
        onClick={() => setZoomed(true)}
        title={`点击放大「${label}」`}
        style={{ textDecoration: 'none', cursor: 'zoom-in' }}
        role="button"
      >
        <div
          style={{
            background: '#f1f5f9',
            borderRadius: 6,
            aspectRatio: '3 / 4',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <img
            src={src}
            alt={label}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={() => setImgFailed(true)}
          />
        </div>
        <div style={{ fontSize: 10, color: '#64748b', textAlign: 'center', marginTop: 2 }}>
          {label}
        </div>
      </div>

      {/* ZoomModal · 点空白 / Esc / × 三种关法 */}
      {zoomed && (
        <div
          onClick={() => setZoomed(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.85)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            cursor: 'zoom-out',
          }}
          role="button"
          aria-label="点击或按 Esc 关闭"
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              setZoomed(false);
            }}
            title="关闭(Esc)"
            style={{
              position: 'fixed',
              top: 20,
              right: 24,
              width: 40,
              height: 40,
              border: 'none',
              background: '#fff',
              borderRadius: '50%',
              fontSize: 20,
              fontWeight: 700,
              cursor: 'pointer',
              color: '#374151',
              zIndex: 1001,
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            }}
          >
            ×
          </button>
          <img
            src={src}
            alt={label}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '92vw',
              maxHeight: '88vh',
              objectFit: 'contain',
              borderRadius: 8,
              boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
              cursor: 'default',
            }}
          />
          <div
            style={{
              position: 'fixed',
              bottom: 24,
              left: 0,
              right: 0,
              textAlign: 'center',
              color: '#cbd5e1',
              fontSize: 12,
            }}
          >
            {label} · 点空白 · Esc · 右上 × 都能关闭
          </div>
        </div>
      )}
    </>
  );
}

function PublishPackageView({ postId }: { postId: string }) {
  return (
    <div>
      <a
        href={`/api/publish-packages/${postId}`}
        download={`${postId}.zip`}
        style={{
          display: 'inline-block',
          padding: '8px 14px',
          fontSize: 13,
          background: '#FF2442',
          color: 'white',
          borderRadius: 6,
          textDecoration: 'none',
          fontWeight: 600,
        }}
      >
        ⬇ 下载 zip 发布包
      </a>
      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 6 }}>
        包含视频/封面/标题/正文/标签。在 chat 里说「打包」让 agent 生成。zip 不存在时下载会 404。
      </div>
    </div>
  );
}

function ModeSwitcher({
  contentForm,
  disabled,
  onPick,
}: {
  contentForm: ContentForm;
  disabled: boolean;
  onPick: (form: ContentForm) => void;
}) {
  // 2026-05-19 v8 · 4 种 contentForm chip(合并短/长视频为 video)
  // 老 post 如果 contentForm 还是 short_video/long_video,默认仍然命中 video chip(active)
  const chips: Array<{
    key: ContentForm;
    label: string;
    todoLabel?: string;
  }> = [
    { key: 'text', label: '📝 纯文' },
    { key: 'image_cards', label: '📷 图卡' },
    { key: 'image_ai', label: '🎨 AI 图', todoLabel: 'Stage B 重做中' },
    { key: 'video', label: '🎬 视频', todoLabel: '4 风格' },
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 12,
      }}
    >
      {chips.map((c) => {
        // 老 post 的 short_video/long_video 等价于新 video chip
        const active =
          contentForm === c.key ||
          (c.key === 'video' && isVideoForm(contentForm));
        const isWip = !!c.todoLabel && c.key !== 'image_ai';
        return (
          <button
            key={c.key}
            onClick={() => onPick(c.key)}
            disabled={disabled || active}
            style={{
              padding: '5px 10px',
              fontSize: 12,
              fontWeight: active ? 600 : 400,
              border: `1px solid ${active ? '#0f172a' : isWip ? '#fde68a' : '#e5e7eb'}`,
              background: active ? '#0f172a' : isWip ? '#fffbeb' : '#ffffff',
              color: active ? '#ffffff' : isWip ? '#92400e' : '#374151',
              borderRadius: 999,
              cursor: disabled || active ? 'default' : 'pointer',
              fontFamily: 'inherit',
              transition: 'all 0.12s',
            }}
            title={
              active
                ? '当前形式'
                : c.todoLabel
                ? `${c.label}(${c.todoLabel} 待接通,当前会降级到图卡)`
                : `切换到 ${c.label}`
            }
          >
            {c.label}
          </button>
        );
      })}
    </div>
  );
}

function PublishActions({ postId, contentForm }: { postId: string; contentForm: string }) {
  // 一键直达半自动发布 — 把发布流程从 8 步压到 4 步
  // 1. [一键直达] → 打开 Finder + 打开 creator.xiaohongshu.com + 自动复制 title
  // 2/3/4. 3 个小复制按钮(标题/正文/标签),用户切到网页粘贴
  // 2026-05-16 v1:多加 [📤 自动填表(扩展)] 按钮 — 装了 Chrome 扩展后一键填好所有,你点最后发布

  const stageM = trpc.publish.stagePublish.useMutation({
    onSuccess: (r) => {
      const msgs: string[] = [];
      if (r.finderOpened) msgs.push('✓ Finder 已打开(桌面 v3-publish 目录)');
      if (r.publishWebOpened) msgs.push('✓ 小红书创作中心已打开');
      if (r.clipboard.ok) msgs.push(`✓ 标题已复制(${r.clipboard.bytesWritten} 字节)`);
      if (r.errorMessages.length > 0) msgs.push(`⚠️ ${r.errorMessages.length} 处警告(见 console)`);
      console.log('[stagePublish]', r);
      toast(msgs.join('\n') + '\n\n下一步: 拖图 + 粘贴标题 + 用下面按钮复制正文/标签', 'info');
    },
    onError: (err) => toast('一键直达失败: ' + err.message, 'error'),
  });
  const copyTitleM = trpc.publish.copyTitleToClipboard.useMutation();
  const copyBodyM = trpc.publish.copyBodyToClipboard.useMutation();
  const copyTagsM = trpc.publish.copyTagsToClipboard.useMutation();
  const openCreatorM = trpc.publish.openXhsCreator.useMutation();

  // 2026-05-16 v1:24h 发布数 banner
  const freqQ = trpc.publish.getPublishFrequency.useQuery(undefined, {
    staleTime: 60_000,
  });

  // 2026-05-16 v1:检测 Chrome 扩展是否安装(content script 注入 __xhsHelperExtension)
  const [extInstalled, setExtInstalled] = useState<boolean | null>(null);
  useEffect(() => {
    // 扩展只在 creator.xiaohongshu.com 注入,所以这里检测要靠 popup ping
    // 简化做法:让用户自己点按钮 → 把 postId 写 localStorage,提示用户去扩展点 popup 拉取
    setExtInstalled(typeof window !== 'undefined' && '__xhsHelperExtension' in window);
  }, []);

  const [lastCopied, setLastCopied] = useState<string | null>(null);
  // 复制成功后短暂显示 ✓
  const flash = (label: string) => {
    setLastCopied(label);
    setTimeout(() => setLastCopied(null), 1800);
  };

  // 2026-05-17 v3 · 用户点「📋 准备发布材料」:
  //   1. 调 prepareExtensionPublish · 后端 buildPackage + 触发 Finder 打开
  //   2. 写 localStorage(标记 pending post)
  //   3. alert 引导用户点 Chrome 扩展图标
  // 扩展拿 payload + 跳转小红书 + 浮动 panel 多步向导(剪贴板助手)
  const prepareMut = trpc.publish.prepareExtensionPublish.useMutation();
  const triggerExtensionFlow = async () => {
    if (typeof window === 'undefined') return;
    try {
      const r = await prepareMut.mutateAsync({ postId });
      window.localStorage.setItem('xhs-pending-publish-post-id', postId);
      toast(
        `📋 发布材料已准备好(post ${postId} · ${r.contentForm})\n\n` +
          `✅ Finder 已为你打开打包目录(里面有 cover.png / 视频 / 图片 / publish.md)\n\n` +
          `接下来 3 步:\n` +
          `1. 点 Chrome 工具栏的「小红书助手」扩展图标\n` +
          `2. 弹窗里点「📋 准备发布材料 + 跳转小红书」\n` +
          `3. 跳转后右下角会出现「多步向导」panel · 按指引拖文件 / ⌘V 粘贴 / 选 AIGC\n\n` +
          `💡 这是「极简助手」模式 · 扩展不点小红书 DOM,只做剪贴板预备 + 路径引导`,
        'info',
        { sticky: true }, // 2026-06-02 · 常驻,点「知道了」才关(防一闪而过看不清)
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast(`❌ 准备发布材料失败:${msg}`, 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* 24h 频次警告 banner */}
      {freqQ.data && freqQ.data.softWarn && (
        <div
          style={{
            padding: '8px 12px',
            background: freqQ.data.hardBlock ? '#fef2f2' : '#fef3c7',
            border: `1px solid ${freqQ.data.hardBlock ? '#fecaca' : '#fde68a'}`,
            borderRadius: 8,
            fontSize: 12,
            color: freqQ.data.hardBlock ? '#b91c1c' : '#78350f',
            lineHeight: 1.6,
          }}
        >
          {freqQ.data.hardBlock
            ? `🚫 今天已发 ${freqQ.data.count24h} 篇,达小红书风控阈值 ≤ ${freqQ.data.threshold.hardBlock} · 强烈建议明天再发`
            : `⚠️ 24 小时内已发 ${freqQ.data.count24h} 篇,接近阈值 ${freqQ.data.threshold.hardBlock} · 再发可能限流`}
        </div>
      )}

      {/* 自动填表(扩展)按钮 · 推荐 · 2026-05-16 v1 */}
      <button
        onClick={triggerExtensionFlow}
        title="装了 Chrome 扩展后一键填好所有字段;最后人工点发布(留人审节点)"
        style={{
          padding: '10px 14px',
          background: '#0f172a',
          color: '#fff',
          border: 'none',
          borderRadius: 10,
          fontSize: 13,
          fontWeight: 700,
          cursor: 'pointer',
          fontFamily: 'inherit',
        }}
      >
        📤 自动填表(Chrome 扩展)· 推荐
      </button>

      {/* 一键直达 · 半手动 fallback */}
      <button
        onClick={() => stageM.mutate({ postId })}
        disabled={stageM.isPending}
        title="不用扩展时:打开 Finder(给你拖图)+ 打开小红书创作中心 + 自动复制标题"
        style={{
          padding: '10px 14px',
          background: stageM.isPending ? '#cbd5e1' : '#FF2442',
          color: '#fff',
          border: 'none',
          borderRadius: 10,
          fontSize: 13,
          fontWeight: 700,
          cursor: stageM.isPending ? 'wait' : 'pointer',
          fontFamily: 'inherit',
        }}
      >
        {stageM.isPending ? '⏳ 启动…' : '🚀 一键直达(Finder + 创作中心 + 复制标题)'}
      </button>

      <div style={{ display: 'flex', gap: 6 }}>
        <SmallBtn
          label="📋 标题"
          activeLabel="✓ 已复制"
          isActive={lastCopied === 'title'}
          isPending={copyTitleM.isPending}
          onClick={() =>
            copyTitleM.mutate(
              { postId },
              {
                onSuccess: () => flash('title'),
                onError: (e) => toast('复制标题失败: ' + e.message, 'error'),
              },
            )
          }
        />
        <SmallBtn
          label="📋 正文"
          activeLabel="✓ 已复制"
          isActive={lastCopied === 'body'}
          isPending={copyBodyM.isPending}
          onClick={() =>
            copyBodyM.mutate(
              { postId },
              {
                onSuccess: () => flash('body'),
                onError: (e) => toast('复制正文失败: ' + e.message, 'error'),
              },
            )
          }
        />
        <SmallBtn
          label="📋 标签"
          activeLabel="✓ 已复制"
          isActive={lastCopied === 'tags'}
          isPending={copyTagsM.isPending}
          onClick={() =>
            copyTagsM.mutate(
              { postId },
              {
                onSuccess: () => flash('tags'),
                onError: (e) => toast('复制标签失败: ' + e.message, 'error'),
              },
            )
          }
        />
        <SmallBtn
          label="↗ 创作中心"
          activeLabel="✓ 已打开"
          isActive={openCreatorM.isSuccess}
          isPending={openCreatorM.isPending}
          onClick={() => openCreatorM.mutate({})}
        />
      </div>

      <div style={{ fontSize: 11, color: '#9ca3af', lineHeight: 1.6 }}>
        💡 流程({contentForm === 'image_ai' ? 'AI 演示图' : isVideoForm(contentForm) ? '视频' : contentForm === 'text' ? '纯文字' : '图卡'}):
        <br />
        1. 点 "一键直达" → Finder 显示桌面 v3-publish/{postId} 里的{' '}
        {contentForm === 'image_cards'
          ? '5 张图卡 PNG'
          : contentForm === 'image_ai'
          ? '4 张 AI 演示图 PNG'
          : isVideoForm(contentForm)
          ? '1 个 MP4 + 文本'
          : '纯文字 txt'}{' '}
        + 创作中心网页打开 + 标题已自动复制
        <br />
        2. 切到网页,粘贴标题(已在剪贴板)
        <br />
        3.{' '}
        {isVideoForm(contentForm)
          ? '拖 MP4 到网页上传区'
          : contentForm === 'text'
          ? '不需要传图,直接进下一步'
          : '拖图片到网页上传区'}
        <br />
        4. 用上面 3 个小按钮复制正文/标签,在网页粘贴
        <br />
        5. 点小红书"发布",完了跟 agent 说 "已发布"
      </div>
    </div>
  );
}

function SmallBtn({
  label,
  activeLabel,
  isActive,
  isPending,
  onClick,
}: {
  label: string;
  activeLabel: string;
  isActive: boolean;
  isPending: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={isPending}
      style={{
        flex: 1,
        padding: '7px 8px',
        fontSize: 12,
        background: isActive ? '#dcfce7' : '#fff',
        color: isActive ? '#15803d' : '#374151',
        border: `1px solid ${isActive ? '#86efac' : '#e5e7eb'}`,
        borderRadius: 6,
        cursor: isPending ? 'wait' : 'pointer',
        fontFamily: 'inherit',
        transition: 'all 0.15s',
        whiteSpace: 'nowrap',
      }}
    >
      {isPending ? '⏳' : isActive ? activeLabel : label}
    </button>
  );
}

function PackageActions({ postId, contentForm }: { postId: string; contentForm: string }) {
  const packageM = trpc.publish.packageZip.useMutation({
    onSuccess: ({ filename, base64, size }) => {
      // base64 → Blob → 触发浏览器下载
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      // log size 给 console 看
      console.log(`[publish] zip downloaded: ${filename} (${(size / 1024).toFixed(1)} KB)`);
    },
    onError: (err) => {
      toast('打包失败: ' + err.message, 'error');
    },
  });
  const revealM = trpc.publish.revealInFinder.useMutation({
    onError: (err) => toast('打开 Finder 失败: ' + err.message, 'error'),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <button
        onClick={() => packageM.mutate({ postId })}
        disabled={packageM.isPending}
        style={{
          padding: '10px 16px',
          background: packageM.isPending ? '#cbd5e1' : '#0f172a',
          color: '#fff',
          border: 'none',
          borderRadius: 10,
          fontSize: 13,
          fontWeight: 600,
          cursor: packageM.isPending ? 'wait' : 'pointer',
          fontFamily: 'inherit',
          transition: 'background 0.15s',
        }}
      >
        {packageM.isPending
          ? contentForm === 'image_cards'
            ? '⏳ 渲染图卡中… (puppeteer 10-30s)'
            : '⏳ 打包中…'
          : '📦 打包并下载 zip'}
      </button>
      <button
        onClick={() => revealM.mutate({ postId })}
        disabled={revealM.isPending || packageM.isPending}
        style={{
          padding: '8px 12px',
          background: '#ffffff',
          color: '#374151',
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          fontSize: 12,
          cursor: revealM.isPending ? 'wait' : 'pointer',
          fontFamily: 'inherit',
        }}
        title="在 macOS Finder 里打开 zip 所在的目录"
      >
        {revealM.isPending ? '打开中…' : '🗂  在 Finder 打开打包目录'}
      </button>
      <div style={{ fontSize: 11, color: '#9ca3af', lineHeight: 1.5 }}>
        zip 包含:
        {contentForm === 'image_cards' &&
          ' 5 张图卡 PNG (cover.png + page-N.png · puppeteer 渲染)'}
        {contentForm === 'image_ai' &&
          ' 4 张 AI 演示图 PNG (从 public/image2/ 直接复制)'}
        {isVideoForm(contentForm) && ' 1 个 MP4 视频文件'}
        {contentForm === 'text' && ' 仅文字 txt(无图)'}
        {' · title.txt · body.txt · tags.txt · publish-checklist.txt'}
      </div>
    </div>
  );
}

function ZoomModal({
  cards,
  theme,
  initialIdx,
  onClose,
}: {
  cards: CardData[];
  theme: ThemeId;
  initialIdx: number;
  onClose: () => void;
}) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15,23,42,0.75)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        cursor: 'zoom-out',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff',
          borderRadius: 16,
          padding: 24,
          maxHeight: '95vh',
          overflow: 'auto',
          cursor: 'default',
          position: 'relative',
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            width: 32,
            height: 32,
            border: 'none',
            background: '#f3f4f6',
            borderRadius: '50%',
            fontSize: 16,
            cursor: 'pointer',
            color: '#374151',
          }}
          title="关闭(或点黑色背景)"
        >
          ×
        </button>
        <CardCarousel
          cards={cards}
          theme={theme}
          displayWidth={Math.min(720, Math.floor(window.innerWidth * 0.7))}
          initialIdx={initialIdx}
        />
        <div
          style={{
            fontSize: 11,
            color: '#9ca3af',
            textAlign: 'center',
            marginTop: 6,
          }}
        >
          原始尺寸 1080×1440 · 当前缩放约 720×960 · 点黑色背景关闭
        </div>
      </div>
    </div>
  );
}

function ThemePicker({
  current,
  onChange,
  isPending,
}: {
  current: ThemeId;
  onChange: (t: ThemeId) => void;
  isPending: boolean;
}) {
  return (
    <div>
      <select
        value={current}
        onChange={(e) => onChange(e.target.value as ThemeId)}
        disabled={isPending}
        style={{
          width: '100%',
          padding: '8px 10px',
          fontSize: 13,
          fontFamily: 'inherit',
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          background: '#fff',
          color: '#0f172a',
          cursor: isPending ? 'wait' : 'pointer',
          outline: 'none',
        }}
      >
        {THEME_ORDER.map((t) => (
          <option key={t} value={t}>
            {THEME_LABELS[t]} · {t}
          </option>
        ))}
      </select>
      <div
        style={{
          fontSize: 11,
          color: '#9ca3af',
          marginTop: 4,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span>共 {THEME_ORDER.length} 种主题 · 切换后图卡即时刷新</span>
        {isPending && <span style={{ color: '#3b82f6' }}>切换中…</span>}
      </div>
    </div>
  );
}

/// 数据反馈闭环 · 「📈 你的数据」mini panel (2026-05-14)
/// 折叠显示当前账号最近 5 篇 CES + 平均值 + 最新 DailyInsight 摘要
/// 默认收起;展开时才发起 trpc 查询,避免无谓负担
function AccountDataMiniPanel({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);

  const statsQ = trpc.posts.accountStats.useQuery(
    {},
    { enabled: open, staleTime: 60_000 },
  );
  const recentQ = trpc.posts.list.useQuery(
    { status: 'published', limit: 5 },
    { enabled: open, staleTime: 60_000 },
  );
  const insightQ = trpc.insights.latest.useQuery(
    undefined,
    { enabled: open, staleTime: 60_000 },
  );

  const stats = statsQ.data;
  const recent = (recentQ.data ?? []) as Array<{
    id: string;
    title: string;
    metrics: { likes?: number; saves?: number; comments?: number; shares?: number; follows?: number } | null;
  }>;

  // 计算每篇 CES(跟 lib/metrics computeCES 一致)
  const calcCES = (m: typeof recent[number]['metrics']): number => {
    if (!m) return 0;
    return (
      (m.likes ?? 0) +
      (m.saves ?? 0) +
      (m.comments ?? 0) * 4 +
      (m.shares ?? 0) * 4 +
      (m.follows ?? 0) * 8
    );
  };

  // 默认折叠状态下不查询,显示一个简短入口
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{
          margin: '12px 16px 0',
          padding: '8px 12px',
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          fontSize: 12,
          color: '#64748b',
          cursor: 'pointer',
          textAlign: 'left',
          width: 'calc(100% - 32px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <span>📈 你的发布数据(点开看 CES / 平均值 / AI 建议)</span>
        <span style={{ color: '#94a3b8' }}>▸</span>
      </button>
    );
  }

  const isLoading = statsQ.isLoading || recentQ.isLoading || insightQ.isLoading;
  const hasData = (stats?.count ?? 0) > 0 || recent.length > 0;

  return (
    <div
      style={{
        margin: '12px 16px 0',
        padding: 12,
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: 8,
        fontSize: 12,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 8,
        }}
      >
        <span style={{ fontWeight: 600, color: '#0f172a' }}>📈 你的发布数据</span>
        <button
          onClick={() => setOpen(false)}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer',
            fontSize: 11,
          }}
        >
          收起 ▾
        </button>
      </div>

      {isLoading && <div style={{ color: '#94a3b8' }}>加载中…</div>}

      {!isLoading && !hasData && (
        <div style={{ color: '#94a3b8', lineHeight: 1.6 }}>
          还没回流发布数据。
          <a href="/import" style={{ color: '#2563eb', textDecoration: 'underline', marginLeft: 4 }}>
            去导入
          </a>
          {' '}或直接在 chat 粘贴 CSV / 截图。
        </div>
      )}

      {!isLoading && hasData && (
        <>
          {stats && stats.count > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 6,
                marginBottom: 8,
                fontSize: 11,
                color: '#334155',
              }}
            >
              <Metric label="篇数" value={stats.count} />
              <Metric label="均 CES" value={stats.avgCES} />
              <Metric label="均赞" value={stats.avgLikes} />
              <Metric label="均藏" value={stats.avgSaves} />
            </div>
          )}

          {recent.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              <div
                style={{
                  fontSize: 10,
                  color: '#94a3b8',
                  textTransform: 'uppercase',
                  letterSpacing: 0.3,
                  marginBottom: 4,
                }}
              >
                最近 5 篇 · CES
              </div>
              {recent.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '3px 0',
                    color: '#475569',
                    lineHeight: 1.5,
                  }}
                  title={p.title}
                >
                  <span
                    style={{
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      flex: 1,
                    }}
                  >
                    {p.title || '(无标题)'}
                  </span>
                  <span style={{ fontWeight: 600, color: p.metrics ? '#0f172a' : '#cbd5e1', flexShrink: 0 }}>
                    {p.metrics ? calcCES(p.metrics) : '—'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {insightQ.data && (
            <div
              style={{
                padding: 8,
                background: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: 6,
                fontSize: 11,
                color: '#475569',
                lineHeight: 1.6,
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: 4, color: '#92400e' }}>
                💡 AI 复盘建议
              </div>
              <DailyInsightSummary insight={insightQ.data} />
            </div>
          )}

          <div style={{ marginTop: 8 }}>
            <a
              href="/import"
              style={{
                color: '#2563eb',
                textDecoration: 'underline',
                fontSize: 11,
              }}
            >
              管理数据 →
            </a>
          </div>
        </>
      )}
    </div>
  );
}


function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e5e7eb',
        borderRadius: 6,
        padding: '6px 8px',
        textAlign: 'center',
      }}
    >
      <div style={{ color: '#94a3b8', fontSize: 10, marginBottom: 2 }}>{label}</div>
      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>
        {value.toLocaleString()}
      </div>
    </div>
  );
}

function DailyInsightSummary({ insight }: { insight: unknown }) {
  const d = insight as {
    summary?: string;
    suggestions?: { do?: string[]; avoid?: string[]; tryNew?: string[] };
  } | null;
  if (!d) return <span style={{ color: '#94a3b8' }}>暂无</span>;
  const doList = d.suggestions?.do?.slice(0, 2) ?? [];
  const avoidList = d.suggestions?.avoid?.slice(0, 2) ?? [];
  if (doList.length === 0 && avoidList.length === 0 && !d.summary) {
    return <span style={{ color: '#94a3b8' }}>暂无</span>;
  }
  return (
    <div>
      {d.summary && <div style={{ marginBottom: 4 }}>{d.summary}</div>}
      {doList.map((t, i) => (
        <div key={`do-${i}`}>✅ {t}</div>
      ))}
      {avoidList.map((t, i) => (
        <div key={`avoid-${i}`}>❌ {t}</div>
      ))}
    </div>
  );
}

/// 「下一步」引导卡片 · 根据 stage 不同显示不同 CTA
/// - empty:还在选题阶段 → 提示去左边聊 + 上传历史数据辅助
/// - brief:选题已定 → 显示选题概要 + 等 agent 写正文
/// - draft:有正文 → 不显示(右侧 section 已经够了)
/// - done:已发布 → 引导去 /import 导入数据复盘
function NextStepHint({
  stage,
  post,
}: {
  stage: 'empty' | 'brief' | 'draft' | 'done';
  post: { id: string; title: string; brief?: unknown };
}) {
  if (stage === 'draft') return null;

  if (stage === 'empty') {
    return (
      <div
        style={{
          margin: '12px 16px 0',
          padding: 14,
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: 10,
          fontSize: 13,
          color: '#1e3a8a',
          lineHeight: 1.65,
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 6 }}>👋 还没开始</div>
        <div style={{ marginBottom: 8 }}>
          跟左边的 agent 聊聊你想做的选题方向、痛点、目标读者。
        </div>
        <div style={{ fontSize: 12, color: '#475569' }}>
          💡 也可以点对话框 📎 上传历史发布数据,或{' '}
          <a href="/import" style={{ color: '#2563eb', textDecoration: 'underline' }}>
            去 /import 批量导入
          </a>
          ,agent 会基于真实 CES 出选题。
        </div>
      </div>
    );
  }

  if (stage === 'brief') {
    return (
      <div
        style={{
          margin: '12px 16px 0',
          padding: 14,
          background: '#fefce8',
          border: '1px solid #fde68a',
          borderRadius: 10,
          fontSize: 13,
          color: '#78350f',
          lineHeight: 1.65,
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 6 }}>🎯 选题已定</div>
        <div style={{ color: '#1f2937', fontSize: 13.5, marginBottom: 6 }}>
          《{post.title}》
        </div>
        <div style={{ fontSize: 12, color: '#475569' }}>
          确认形式后 agent 会接着写正文、出图卡或视频。
        </div>
      </div>
    );
  }

  // done
  return (
    <div
      style={{
        margin: '12px 16px 0',
        padding: 14,
        background: '#ecfdf5',
        border: '1px solid #a7f3d0',
        borderRadius: 10,
        fontSize: 13,
        color: '#065f46',
        lineHeight: 1.65,
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 6 }}>✅ 已发布</div>
      <div style={{ fontSize: 12, color: '#475569' }}>
        3-7 天后小红书后台会有数据,
        <a href="/import" style={{ color: '#2563eb', textDecoration: 'underline' }}>
          去 /import 导入
        </a>
        ,agent 下次选题会引用这条的真实表现。
      </div>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: '#94a3b8',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          marginBottom: 6,
        }}
      >
        {label}
      </div>
      {children}
    </div>
  );
}

const paneStyle: React.CSSProperties = {
  background: '#fff',
  display: 'flex',
  flexDirection: 'column',
  minHeight: 0,
};

const titleStyle: React.CSSProperties = {
  fontSize: 16,
  fontWeight: 700,
  color: '#0f172a',
};

const emptyStyle: React.CSSProperties = {
  fontSize: 12,
  color: '#cbd5e1',
  fontStyle: 'italic',
};

const preStyle: React.CSSProperties = {
  fontSize: 11,
  fontFamily: 'ui-monospace, Menlo, monospace',
  background: '#f8fafc',
  padding: 8,
  borderRadius: 6,
  margin: 0,
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
  maxHeight: 240,
  overflow: 'auto',
};
