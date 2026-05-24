// background service worker (Chrome MV3)
//
// 2026-05-23 v11 P2 · 重构:
//   - 后端地址不再硬编码 · 从 chrome.storage.sync 读 backendUrl
//   - 认证用 API token(Authorization: Bearer xhs_ext_xxx)· 不依赖 cookie
//   - 没设置 backendUrl/apiToken 时所有 v3 调用返回友好 error · 引导用户去 options
//
// 责任:
//   1. 跟 v3 系统 HTTP 通信(content script CORS 受限,绕过)
//   2. 把 popup 拿到的 payload 暂存到 chrome.storage.local
//   3. 接 popup → "开始发布"指令 → 打开创作中心标签页

const DEFAULT_BACKEND_URL = 'http://localhost:3003';

/**
 * 取扩展配置 · 返回 { backendUrl, apiToken } 或 throw 友好错误
 * 没设置 token 时返回 ConfigError · popup 可识别后引导用户去 options
 */
async function getConfig() {
  const cfg = await chrome.storage.sync.get(['backendUrl', 'apiToken']);
  const backendUrl = (cfg.backendUrl ?? DEFAULT_BACKEND_URL).replace(/\/+$/, '');
  const apiToken = cfg.apiToken ?? '';
  if (!apiToken) {
    const e = new Error(
      '插件未配置 API Token · 请点扩展图标 → 右键 → 「选项」 · 填入 v3 后端 URL + Token',
    );
    e.code = 'NOT_CONFIGURED';
    throw e;
  }
  return { backendUrl, apiToken };
}

/**
 * 带 token 的 trpc fetch · 自动拼 URL + 加 Authorization 头
 * trpc 路径模式:GET /api/trpc/foo.bar?input=... · POST /api/trpc/foo.bar(body 在 .input)
 */
async function trpcFetch(procedurePath, opts = {}) {
  const { backendUrl, apiToken } = await getConfig();
  const url = `${backendUrl}/api/trpc/${procedurePath}`;
  const init = {
    method: opts.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      ...(opts.headers ?? {}),
    },
  };
  if (opts.body) {
    init.headers['Content-Type'] = 'application/json';
    init.body = typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body);
  }
  const res = await fetch(opts.queryStr ? `${url}?${opts.queryStr}` : url, init);
  if (!res.ok) {
    const text = await res.text();
    let detail = text.slice(0, 200);
    try {
      const j = JSON.parse(text);
      detail = j.error?.json?.message ?? j.error?.message ?? j.error ?? detail;
    } catch {}
    if (res.status === 401) {
      const e = new Error(`v3 API 401 · Token 可能已撤销或过期 · 请去插件「选项」重新连接`);
      e.code = 'UNAUTHORIZED';
      throw e;
    }
    throw new Error(`v3 API ${res.status}: ${detail}`);
  }
  const json = await res.json();
  if (json.error) {
    throw new Error(json.error.json?.message ?? json.error.message ?? 'unknown tRPC error');
  }
  return json.result?.data?.json ?? json.result?.data ?? json;
}

// listen popup / content script 的消息
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'fetch-payload') {
    fetchPayload(msg.postId)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: String(err.message ?? err), code: err.code }));
    return true;
  }

  if (msg.type === 'fetch-frequency') {
    fetchFrequency()
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: String(err.message ?? err), code: err.code }));
    return true;
  }

  if (msg.type === 'fetch-recent-posts') {
    fetchRecentPosts()
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: String(err.message ?? err), code: err.code }));
    return true;
  }

  if (msg.type === 'stage-and-open') {
    chrome.storage.local.set({ stagedPayload: msg.payload }, () => {
      chrome.tabs.create({
        url: 'https://creator.xiaohongshu.com/publish/publish?source=official',
        active: true,
      });
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === 'content-ready') {
    chrome.storage.local.get('stagedPayload', (result) => {
      sendResponse({ ok: true, payload: result.stagedPayload ?? null });
      if (result.stagedPayload) {
        chrome.storage.local.remove('stagedPayload');
      }
    });
    return true;
  }

  if (msg.type === 'content-progress') {
    chrome.runtime.sendMessage({ type: 'progress', ...msg.payload }).catch(() => {});
  }

  // 2026-05-22 v11 P1.D · 数据同步分区
  if (msg.type === 'fetch-published-for-sync') {
    fetchPublishedForSync()
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: String(err.message ?? err), code: err.code }));
    return true;
  }

  if (msg.type === 'sync-fetch-metrics') {
    fetchAndImportMetrics(msg.postId)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: String(err.message ?? err), code: err.code }));
    return true;
  }

  if (msg.type === 'sync-import-manual') {
    importMetricsToV3(msg)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: String(err.message ?? err), code: err.code }));
    return true;
  }

  // 2026-05-23 v11 P2 · 新增:popup 查配置 / 打开 options
  if (msg.type === 'get-config') {
    chrome.storage.sync.get(['backendUrl', 'apiToken'], (cfg) => {
      sendResponse({
        ok: true,
        backendUrl: (cfg.backendUrl ?? DEFAULT_BACKEND_URL).replace(/\/+$/, ''),
        hasToken: !!cfg.apiToken,
      });
    });
    return true;
  }

  if (msg.type === 'open-options') {
    chrome.runtime.openOptionsPage(() => sendResponse({ ok: true }));
    return true;
  }
});

// ============================================================
// fetchers · 全部走 trpcFetch · 自动带 token
// ============================================================

async function fetchPayload(postId) {
  const input = encodeURIComponent(JSON.stringify({ json: { postId } }));
  return trpcFetch('publish.getStagedPayload', { queryStr: `input=${input}` });
}

async function fetchFrequency() {
  return trpcFetch('publish.getPublishFrequency');
}

async function fetchRecentPosts() {
  const input = encodeURIComponent(JSON.stringify({ json: { limit: 10 } }));
  return trpcFetch('posts.list', { queryStr: `input=${input}` });
}

async function fetchPublishedForSync() {
  return trpcFetch('metrics.listPublishedForSync');
}

async function fetchAndImportMetrics(postId) {
  // MVP 阶段不做自动抓 · 引导用户用「手填」
  const tabs = await chrome.tabs.query({ url: ['https://creator.xiaohongshu.com/*'] });
  if (tabs.length === 0) {
    throw new Error(
      '没找到打开的 creator.xiaohongshu.com 标签页 · 请先在 Chrome 打开数据分析页 · 或用「手填」',
    );
  }
  throw new Error(
    'MVP 阶段 · 自动抓功能开发中 · 请用「手填」按钮 · 从打开的 creator 页复制 12 项指标',
  );
}

async function importMetricsToV3(msg) {
  return trpcFetch('metrics.importOne', {
    method: 'POST',
    body: {
      json: {
        postId: msg.postId,
        impressions: msg.impressions ?? 0,
        views: msg.views ?? 0,
        coverCtr: msg.coverCtr ?? undefined,
        likes: msg.likes ?? 0,
        comments: msg.comments ?? 0,
        saves: msg.saves ?? 0,
        follows: msg.follows ?? 0,
        shares: msg.shares ?? 0,
        avgWatchSeconds: msg.avgWatchSeconds ?? undefined,
        source: msg.source ?? 'plugin',
      },
    },
  });
}

// 首次安装时打开 options 引导用户配置
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.runtime.openOptionsPage();
  }
});
