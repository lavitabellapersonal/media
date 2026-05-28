// popup.js · 用户在扩展弹窗里的交互
// 2026-05-29 v3.2.0 · 改造:未连接账号时显示「🔗 连接账号」一键 OAuth · 不再引导手填 token

const $ = (sel) => document.querySelector(sel);

async function send(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (resp) => resolve(resp));
  });
}

// 2026-05-29 v3.2.0 · token 错误时引导重新走 OAuth(替换原引导 options 手填)
function renderTokenError(status, error, code) {
  if (code === 'NOT_CONFIGURED' || code === 'UNAUTHORIZED') {
    status.className = 'status err';
    status.innerHTML =
      `❌ ${error}<br/>` +
      `<button id="reconnect-btn" style="margin-top:6px; padding:4px 10px; font-size:11px; border-radius:4px; border:1px solid #b91c1c; background:#fff; color:#b91c1c; cursor:pointer;">🔗 重新连接账号</button>`;
    setTimeout(() => {
      const btn = document.getElementById('reconnect-btn');
      if (btn)
        btn.addEventListener('click', async () => {
          await send({ type: 'oauth-disconnect' });
          const resp = await send({ type: 'oauth-connect' });
          if (resp.ok) location.reload();
          else alert('连接失败: ' + resp.error);
        });
    }, 50);
    return true;
  }
  return false;
}

// 初始化:检测 v3 + 拉最近 posts + 拉频次
async function init() {
  const status = $('#v3-status');
  const select = $('#post-select');
  const freqArea = $('#freq-area');
  const fetchBtn = $('#fetch-btn');
  const connectArea = $('#connect-area');

  // 2026-05-29 v3.2.0 · 先查配置 · 未连接 token 走 OAuth 流程
  const cfg = await send({ type: 'get-config' });
  if (!cfg?.hasToken) {
    // 显示 connect-area + 隐藏主功能区
    if (connectArea) connectArea.style.display = 'block';
    status.style.display = 'none';
    document.getElementById('connect-btn')?.addEventListener('click', async () => {
      const btn = document.getElementById('connect-btn');
      btn.disabled = true;
      btn.textContent = '⏳ 跳转浏览器中...';
      const resp = await send({ type: 'oauth-connect' });
      if (resp.ok) {
        btn.textContent = '✓ 已连接 @' + (resp.username || '');
        setTimeout(() => location.reload(), 500);
      } else {
        btn.disabled = false;
        btn.textContent = '🔗 连接账号（自动完成 · 无需填地址 / Token）';
        alert('连接失败: ' + resp.error);
      }
    });
    return;
  }

  // 1. 检测 v3 连接
  const freqResp = await send({ type: 'fetch-frequency' });
  if (!freqResp || !freqResp.ok) {
    if (renderTokenError(status, freqResp?.error ?? '未知错误', freqResp?.code)) return;
    status.className = 'status err';
    status.innerHTML = `❌ 连不上 v3 · ${freqResp?.error?.slice(0, 100) ?? '未知错误'}`;
    return;
  }
  status.className = 'status ok';
  status.innerHTML = `✓ v3 已连接 (${cfg.backendUrl.replace(/^https?:\/\//, '')})`;

  // 显示频次警告
  const freq = freqResp.data;
  let freqHtml = `📅 24h 已发: <strong>${freq.count24h}</strong> 篇`;
  if (freq.hardBlock) {
    freqHtml += ` <span style="color:#b91c1c">· 已达阈值 ${freq.threshold.hardBlock},今日不建议再发</span>`;
  } else if (freq.softWarn) {
    freqHtml += ` <span style="color:#92400e">· 接近风控阈值 ${freq.threshold.hardBlock}</span>`;
  } else {
    freqHtml += ` (阈值 ${freq.threshold.hardBlock})`;
  }
  freqArea.innerHTML = freqHtml;

  // 2. 拉最近 posts
  const postsResp = await send({ type: 'fetch-recent-posts' });
  if (!postsResp.ok) {
    select.innerHTML = `<option value="">❌ ${postsResp.error?.slice(0, 50) ?? '加载失败'}</option>`;
    return;
  }
  const posts = postsResp.data ?? [];
  if (posts.length === 0) {
    select.innerHTML = `<option value="">(没有可用 post)</option>`;
    return;
  }
  // 过滤:status 是 brief/critic/done 的都行(还没 published 的)
  const candidates = posts.filter((p) =>
    ['brief', 'generated', 'polishing', 'done', 'critic'].includes(p.status),
  );
  if (candidates.length === 0) {
    select.innerHTML = `<option value="">(最近 ${posts.length} 篇都已发,没有 draft)</option>`;
    return;
  }
  select.innerHTML = candidates
    .map(
      (p) =>
        `<option value="${p.id}">${p.id} · ${(p.title ?? '(无标题)').slice(0, 30)} · ${p.status}</option>`,
    )
    .join('');

  fetchBtn.disabled = freq.hardBlock;
  if (freq.hardBlock) {
    fetchBtn.textContent = '🚫 今日已达发布阈值';
  }
}

