'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import { toast } from '@/lib/toast';
import { XhsTrendsMiniPanel } from './XhsTrendsMiniPanel';

// 2026-05-30 · 小红书热点面板暂时隐藏:Tavily 数据源只是「选题方向文章」不是实时热榜,
//   官方实时热点(创作中心笔记灵感)对个人号抓取不稳定/有风险,暂不上。
//   代码全保留(cron/agent tool/面板组件都没删)· 接入靠谱数据源后把这个改回 true 即恢复。
const SHOW_XHS_TRENDS_PANEL: boolean = false;

// v3: AgentStep 替代 v2 ChatMessage。type 是 string,常见值:
// 'thought' | 'tool_call' | 'tool_result' | 'user_input' | 'assistant_text' | 'step_change' | 'error'
interface StepItem {
  id: string;
  index: number;
  type: string;
  toolName: string | null;
  input: unknown;
  output: unknown;
  errorMsg: string | null;
  createdAt: Date | string;
}

/// 从 step.output 抽显示文本(user_input / assistant_text / thought 都把文字放 output.text)
function extractText(step: StepItem): string {
  const out = step.output as { text?: string } | null;
  return out?.text ?? '';
}

/// AgentRun.pausedQuestion 的 JSON 结构(由 v3 askUserToConfirm tool 写入)
interface PausedQuestion {
  paused?: boolean;
  kind?: string; // 'confirm_brief' | 'confirm_content' | 'confirm_publish' | 'free_form'
  question?: string;
  options?: string[];
  artifact?: unknown;
}

