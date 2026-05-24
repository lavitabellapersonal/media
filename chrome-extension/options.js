// 2026-05-23 v11 P2 · 插件设置页 JS
// 存:chrome.storage.sync.set({ backendUrl, apiToken })
// 测连接:POST {backendUrl}/api/extension/ping with Authorization: Bearer {apiToken}

const $ = (id) => document.getElementById(id);

// === 初始化:从 storage 加载已存配置 ===
async function load() {
  const cfg = await chrome.storage.sync.get(['backendUrl', 'apiToken']);
  $('backend-url').value = cfg.backendUrl ?? 'http://localhost:3003';
  $('api-token').value = cfg.apiToken ?? '';
}

// === 测试连接 ===
async function testConnection() {
  const backendUrl = $('backend-url').value.trim().replace(/\/+$/, '');
  const apiToken = $('api-token').value.trim();
  const statusEl = $('test-status');
  statusEl.style.display = 'block';

  if (!backendUrl) {
    statusEl.className = 'status err';
    statusEl.innerHTML = '❌ 请填后端地址';
    return;
  }
  if (!apiToken) {
    statusEl.className = 'status err';
    statusEl.innerHTML = '❌ 请填 API Token(去 v3 → 🔌 浏览器插件生成)';
    return;
  }

  statusEl.className = 'status info';
  statusEl.innerHTML = '⏳ 测试中…';
  $('test-btn').disabled = true;

  try {
    const res = await fetch(`${backendUrl}/api/extension/ping`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
    });
    if (!res.ok) {
      const text = await res.text();
      let msg = `HTTP ${res.status}`;
      try {
        const j = JSON.parse(text);
        if (j.error) msg = j.error;
      } catch {
        msg = text.slice(0, 200);
      }
      statusEl.className = 'status err';
      statusEl.innerHTML = `❌ 连接失败 · ${msg}<br/>检查:<br/>• 后端地址是否正确(不带尾斜杠)<br/>• Token 是否复制完整 / 是否已撤销`;
      return;
    }
    const data = await res.json();
    if (!data.ok) {
      statusEl.className = 'status err';
      statusEl.innerHTML = `❌ ${data.error ?? '未知错误'}`;
      return;
    }
    statusEl.className = 'status ok';
    statusEl.innerHTML =
      `✅ 连接成功<br/>` +
      `• 用户:<strong>${data.user.displayName ?? data.user.username}</strong> (@${data.user.username})<br/>` +
      `• 小红书账号:<strong>${data.account?.name ?? '(未设置)'}</strong><br/>` +
      `• Token 标签:${data.tokenLabel ?? '(无)'}`;
  } catch (err) {
    statusEl.className = 'status err';
    statusEl.innerHTML =
      `❌ 网络错误 · ${err.message ?? err}<br/>` +
      `检查:<br/>• 后端是否真的在跑(浏览器打开 ${backendUrl}/login 应该出现登录页)<br/>` +
      `• 公网部署是否用 HTTPS(http 调 https 会被 Chrome block)`;
  } finally {
    $('test-btn').disabled = false;
  }
}

// === 保存配置 ===
async function saveConfig() {
  const backendUrl = $('backend-url').value.trim().replace(/\/+$/, '');
  const apiToken = $('api-token').value.trim();
  const statusEl = $('test-status');
  statusEl.style.display = 'block';

  if (!backendUrl) {
    statusEl.className = 'status err';
    statusEl.innerHTML = '❌ 请填后端地址';
    return;
  }
  if (!apiToken) {
    statusEl.className = 'status warn';
    statusEl.innerHTML = '⚠️ Token 为空 · 保存后插件无法用';
    // 仍然保存
  }

  await chrome.storage.sync.set({ backendUrl, apiToken });
  statusEl.className = 'status ok';
  statusEl.innerHTML = '💾 配置已保存 · 现在可以点 popup 用插件了';
}

// === Preset 按钮 ===
document.querySelectorAll('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    $('backend-url').value = btn.dataset.preset;
  });
});

$('test-btn').addEventListener('click', testConnection);
$('save-btn').addEventListener('click', saveConfig);

load();
