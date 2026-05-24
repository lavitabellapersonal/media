// chrome-extension/adapters/common.js · v3.0.0
//
// 极简助手 · 不点 DOM · 只做剪贴板预备 + 多步向导 panel
//
// 公共工具挂 window.__xhs 命名空间 · 被 content.js 主入口用。

(() => {
  if (window.__xhs) return; // 防重复注入

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /// 写剪贴板(navigator.clipboard.writeText · 需 user gesture · 由 [下一步] click handler 触发)
  async function writeClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('[小红书助手] writeClipboard 失败:', e);
      return false;
    }
  }

  /// 跟 background 通信(同 v2 · 简化)
  function reportProgress(step, msg, ok = true) {
    try {
      chrome.runtime.sendMessage({
        type: 'content-progress',
        payload: { step, msg, ok, ts: Date.now() },
      });
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line no-console
    console.log(`[小红书助手] ${ok ? '✓' : '❌'} ${step}: ${msg}`);
  }

  /// 简短 toast(用于错误提示等)· panel 持久 / toast 一闪
  function showToast(text, type = 'info', durationMs = 4000) {
    let c = document.getElementById('__xhs-helper-toast');
    if (!c) {
      c = document.createElement('div');
      c.id = '__xhs-helper-toast';
      c.style.cssText =
        'position:fixed;top:16px;right:16px;z-index:999998;display:flex;flex-direction:column;gap:8px;pointer-events:none;';
      document.body.appendChild(c);
    }
    const colors = {
      info: { bg: '#dbeafe', border: '#3b82f6', fg: '#1e40af' },
      ok: { bg: '#dcfce7', border: '#16a34a', fg: '#14532d' },
      warn: { bg: '#fef3c7', border: '#ca8a04', fg: '#78350f' },
      err: { bg: '#fee2e2', border: '#dc2626', fg: '#7f1d1d' },
    };
    const { bg, border, fg } = colors[type] || colors.info;
    const el = document.createElement('div');
    el.style.cssText = `background:${bg};border-left:4px solid ${border};color:${fg};padding:10px 14px;border-radius:6px;font:13px/1.5 -apple-system,"PingFang SC",sans-serif;max-width:360px;box-shadow:0 4px 12px rgba(0,0,0,0.1);pointer-events:auto;white-space:pre-line;`;
    el.textContent = text;
    c.appendChild(el);
    if (durationMs > 0) setTimeout(() => el.remove(), durationMs);
    return el;
  }

  // ============== 多步向导 Panel(v3.0.0 核心 UI)==============

  /**
   * 显示多步向导 panel · 右下浮动
   * config = {
   *   postSummary: string,   // 顶部摘要
   *   steps: [{title, body, ctaLabel, skipLabel?, onEnter?, isFinal?}],
   *   payload: {...},        // 传给 onEnter 回调
   *   storageKey: string,    // 当前 step idx 存哪(默认 'xhs-guide-step')
   * }
   */
  async function showGuide(config) {
    const { steps, payload, postSummary } = config;
    const storageKey = config.storageKey || 'xhs-guide-step';
    if (!Array.isArray(steps) || steps.length === 0) {
      // eslint-disable-next-line no-console
      console.warn('[showGuide] steps 为空,不显示 panel');
      return;
    }

    // 从 chrome.storage 恢复 idx(刷新页面也不丢)
    let currentIdx = 0;
    try {
      const stored = await new Promise((resolve) => {
        chrome.storage.local.get([storageKey], (r) => resolve(r));
      });
      const v = stored?.[storageKey];
      if (typeof v === 'number' && v >= 0 && v < steps.length) currentIdx = v;
    } catch {
      /* ignore */
    }

    // 进入步骤(可能调 onEnter)
    async function enterStep(idx) {
      if (idx >= steps.length) {
        closeGuide();
        return;
      }
      currentIdx = idx;
      try {
        chrome.storage.local.set({ [storageKey]: idx });
      } catch {
        /* ignore */
      }
      const step = steps[idx];
      if (step.onEnter) {
        try {
          await step.onEnter(window.__xhs, payload);
        } catch (e) {
          // eslint-disable-next-line no-console
          console.warn('[showGuide] onEnter 失败:', e);
        }
      }
      renderPanel();
    }

    function closeGuide() {
      try {
        chrome.storage.local.remove([storageKey]);
      } catch {
        /* ignore */
      }
      const p = document.getElementById('__xhs-helper-guide');
      if (p) p.remove();
    }

    function ensurePanel() {
      let p = document.getElementById('__xhs-helper-guide');
      if (p) return p;
      p = document.createElement('div');
      p.id = '__xhs-helper-guide';
      p.style.cssText = `
        position: fixed;
        right: 16px;
        bottom: 16px;
        width: 380px;
        background: #fff;
        border: 2px solid #ea580c;
        border-radius: 12px;
        padding: 14px 16px;
        font-family: -apple-system, "PingFang SC", sans-serif;
        font-size: 13px;
        line-height: 1.55;
        color: #1f2937;
        box-shadow: 0 12px 36px rgba(0,0,0,0.18);
        z-index: 999999;
      `;
      document.body.appendChild(p);
      return p;
    }

    function progressDots(idx, total) {
      let s = '';
      for (let i = 0; i < total; i++) {
        s += i <= idx ? '●' : '○';
      }
      return s;
    }

    function renderPanel() {
      const p = ensurePanel();
      const step = steps[currentIdx];
      const total = steps.length;

      // 用 payload 字段填占位符 {title}/{bodyHead}/{outputDir}/{tagsLine}/...
      function interpolate(s) {
        if (!s) return '';
        return s
          .replace(/\{title\}/g, escapeHtml(payload?.title ?? ''))
          .replace(
            /\{bodyHead\}/g,
            escapeHtml((payload?.body ?? '').slice(0, 60)),
          )
          .replace(/\{outputDir\}/g, escapeHtml(payload?.outputDir ?? ''))
          .replace(
            /\{outputDirTail\}/g,
            escapeHtml((payload?.outputDir ?? '').split('/').slice(-2).join('/')),
          )
          .replace(/\{postId\}/g, escapeHtml(payload?.postId ?? ''))
          .replace(
            /\{tagsLine\}/g,
            escapeHtml(
              (payload?.tags ?? []).map((t) => `#${t}`).join(' '),
            ),
          )
          .replace(
            /\{imageCount\}/g,
            String(
              (payload?.images ?? []).length +
                (payload?.coverImage ? 1 : 0),
            ),
          )
          .replace(/\{contentForm\}/g, escapeHtml(payload?.contentForm ?? ''));
      }

      const title = interpolate(step.title);
      const body = interpolate(step.body);
      const cta = step.ctaLabel || '下一步';
      const skipLabel = step.skipLabel || null;
      const isFinal = !!step.isFinal;

      p.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <div style="font-weight:700;color:#ea580c;font-size:13px;">
            🤖 小红书助手 v3.0.0 · ${currentIdx + 1}/${total}
          </div>
          <span style="font-size:11px;color:#9ca3af;cursor:pointer;" data-action="reset" title="重置向导">↻</span>
        </div>
        ${
          postSummary
            ? `<div style="font-size:11px;color:#6b7280;margin-bottom:8px;border-bottom:1px dashed #e5e7eb;padding-bottom:6px;">${escapeHtml(postSummary)}</div>`
            : ''
        }
        <div style="font-weight:600;color:#1f2937;margin-bottom:6px;font-size:14px;">${title}</div>
        <div style="color:#374151;margin-bottom:12px;">${body}</div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button data-action="next" style="
            flex:1;
            padding:8px 14px;
            background:${isFinal ? '#16a34a' : '#0f172a'};
            color:#fff;
            border:none;
            border-radius:8px;
            font:600 13px -apple-system,sans-serif;
            cursor:pointer;
          ">${cta}</button>
          ${
            skipLabel
              ? `<button data-action="skip" style="padding:8px 12px;background:#fff;color:#6b7280;border:1px solid #d1d5db;border-radius:8px;font:12px -apple-system,sans-serif;cursor:pointer;">${skipLabel}</button>`
              : ''
          }
        </div>
        <div style="margin-top:10px;font-size:13px;color:#9ca3af;letter-spacing:2px;text-align:center;">
          ${progressDots(currentIdx, total)} (${currentIdx + 1}/${total})
        </div>
      `;

      // 绑定按钮(必须用 click handler 触发剪贴板写入 · 才有 user gesture)
      const nextBtn = p.querySelector('[data-action="next"]');
      if (nextBtn) {
        nextBtn.addEventListener('click', async () => {
          if (isFinal) {
            closeGuide();
            return;
          }
          await enterStep(currentIdx + 1);
        });
      }
      const skipBtn = p.querySelector('[data-action="skip"]');
      if (skipBtn) {
        skipBtn.addEventListener('click', async () => {
          await enterStep(currentIdx + 1);
        });
      }
      const resetBtn = p.querySelector('[data-action="reset"]');
      if (resetBtn) {
        resetBtn.addEventListener('click', async () => {
          if (confirm('重置向导到第 1 步?')) {
            await enterStep(0);
          }
        });
      }
    }

    // 启动:进入当前 step(可能是 0,也可能是恢复的值)
    await enterStep(currentIdx);
  }

  function escapeHtml(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ============== 暴露到 window.__xhs ==============

  window.__xhs = {
    sleep,
    writeClipboard,
    reportProgress,
    showToast,
    showGuide,
    escapeHtml,
  };

  // eslint-disable-next-line no-console
  console.log(
    '[小红书助手] common.js loaded · v3.0.0(极简助手 · 剪贴板 + 多步向导)',
  );
})();