export function ChatStream({
  sessionId,
  showTrace = false,
}: {
  sessionId: string;
  /// 是否显示 trace 类 step(thought / tool_call / tool_result)。默认 false,
  /// 只展示对话核心(user_input / assistant_text / step_change / error)
  showTrace?: boolean;
}) {
  const utils = trpc.useUtils();
  // 轮询 session 拿最新 status / pausedQuestion(agent 跑步时变化频繁)
  const sessQ = trpc.agentChat.getSession.useQuery(
    { id: sessionId },
    {
      // 2026-05-29 rev1 · 轮询门控:只在 agent running 时轮询,done/paused/idle 停
      // (6 用户挂着空闲会话不再持续打 DB · 用户发消息后 sendMessage onSuccess invalidate 唤醒)
      refetchInterval: (q) =>
        (q.state.data as { session?: { status?: string } } | undefined)?.session
          ?.status === 'running'
          ? 1500
          : false,
    },
  );
  const [latestIndex, setLatestIndex] = useState<number | undefined>(undefined);

  // 增量轮询:用 step.index 而非 id(AgentStep index 单调递增)
  const incQ = trpc.agentChat.listSteps.useQuery(
    { sessionId, afterIndex: latestIndex },
    {
      // 2026-05-29 rev1 · 跟随 session status · 非 running 停止 step 轮询
      refetchInterval:
        sessQ.data?.session?.status === 'running' ? 800 : false,
      enabled: !!sessQ.data,
    },
  );

  // run 级别状态(running/paused_for_user/...);轮询频率比 step 列表低
  const runStatus = sessQ.data?.session?.status as string | undefined;
  const pausedQ = sessQ.data?.session?.pausedQuestion as PausedQuestion | null;
  const isRunning = runStatus === 'running';
  const isPaused = runStatus === 'paused_for_user' && !!pausedQ?.question;

  useEffect(() => {
    const rows = incQ.data;
    if (rows && rows.length > 0) {
      setLatestIndex(rows[rows.length - 1].index);
      void utils.agentChat.getSession.invalidate({ id: sessionId });
    }
  }, [incQ.data, utils, sessionId]);

  // 2026-05-29 rev1 · 轮询门控保险:agent running→非running 瞬间补拉一次 step + session,
  // 防止门控停轮询时漏掉最后写入的 final assistant_text step
  const prevRunningRef = useRef(false);
  useEffect(() => {
    if (prevRunningRef.current && !isRunning) {
      void utils.agentChat.listSteps.invalidate({ sessionId });
      void utils.agentChat.getSession.invalidate({ id: sessionId });
    }
    prevRunningRef.current = isRunning;
  }, [isRunning, sessionId, utils]);

  const initial = sessQ.data?.steps ?? [];
  const merged: StepItem[] = (() => {
    const seen = new Set<string>();
    const out: StepItem[] = [];
    for (const s of [...initial, ...(incQ.data ?? [])]) {
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      out.push(s as StepItem);
    }
    return out;
  })();
  // trace OFF 时只显示对话核心,过滤掉 thought / tool_call / tool_result
  const TRACE_TYPES = new Set(['thought', 'tool_call', 'tool_result']);
  const allSteps = showTrace
    ? merged
    : merged.filter((s) => !TRACE_TYPES.has(s.type));

  useEffect(() => {
    if (initial.length > 0 && latestIndex === undefined) {
      setLatestIndex(initial[initial.length - 1].index);
    }
  }, [initial, latestIndex]);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [allSteps.length]);

  // 2026-05-28 hotfix S · 重试上一条 user_input(用户在 fallback banner 点击触发)
  // 从 allSteps 倒序找最近一条 user_input,把 output.text 重发给 sendM
  const retryLastUserInput = () => {
    if (sendM.isPending) return;
    for (let i = allSteps.length - 1; i >= 0; i--) {
      const s = allSteps[i];
      if (s.type === 'user_input') {
        const output = s.output as { text?: string } | null;
        const text = output?.text?.trim();
        if (text) sendM.mutate({ sessionId, content: text });
        return; // 只重试最近 1 条,不管成功失败
      }
    }
  };

  const [input, setInput] = useState('');
  const sendM = trpc.agentChat.sendMessage.useMutation({
    onSuccess: () => {
      setInput('');
      // 双 invalidate · 让新写的 user_input step 立刻出现在 UI 里
      // (sessQ 拉最新 500 条 + incQ 拉 afterIndex 之后增量)
      void utils.agentChat.getSession.invalidate({ id: sessionId });
      void utils.agentChat.listSteps.invalidate({ sessionId });
    },
    onError: (err) => {
      // 加错误反馈 · 之前 onError 缺失,失败时用户什么都看不见
      toast('发送失败: ' + err.message, 'error');
    },
  });

  // 2026-05-25 v3 Phase B 件套 ① · 新增「附件」按钮 走 multimodal 路径
  // 跟原 📊 数据截图 OCR 路径区分(那个走 recognizeMetrics 转 TSV)
  const [pendingAttachments, setPendingAttachments] = useState<
    Array<{ kind: 'image'; dataUrl: string; mime: string; filename: string }>
  >([]);

  const submit = () => {
    const text = input.trim();
    const hasParts = pendingAttachments.length > 0;
    if (!text && !hasParts) return;
    if (sendM.isPending) return;
    if (hasParts) {
      // 件套 ① · multimodal 路径
      const parts = text
        ? [{ kind: 'text' as const, text }, ...pendingAttachments]
        : pendingAttachments;
      sendM.mutate({ sessionId, parts });
      setPendingAttachments([]);
    } else {
      sendM.mutate({ sessionId, content: text });
    }
  };

  const canSubmit = (!!input.trim() || pendingAttachments.length > 0) && !sendM.isPending;

  // ============== 数据反馈闭环 · banner + 截图粘贴(2026-05-14) ==============
  // 拉当前账号 posts 看是否有 metrics → 没数据时 banner 显示
  const postsQ = trpc.posts.list.useQuery(
    { limit: 50 },
    { refetchInterval: 30000 },
  );
  const hasMetrics = useMemo(() => {
    const posts = (postsQ.data ?? []) as Array<{ metrics?: unknown }>;
    return posts.filter((p) => p.metrics != null).length >= 3;
  }, [postsQ.data]);
  const showImportBanner = !postsQ.isLoading && !hasMetrics;

  // 截图粘贴 / 文件上传 → OCR → 把识别结果当文本发出去给 agent
  const recognizeM = trpc.posts.recognizeMetrics.useMutation();
  const [pasteHint, setPasteHint] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // 件套 ① · 附件按钮的 input ref (multimodal 路径)
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  // 新路径: 图片转 base64 加入待发列表(用户按发送时跟文字一起送给 agent multimodal)
  const addAttachment = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setPasteHint('⚠️ 暂仅支持图片附件 · 数据表格请点「📊 数据截图」');
      setTimeout(() => setPasteHint(null), 5000);
      return;
    }
    // 限制单图 ≤ 5MB (base64 后约 6.7MB · 接近 MessagePart 上限)
    if (file.size > 5 * 1024 * 1024) {
      setPasteHint('⚠️ 图片太大(> 5MB) · 请压缩后再上传');
      setTimeout(() => setPasteHint(null), 5000);
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = reject;
        r.readAsDataURL(file);
      });
      setPendingAttachments((prev) => [
        ...prev,
        { kind: 'image', dataUrl, mime: file.type, filename: file.name },
      ]);
      setPasteHint(`📎 已附加 ${file.name} · 输入文字后按发送`);
      setTimeout(() => setPasteHint(null), 4000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setPasteHint('❌ 读取图片失败: ' + msg);
      setTimeout(() => setPasteHint(null), 5000);
    }
  };

  const handleAttachmentPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    for (const f of files) await addAttachment(f);
  };

  const removeAttachment = (idx: number) => {
    setPendingAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  // 共享逻辑:把一个 File 转成发给 agent 的消息
  const processImageFile = async (file: File) => {
    setPasteHint('📷 OCR 识别中…(20-60 秒)');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = reject;
        r.readAsDataURL(file);
      });
      const result = await recognizeM.mutateAsync({ imageBase64: dataUrl });
      const rows = (result.rows ?? []) as Array<{
        title?: string;
        impressions?: number;
        likes?: number;
        saves?: number;
        comments?: number;
        shares?: number;
        follows?: number;
      }>;
      if (rows.length === 0) {
        setPasteHint('⚠️ 未识别到数据,请确认是小红书后台的数据表格截图');
        setTimeout(() => setPasteHint(null), 4000);
        return;
      }
      const header = '笔记标题\t曝光\t点赞\t收藏\t评论\t分享\t涨粉';
      const lines = rows.map((r) =>
        [
          r.title ?? '',
          r.impressions ?? '',
          r.likes ?? '',
          r.saves ?? '',
          r.comments ?? '',
          r.shares ?? '',
          r.follows ?? '',
        ].join('\t'),
      );
      const tsv = [header, ...lines].join('\n');
      const content =
        `[截图 OCR 识别 ${rows.length} 行数据]\n\n` +
        tsv +
        '\n\n请用 parseMetricsCsv 解析这些数据并入库。';
      setPasteHint(null);
      sendM.mutate({ sessionId, content });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setPasteHint('❌ OCR 失败: ' + msg);
      setTimeout(() => setPasteHint(null), 5000);
    }
  };

  const processTextFile = async (file: File) => {
    try {
      const text = await file.text();
      if (text.length > 7500) {
        // sendMessage 限制 8000 字符,留点 buffer
        setPasteHint('⚠️ 文件 > 7500 字,请去 /import 页上传');
        setTimeout(() => setPasteHint(null), 5000);
        return;
      }
      const isCsv = /笔记标题|曝光|点赞|收藏|impressions|likes/i.test(text);
      const wrapped = isCsv
        ? `[CSV 文件:${file.name}]\n\n${text}\n\n请用 parseMetricsCsv 解析这些数据并入库。`
        : text;
      sendM.mutate({ sessionId, content: wrapped });
      setPasteHint(isCsv ? '💡 已发送 CSV,agent 会调 parseMetricsCsv 解析' : null);
      if (isCsv) setTimeout(() => setPasteHint(null), 4000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setPasteHint('❌ 读取文件失败: ' + msg);
      setTimeout(() => setPasteHint(null), 5000);
    }
  };

  // .xlsx / .xls 二进制:client 端 dynamic import xlsx,解析成 CSV 文本再走 parseMetricsCsv
  // 跟 ExcelMetricsImport 用同样的 xlsx 库,但只在用户点上传时按需加载(避免打入主包)
  const processXlsxFile = async (file: File) => {
    setPasteHint('📊 Excel 解析中…');
    try {
      const XLSX = await import('xlsx');
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      if (!ws) {
        setPasteHint('⚠️ Excel 没有有效工作表');
        setTimeout(() => setPasteHint(null), 5000);
        return;
      }
      // 转成 CSV 文本(逗号分隔,跟 parseMetricsCsv 的解析逻辑兼容)
      const csv = XLSX.utils.sheet_to_csv(ws);
      if (!csv || csv.trim().length === 0) {
        setPasteHint('⚠️ Excel 内容为空');
        setTimeout(() => setPasteHint(null), 5000);
        return;
      }
      if (csv.length > 7500) {
        setPasteHint('⚠️ 数据 > 7500 字,请去 /import 页上传整份 Excel');
        setTimeout(() => setPasteHint(null), 6000);
        return;
      }
      const content = `[Excel 文件:${file.name},共 ${csv.split('\n').length} 行]\n\n${csv}\n\n请用 parseMetricsCsv 解析这些数据并入库。`;
      sendM.mutate({ sessionId, content });
      setPasteHint('💡 Excel 已转 CSV 发给 agent');
      setTimeout(() => setPasteHint(null), 4000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setPasteHint('❌ Excel 解析失败: ' + msg + ' · 可去 /import 页用方式 1 上传');
      setTimeout(() => setPasteHint(null), 6000);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // 清空以便选同一文件再触发
    if (!file) return;
    if (file.type.startsWith('image/')) {
      await processImageFile(file);
    } else if (/\.(xlsx?|xlsm)$/i.test(file.name)) {
      await processXlsxFile(file);
    } else if (
      /\.(csv|tsv|txt|md|json)$/i.test(file.name) ||
      file.type.startsWith('text/') ||
      file.type === 'application/json'
    ) {
      await processTextFile(file);
    } else {
      setPasteHint(
        '⚠️ 暂不支持此类型 · 支持:截图 / Excel(.xlsx/.xls) / CSV / TSV / TXT / JSON',
      );
      setTimeout(() => setPasteHint(null), 6000);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    // 优先处理图片粘贴(小红书后台截图)
    const items = Array.from(e.clipboardData.items);
    const imageItem = items.find((it) => it.type.startsWith('image/'));
    if (imageItem) {
      e.preventDefault();
      const file = imageItem.getAsFile();
      if (!file) return;
      await processImageFile(file);
      return;
    }

    // 文本粘贴:如果看起来是 CSV(有「曝光/点赞/笔记标题」+ 多行) → 提示一下,默认还是让用户编辑
    const text = e.clipboardData.getData('text');
    const looksLikeCsv =
      text.length > 80 &&
      text.includes('\n') &&
      /笔记标题|曝光|点赞|收藏|impressions|likes/i.test(text);
    if (looksLikeCsv) {
      setPasteHint('💡 看起来是发布数据,发送后我会调 parseMetricsCsv 解析');
      setTimeout(() => setPasteHint(null), 4000);
      // 不阻止默认粘贴行为,让 textarea 自然填上
    }
  };

  return (
    <main
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        background: '#ffffff',
      }}
    >
      {/* 数据缺失 banner · 提示用户上传发布数据 */}
      {showImportBanner && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 40px',
            background: '#fef3c7',
            borderBottom: '1px solid #fde68a',
            fontSize: 13,
            color: '#78350f',
            gap: 12,
            flexShrink: 0,
          }}
        >
          <span>
            📊 还没回流发布数据 · 上传后 agent 出选题会引用真实 CES / 点赞 / 收藏
          </span>
          <Link
            href="/import"
            style={{
              color: '#92400e',
              fontWeight: 600,
              textDecoration: 'underline',
              flexShrink: 0,
            }}
          >
            去导入 →
          </Link>
        </div>
      )}

      {/* 📌 小红书热点面板(2026-05-15 v2 · 从 ChatPreview 移过来)· 选题阶段辅助
          2026-05-30 · 暂时隐藏(SHOW_XHS_TRENDS_PANEL=false)· 待接入靠谱数据源再开 */}
      {SHOW_XHS_TRENDS_PANEL && (
        <XhsTrendsMiniPanel
          defaultOpen={false}
          onSendToChat={(content) => {
            sendM.mutate({ sessionId, content });
          }}
        />
      )}

      {/* 滚动区:充满 1fr 宽度,不再限到 768。气泡内部 max-width 控制视觉舒适度 */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            padding: '32px 40px 32px',
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          {allSteps.map((s) => (
            <StepView key={s.id} step={s} onRetry={retryLastUserInput} />
          ))}

          {/* AI 在跑(client mutation pending 或 server status=running) */}
          {(sendM.isPending || isRunning) && !isPaused && (
            <div
              style={{
                fontSize: 13,
                color: '#9ca3af',
                fontStyle: 'italic',
                paddingTop: 4,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>✨</span>
              <span>AI 正在思考、调工具…</span>
            </div>
          )}

          {/* AI 暂停等用户确认 */}
          {isPaused && pausedQ && (
            <PausedQuestionView
              q={pausedQ}
              post={sessQ.data?.session?.post ?? null}
              onSelect={(text) => sendM.mutate({ sessionId, content: text })}
              isPending={sendM.isPending}
            />
          )}
        </div>
      </div>

      {/* 输入框: 底部 sticky 不浮动,占满整宽。桌面端不需要"浮动 + 渐变遮罩"那种窄幅技巧 */}
      <div
        style={{
          borderTop: '1px solid #f3f4f6',
          padding: '14px 40px 18px',
          background: '#ffffff',
          flexShrink: 0,
        }}
      >
        {pasteHint && (
          <div
            style={{
              marginBottom: 8,
              padding: '6px 12px',
              fontSize: 12,
              color: '#1e40af',
              background: '#dbeafe',
              border: '1px solid #93c5fd',
              borderRadius: 6,
            }}
          >
            {pasteHint}
          </div>
        )}
        {/* 隐藏 input: 原 OCR / Excel / CSV 路径 */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.csv,.tsv,.txt,.md,.json,.xlsx,.xls,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          style={{ display: 'none' }}
          onChange={handleFilePick}
        />
        {/* 隐藏 input: 件套 ① · 新 multimodal 附件路径 */}
        <input
          ref={attachmentInputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={handleAttachmentPick}
        />

        {/* 附件预览条 · 件套 ① */}
        {pendingAttachments.length > 0 && (
          <div style={{
            display: 'flex', gap: 8, flexWrap: 'wrap', padding: '8px 12px 0',
            marginBottom: 4,
          }}>
            {pendingAttachments.map((a, i) => (
              <div key={i} style={{
                position: 'relative', border: '1px solid #cbd5e1', borderRadius: 6,
                padding: 4, background: '#fff',
              }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={a.dataUrl}
                  alt={a.filename}
                  style={{ display: 'block', maxWidth: 80, maxHeight: 60, borderRadius: 4 }}
                />
                <button
                  type="button"
                  onClick={() => removeAttachment(i)}
                  title="移除"
                  style={{
                    position: 'absolute', top: -6, right: -6,
                    width: 18, height: 18, borderRadius: '50%',
                    background: '#ef4444', color: '#fff', border: 'none',
                    cursor: 'pointer', fontSize: 11, lineHeight: 1,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div
          style={{
            background: '#f4f4f4',
            borderRadius: 16,
            padding: '10px 12px 10px 14px',
            display: 'flex',
            gap: 8,
            alignItems: 'flex-end',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          {/* 件套 ① · 新「附件」按钮 · 多模态 · 走 sendMessage({parts}) */}
          <button
            type="button"
            onClick={() => attachmentInputRef.current?.click()}
            disabled={sendM.isPending}
            title="附件:让 Agent 直接看图(多模态) · 适合截图/封面/演示画面/示意图"
            style={{
              width: 32, height: 32, flexShrink: 0,
              border: 'none', background: 'transparent',
              cursor: sendM.isPending ? 'wait' : 'pointer',
              fontSize: 17, color: '#3b82f6',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: 8, transition: 'background 0.12s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#dbeafe')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            📎
          </button>
          {/* 原「📊 数据截图」按钮 · OCR + parseMetricsCsv 旧路径 */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={sendM.isPending || recognizeM.isPending}
            title="数据导入:截图/Excel/CSV → OCR → parseMetricsCsv 入库 · 仅给后台指标用"
            style={{
              width: 32,
              height: 32,
              flexShrink: 0,
              border: 'none',
              background: 'transparent',
              cursor: sendM.isPending || recognizeM.isPending ? 'wait' : 'pointer',
              fontSize: 17,
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 8,
              transition: 'background 0.12s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#e5e7eb')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            📊
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onPaste={handlePaste}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="向 AI 提问、描述笔记、粘贴 CSV 数据或后台截图…  (⌘/Ctrl + Enter 发送)"
            rows={1}
            style={{
              flex: 1,
              padding: '8px 0',
              fontSize: 15,
              lineHeight: 1.5,
              fontFamily: 'inherit',
              border: 'none',
              background: 'transparent',
              resize: 'none',
              outline: 'none',
              minHeight: 24,
              maxHeight: 200,
              color: '#0f172a',
            }}
          />
          <button
            onClick={submit}
            disabled={!canSubmit}
            style={{
              width: 32,
              height: 32,
              background: canSubmit ? '#0f172a' : '#d1d5db',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              cursor: canSubmit ? 'pointer' : 'not-allowed',
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 14,
              transition: 'background 0.15s',
            }}
            title={canSubmit ? '发送 (⌘+Enter)' : '请先输入内容'}
          >
            {sendM.isPending ? '…' : '↑'}
          </button>
        </div>
      </div>
    </main>
  );
}

/// confirm_content / confirm_publish 时,从关联 Post 抽出关键信息给用户看
interface PostSnapshotForPaused {
  title: string;
  body: string;
  tags: string[];
  cards: unknown;
  critic: unknown;
}

function PausedQuestionView({
  q,
  post,
  onSelect,
  isPending,
}: {
  q: PausedQuestion;
  post: PostSnapshotForPaused | null;
  onSelect: (text: string) => void;
  isPending: boolean;
}) {
  // 2026-06-02 · 正文也能在对话流里看:confirm_body(正文刚写完)/ confirm_content / confirm_publish
  // 都展示作品快照,且正文支持「展开看全文」(默认折叠不刷屏)
  const [bodyExpanded, setBodyExpanded] = useState(false);
  const isBodyConfirm = q.kind === 'confirm_body';
  const isContentConfirm =
    isBodyConfirm || q.kind === 'confirm_content' || q.kind === 'confirm_publish';
  const showSnapshot = isContentConfirm && !!post;
  const cardsLen = Array.isArray(post?.cards) ? (post!.cards as unknown[]).length : 0;
  const criticScore = (post?.critic as { totalScore?: number } | null)?.totalScore;
  const bodyText = post?.body ?? '';
  const COLLAPSE_AT = 160;
  const bodyTooLong = bodyText.length > COLLAPSE_AT;
  const bodyPreview =
    bodyExpanded || !bodyTooLong ? bodyText : bodyText.slice(0, COLLAPSE_AT) + '…';

  return (
    <div
      style={{
        alignSelf: 'flex-start',
        maxWidth: 'min(95%, 920px)',
        padding: '18px 22px',
        background: '#fffbeb',
        border: '1px solid #fde68a',
        borderRadius: 14,
      }}
    >
      <div
        style={{
          fontSize: 12,
          color: '#92400e',
          marginBottom: 10,
          fontWeight: 600,
          letterSpacing: 0.3,
        }}
      >
        ⏸ AI 在等你确认
      </div>
      <div
        style={{
          fontSize: 15,
          lineHeight: 1.7,
          color: '#0f172a',
          marginBottom: showSnapshot || (q.options && q.options.length) ? 14 : 0,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {q.question}
      </div>

      {/* 作品快照(只在 confirm_content / confirm_publish 时展示) */}
      {showSnapshot && (
        <div
          style={{
            marginBottom: q.options && q.options.length ? 14 : 0,
            padding: '14px 16px',
            background: '#ffffff',
            border: '1px solid #fbbf24',
            borderRadius: 10,
          }}
        >
          <div
            style={{
              fontSize: 11,
              color: '#92400e',
              marginBottom: 8,
              fontWeight: 600,
              letterSpacing: 0.3,
            }}
          >
            {isBodyConfirm ? '📝 正文已生成 · 点开看全文' : '📝 当前作品'}
          </div>
          <div
            style={{
              fontSize: 15,
              fontWeight: 600,
              color: '#0f172a',
              marginBottom: 8,
              lineHeight: 1.45,
            }}
          >
            {post!.title || '(标题待填)'}
          </div>
          {bodyPreview && (
            <>
              <div
                style={{
                  fontSize: 13.5,
                  color: '#374151',
                  lineHeight: 1.75,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  marginBottom: bodyTooLong ? 4 : 8,
                  background: '#fafafa',
                  padding: '10px 12px',
                  borderRadius: 6,
                  maxHeight: bodyExpanded ? 460 : undefined,
                  overflow: bodyExpanded ? 'auto' : undefined,
                }}
              >
                {bodyPreview}
              </div>
              {bodyTooLong && (
                <button
                  type="button"
                  onClick={() => setBodyExpanded((v) => !v)}
                  style={{
                    marginBottom: 8,
                    background: 'none',
                    border: 'none',
                    color: '#2563eb',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  {bodyExpanded ? '▴ 收起' : '▾ 展开看全文'}
                </button>
              )}
            </>
          )}
          <div
            style={{
              fontSize: 11,
              color: '#6b7280',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <span>正文 {bodyText.length} 字</span>
            <span>{cardsLen} 张图卡</span>
            {criticScore !== undefined && (
              <span>去 AI 味分 {criticScore}/100</span>
            )}
            {post!.tags && post!.tags.length > 0 && (
              <span>{post!.tags.length} 个标签</span>
            )}
          </div>
          <div
            style={{
              fontSize: 11,
              color: '#9ca3af',
              marginTop: 6,
            }}
          >
            👉 完整内容看右侧预览栏(没开就点右上角"预览")
          </div>
        </div>
      )}
      {q.options && q.options.length > 0 && (
        <>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {q.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => !isPending && onSelect(opt)}
                disabled={isPending}
                style={{
                  padding: '12px 16px',
                  background: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: 10,
                  fontSize: 14,
                  cursor: isPending ? 'wait' : 'pointer',
                  textAlign: 'left',
                  fontFamily: 'inherit',
                  color: '#0f172a',
                  lineHeight: 1.55,
                  transition: 'background 0.12s, border-color 0.12s',
                }}
                onMouseEnter={(e) => {
                  if (!isPending) {
                    e.currentTarget.style.background = '#fafafa';
                    e.currentTarget.style.borderColor = '#d1d5db';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isPending) {
                    e.currentTarget.style.background = '#fff';
                    e.currentTarget.style.borderColor = '#e5e7eb';
                  }
                }}
              >
                <span
                  style={{
                    color: '#9ca3af',
                    marginRight: 8,
                    fontWeight: 500,
                  }}
                >
                  {i + 1}.
                </span>
                {opt}
              </button>
            ))}
          </div>
          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 10 }}>
            或在下方输入框写其他想法
          </div>
        </>
      )}
    </div>
  );
}

function StepView({ step, onRetry }: { step: StepItem; onRetry?: () => void }) {
  switch (step.type) {
    case 'user_input':
      return (
        <div style={{ alignSelf: 'flex-end', maxWidth: 'min(85%, 720px)' }}>
          <div
            style={{
              padding: '12px 18px',
              background: '#f4f4f4',
              color: '#0f172a',
              borderRadius: 18,
              fontSize: 15,
              lineHeight: 1.6,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {extractText(step)}
          </div>
        </div>
      );
    case 'assistant_text': {
      // 2026-05-28 hotfix S · 检 isFallback 走 banner 样式 + 重试按钮(按 fallbackKind 分色)
      const output = step.output as
        | { text?: string; isFallback?: boolean; fallbackKind?: string; originalError?: string | null }
        | null;
      if (output?.isFallback === true) {
        const STYLE: Record<string, { bg: string; border: string; color: string; icon: string }> = {
          llm_error: { bg: '#fef2f2', border: '#fca5a5', color: '#991b1b', icon: '⚠️' },
          maxsteps_truncate: { bg: '#fffbeb', border: '#fcd34d', color: '#92400e', icon: '⏸️' },
          silent: { bg: '#fefce8', border: '#fde047', color: '#854d0e', icon: '🤔' },
        };
        const s = STYLE[output?.fallbackKind ?? 'silent'] ?? STYLE.silent;
        return (
          <div
            style={{
              alignSelf: 'stretch',
              margin: '8px 0',
              padding: '12px 14px',
              background: s.bg,
              border: `1.5px solid ${s.border}`,
              borderRadius: 10,
              color: s.color,
              fontSize: 13,
              lineHeight: 1.6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <span style={{ fontSize: 16 }}>{s.icon}</span>
              <div style={{ flex: 1, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {output?.text ?? extractText(step)}
              </div>
            </div>
            {onRetry && (
              <button
                onClick={onRetry}
                style={{
                  marginTop: 8,
                  padding: '4px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  background: 'white',
                  border: `1px solid ${s.border}`,
                  borderRadius: 6,
                  color: s.color,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                🔁 重试上一条
              </button>
            )}
          </div>
        );
      }
      return (
        <div
          style={{
            alignSelf: 'flex-start',
            maxWidth: 'min(95%, 820px)',
          }}
        >
          <div
            style={{
              fontSize: 15,
              lineHeight: 1.75,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              color: '#0f172a',
            }}
          >
            {extractText(step)}
          </div>
        </div>
      );
    }
    case 'thought':
      return (
        <details
          style={{
            alignSelf: 'flex-start',
            maxWidth: '100%',
            fontSize: 13,
            color: '#9ca3af',
          }}
        >
          <summary
            style={{
              cursor: 'pointer',
              padding: '4px 0',
              userSelect: 'none',
            }}
          >
            💭 思考过程
          </summary>
          <div
            style={{
              marginTop: 8,
              padding: '12px 16px',
              background: '#fafafa',
              borderRadius: 8,
              color: '#6b7280',
              fontStyle: 'italic',
              whiteSpace: 'pre-wrap',
              fontSize: 13,
              lineHeight: 1.6,
            }}
          >
            {extractText(step)}
          </div>
        </details>
      );
    case 'tool_call':
      return (
        <div
          style={{
            alignSelf: 'flex-start',
            fontSize: 12,
            color: '#6b7280',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 0',
          }}
        >
          <span style={{ color: '#9ca3af' }}>🔧 调用</span>
          <code
            style={{
              background: '#f4f4f4',
              padding: '2px 8px',
              borderRadius: 6,
              fontSize: 12,
              color: '#374151',
            }}
          >
            {step.toolName}
          </code>
        </div>
      );
    case 'tool_result':
      return (
        <details
          style={{
            alignSelf: 'flex-start',
            maxWidth: '100%',
            fontSize: 12,
          }}
        >
          <summary
            style={{
              color: step.errorMsg ? '#dc2626' : '#10b981',
              cursor: 'pointer',
              userSelect: 'none',
              padding: '2px 0',
            }}
          >
            {step.errorMsg ? '❌' : '✓'} {step.toolName}
          </summary>
          <pre
            style={{
              marginTop: 8,
              padding: '12px 16px',
              background: step.errorMsg ? '#fef2f2' : '#f9fafb',
              borderRadius: 8,
              fontSize: 11,
              maxHeight: 240,
              overflow: 'auto',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
              color: '#374151',
              border: '1px solid #f3f4f6',
            }}
          >
            {step.errorMsg ?? JSON.stringify(step.output, null, 2)}
          </pre>
        </details>
      );
    case 'step_change': {
      // 2026-05-27 hotfix U · 从灰细线改为亮色 pill,让用户一眼看到进入哪一步
      const out = step.output as { step?: string } | null;
      const STEP_LABEL: Record<string, string> = {
        brief: '🎯 选题',
        mediaType: '🧭 类型',
        generate: '✨ 生成',
        media: '🎨 媒体',
        publish: '🚀 发布',
        review: '📊 复盘',
      };
      const label = STEP_LABEL[out?.step ?? ''] ?? (out?.step ?? '下一步');
      return (
        <div style={{ alignSelf: 'center', padding: '12px 0' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 18px',
              background: '#ecfdf5', // emerald-50
              border: '1.5px solid #6ee7b7', // emerald-300
              borderRadius: 999,
              color: '#047857', // emerald-700
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            → 进入 {label}
          </div>
        </div>
      );
    }
    case 'error':
      return (
        <div
          style={{
            alignSelf: 'flex-start',
            maxWidth: '100%',
            padding: '12px 16px',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 8,
            color: '#b91c1c',
            fontSize: 13,
            lineHeight: 1.6,
          }}
        >
          ⚠️ {step.errorMsg ?? extractText(step) ?? '未知错误'}
        </div>
      );
    default:
      return null;
  }
}
