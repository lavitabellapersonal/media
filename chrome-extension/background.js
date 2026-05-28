// background service worker (Chrome MV3)
//
// 2026-05-29 v3.2.0 · 简化:
//   - 后端 URL 写死 https://xhs.tongxinyiliao.com · 用户不再需要填地址
//   - Token 通过 OAuth 自动获取(popup「连接账号」→ chrome.identity → v3 连接页 → 自动 redirect 回扩展)
//   - 老版本 v11 P2 用户的 storage.sync.apiToken 仍兼容 · 0 中断升级

const BACKEND_URL = 'https://xhs.tongxinyiliao.com';

/**
 * 取扩展配置 · 返回 { backendUrl, apiToken } 或 throw 友好错误
 * 没设置 token 时 throw NOT_CONFIGURED · popup 可识别后引导用户点「连接账号」
 */
async function getConfig() {
  const cfg = await chrome.storage.sync.get(['apiToken']);
  const apiToken = cfg.apiToken ?? '';
  if (!apiToken) {
    const e = new Error('插件还没连接账号 · 请点扩展图标 → 「🔗 连接账号」');
    e.code = 'NOT_CONFIGURED';
    throw e;
  }
  return { backendUrl: BACKEND_URL, apiToken };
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

  // 2026-05-23 v11 P2 · popup 查配置
  if (msg.type === 'get-config') {
    chrome.storage.sync.get(['apiToken', 'connectedUsername'], (cfg) => {
      sendResponse({
        ok: true,
        backendUrl: BACKEND_URL,
        hasToken: !!cfg.apiToken,
        username: cfg.connectedUsername ?? '',
      });
    });
    return true;
  }

  if (msg.type === 'open-options') {
    chrome.runtime.openOptionsPage(() => sendResponse({ ok: true }));
    return true;
  }

  // 2026-05-29 v3.2.0 · OAuth 连接账号 · 用 chrome.identity.launchWebAuthFlow 自动完成
  if (msg.type === 'oauth-connect') {
    const extId = chrome.runtime.id;
    const url = `${BACKEND_URL}/extension/connect?ext_id=${extId}`;
    chrome.identity.launchWebAuthFlow(
      { url, interactive: true },
      (redirectUrl) => {
        if (chrome.runtime.lastError || !redirectUrl) {
          sendResponse({
            ok: false,
            error: chrome.runtime.lastError?.message ?? '连接已取消',
          });
          return;
        }
        // redirectUrl 例:https://<ext_id>.chromiumapp.org/oauth?token=xxx&username=yyy
        try {
          const u = new URL(redirectUrl);
          const token = u.searchParams.get('token');
          const username = u.searchParams.get('username') ?? '';
          if (!token) {
            sendResponse({ ok: false, error: '回调缺 token 参数' });
            return;
          }
          chrome.storage.sync.set(
            { apiToken: token, connectedUsername: username },
            () => sendResponse({ ok: true, username }),
          );
        } catch (e) {
          sendResponse({ ok: false, error: '解析回调 URL 失败: ' + String(e) });
        }
      },
    );
    return true; // async
  }

  // 2026-05-29 v3.2.0 · 断开连接 · 清 storage 让 popup 重新走 connect
  if (msg.type === 'oauth-disconnect') {
    chrome.storage.sync.remove(['apiToken', 'connectedUsername'], () =>
      sendResponse({ ok: true }),
    );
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