// 用户点 "拉取 + 跳转"
$('#fetch-btn').addEventListener('click', async () => {
  const select = $('#post-select');
  const postId = select.value;
  if (!postId) {
    alert('请先选一个 post');
    return;
  }

  const fetchBtn = $('#fetch-btn');
  fetchBtn.disabled = true;
  fetchBtn.textContent = '⏳ 准备发布材料中(打包 5-15s)…';

  const resp = await send({ type: 'fetch-payload', postId });
  if (!resp.ok) {
    fetchBtn.disabled = false;
    fetchBtn.textContent = '2️⃣ 准备发布材料 + 跳转小红书';
    alert('拉取失败:\n' + resp.error);
    return;
  }

  const payload = resp.data;
  if (!payload) {
    fetchBtn.disabled = false;
    fetchBtn.textContent = '2️⃣ 准备发布材料 + 跳转小红书';
    alert('payload 为空');
    return;
  }

  // 显示提示文案
  const notesArea = $('#notes-area');
  if (payload.publishNotes && payload.publishNotes.length > 0) {
    notesArea.innerHTML =
      '<div class="notes">' +
      payload.publishNotes.map((n) => `<div>${n}</div>`).join('') +
      '</div>';
  }

  fetchBtn.textContent = '✓ 材料就绪 · 跳转中…';

  // 发到 background:存 payload + 打开发布页
  await send({ type: 'stage-and-open', payload });

  setTimeout(() => {
    fetchBtn.disabled = false;
    fetchBtn.textContent = '已跳转 · 点 popup 重发布';
  }, 1500);
});

// 2026-05-22 v11 P1.D · 数据同步分区:列已发布笔记 + 抓数据
async function initSyncSection() {
  const syncSelect = $('#sync-post-select');
  const syncResult = $('#sync-result');
  const fetchBtn = $('#sync-fetch-btn');
  const manualBtn = $('#sync-manual-btn');

  // 1. 拉已发布笔记列表
  const resp = await send({ type: 'fetch-published-for-sync' });
  if (!resp.ok) {
    syncSelect.innerHTML = `<option value="">❌ ${resp.error?.slice(0, 50) ?? '加载失败'}</option>`;
    return;
  }
  const posts = resp.data ?? [];
  if (posts.length === 0) {
    syncSelect.innerHTML = `<option value="">(没有已发布笔记可同步)</option>`;
    return;
  }
  syncSelect.innerHTML =
    `<option value="">— 选笔记 —</option>` +
    posts
      .map((p) => {
        const ces = p.cesScore !== null ? ` · CES ${Math.round(p.cesScore)}` : '';
        const synced = p.lastSyncAt
          ? ` · 上次同步 ${new Date(p.lastSyncAt).toLocaleDateString('zh-CN')}`
          : ' · 未同步';
        return `<option value="${p.id}">${(p.title ?? '(无标题)').slice(0, 24)}${ces}${synced}</option>`;
      })
      .join('');

  // 2026-05-23 v11 P2 · 「📊 打开数据页」· 跳到 creator 数据分析页 + 同步弹手填表单
  // 不再尝试硬抓 DOM(小红书 SPA 改 UI 一周就坏)· 改为「打开数据页 + 弹浮窗表单」并行
  fetchBtn.addEventListener('click', async () => {
    const postId = syncSelect.value;
    if (!postId) {
      alert('请先选要同步的笔记');
      return;
    }
    // 找出选中的 post 信息(给表单显示用)
    const selectedOption = syncSelect.options[syncSelect.selectedIndex];
    const labelText = selectedOption?.textContent ?? postId;
    // 1. 打开 creator 数据分析页(供用户对照填)
    chrome.tabs.create({
      url: 'https://creator.xiaohongshu.com/statistics/data-analysis?source=official',
      active: false, // 后台开 · 让用户先填表
    });
    // 2. 同时打开手填表单页(主前台)
    const formUrl = chrome.runtime.getURL(
      `metrics-form.html?postId=${encodeURIComponent(postId)}&title=${encodeURIComponent(labelText)}`,
    );
    chrome.tabs.create({ url: formUrl, active: true });
    syncResult.innerHTML =
      `<div class="status ok">✅ 已打开 2 个 tab:<br/>• 数据分析页(后台)<br/>• 手填表单(主前台)<br/>从数据页复制数字粘贴到表单 · 一键解析 · 30 秒搞定</div>`;
  });

  // 「✏️ 手填」· 直接打开表单页(不去 creator 后台 · 假设用户已经知道数字)
  manualBtn.addEventListener('click', async () => {
    const postId = syncSelect.value;
    if (!postId) {
      alert('请先选要同步的笔记');
      return;
    }
    const selectedOption = syncSelect.options[syncSelect.selectedIndex];
    const labelText = selectedOption?.textContent ?? postId;
    const formUrl = chrome.runtime.getURL(
      `metrics-form.html?postId=${encodeURIComponent(postId)}&title=${encodeURIComponent(labelText)}`,
    );
    chrome.tabs.create({ url: formUrl, active: true });
    syncResult.innerHTML = `<div class="status ok">✅ 已打开手填表单 · 完成后点提交</div>`;
  });
}

// ⚙️ 设置按钮 · 打开 options page
$('#settings-btn')?.addEventListener('click', () => {
  send({ type: 'open-options' });
});

init();
initSyncSection();
