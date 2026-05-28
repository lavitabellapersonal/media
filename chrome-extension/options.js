// 2026-05-29 v3.2.0 · 极简设置页 JS
// 不再保存 backendUrl(写死) · 不再让用户填 token · 全部走 OAuth
// 唯一职责:显示当前连接状态 + 提供「连接 / 断开」两个按钮

const $ = (id) => document.getElementById(id);

async function send(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (resp) => resolve(resp));
  });
}

async function refreshStatus() {
  const statusEl = $('connect-status');
  const connectBtn = $('connect-btn');
  const disconnectBtn = $('disconnect-btn');
  const actionStatus = $('action-status');
  actionStatus.innerHTML = '';

  const cfg = await send({ type: 'get-config' });
  if (cfg?.hasToken) {
    statusEl.className = 'badge ok';
    statusEl.textContent = '✓ 已连接 @' + (cfg.username || '未知用户');
    connectBtn.style.display = 'none';
    disconnectBtn.style.display = 'inline-block';
  } else {
    statusEl.className = 'badge warn';
    statusEl.textContent = '⚠️ 未连接';
    connectBtn.style.display = 'inline-block';
    disconnectBtn.style.display = 'none';
  }
}

$('connect-btn').addEventListener('click', async () => {
  const actionStatus = $('action-status');
  const btn = $('connect-btn');
  btn.disabled = true;
  btn.textContent = '⏳ 跳转浏览器中...';
  actionStatus.innerHTML = '<div class="status info">浏览器弹窗已打开 · 完成授权后会自动回来</div>';

  const resp = await send({ type: 'oauth-connect' });
  btn.disabled = false;
  btn.textContent = '🔗 连接账号';

  if (resp.ok) {
    actionStatus.innerHTML =
      `<div class="status ok">✅ 连接成功 · 已绑定 @${resp.username || '用户'}</div>`;
    await refreshStatus();
  } else {
    actionStatus.innerHTML =
      `<div class="status err">❌ 连接失败 · ${resp.error}</div>`;
  }
});

$('disconnect-btn').addEventListener('click', async () => {
  if (!confirm('确定断开连接？断开后插件无法用，需要重新点「连接账号」。')) return;
  const actionStatus = $('action-status');
  await send({ type: 'oauth-disconnect' });
  actionStatus.innerHTML = '<div class="status ok">✅ 已断开 · 旧 token 已清空</div>';
  await refreshStatus();
});

refreshStatus();
