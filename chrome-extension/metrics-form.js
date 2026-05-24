// 2026-05-23 v11 P2 · 浮窗手填表单
//
// 流程:
//   1. popup 「✏️ 手填」点击 → chrome.tabs.create({url: 'metrics-form.html?postId=X&title=Y'})
//   2. 本页加载 · 从 URL query 拿 postId + title · 显示 post 信息
//   3. 用户 a) 整段粘贴 → 自动解析 12 字段
//      b) 一项项填
//   4. 点「提交」 → chrome.runtime.sendMessage 给 background → 走 metrics.importOne
//   5. 显示 CES + verdict + 关闭按钮

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const POST_ID = params.get('postId');
const POST_TITLE = params.get('title');
const POST_FORM = params.get('contentForm');

// 显示 post 信息
if (POST_ID) {
  $('post-info').style.display = 'block';
  $('post-info').innerHTML =
    `📌 当前笔记:<strong>${POST_TITLE ?? POST_ID}</strong>` +
    (POST_FORM ? ` · ${POST_FORM}` : '');
}

// ============ 整段粘贴自动解析 ============
//
// 小红书 creator 后台数据页文案各种各样 · 我们用一组「关键词 → 字段」的正则:
//   匹配规则:在「标签词后的下一个数字」就是该字段的值
//   兼容多语言/格式:支持「曝光: 566」「曝光 566」「曝光\n566」
//
const PARSE_RULES = [
  { field: 'impressions', keys: ['曝光量', '曝光', '展示', 'impressions', '推荐曝光'] },
  { field: 'views', keys: ['观看量', '观看', '阅读', 'views'] },
  { field: 'coverCtr', keys: ['封面点击率', '点击率', 'CTR'], isPercent: true },
  { field: 'likes', keys: ['点赞数', '点赞', 'likes'] },
  { field: 'comments', keys: ['评论数', '评论', 'comments'] },
  { field: 'saves', keys: ['收藏数', '收藏', 'saves'] },
  { field: 'follows', keys: ['涨粉', '新增粉丝', '关注', 'follows'] },
  { field: 'shares', keys: ['分享', '转发', 'shares'] },
  { field: 'avgWatchSeconds', keys: ['人均观看时长', '平均观看', '人均观看', '完播时长'] },
];

function parsePastedText(text) {
  const cleaned = text.replace(/\r/g, '').trim();
  const found = {};
  for (const rule of PARSE_RULES) {
    for (const key of rule.keys) {
      // 匹配「关键词后面的第一个数字」· 兼容中文冒号 / 空格 / 换行
      const re = new RegExp(
        `${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[::]?\\s*([\\d,.]+)\\s*(%|秒|s)?`,
        'i',
      );
      const m = cleaned.match(re);
      if (m) {
        let val = parseFloat(m[1].replace(/,/g, ''));
        if (isNaN(val)) continue;
        // 百分比字段:粘贴的可能是「3.7%」或「0.037」
        if (rule.isPercent && (m[2] === '%' || val > 1)) {
          val = val / 100;
        }
        found[rule.field] = val;
        break; // 命中一个 key 就行
      }
    }
  }
  return found;
}

$('parse-btn').addEventListener('click', () => {
  const text = $('paste-area').value;
  if (!text.trim()) {
    setStatus('warn', '请先粘贴文本到上方文本框');
    return;
  }
  const parsed = parsePastedText(text);
  const fields = Object.keys(parsed);
  if (fields.length === 0) {
    setStatus('warn', '没识别到任何字段 · 看下文本格式 · 或者一项项手填');
    return;
  }
  for (const f of fields) {
    const input = $(f);
    if (input) {
      // coverCtr 在表单里是百分比显示(0-100)
      if (f === 'coverCtr') {
        input.value = (parsed[f] * 100).toFixed(2);
      } else {
        input.value = parsed[f];
      }
    }
  }
  setStatus('ok', `✓ 解析出 ${fields.length} 个字段:${fields.join(' / ')}`);
});

$('clear-btn').addEventListener('click', () => {
  $('paste-area').value = '';
  ['impressions', 'views', 'coverCtr', 'likes', 'comments', 'saves', 'follows', 'shares', 'avgWatchSeconds'].forEach(
    (id) => {
      const el = $(id);
      if (el) el.value = el.id === 'likes' || el.id === 'comments' || el.id === 'saves' || el.id === 'follows' || el.id === 'shares' ? '0' : '';
    },
  );
  hideStatus();
});

// ============ 提交 ============

$('submit-btn').addEventListener('click', async () => {
  if (!POST_ID) {
    setStatus('err', '没找到 postId · 关闭本页重新从插件 popup 点「手填」');
    return;
  }
  const impressions = parseInt($('impressions').value, 10);
  const views = parseInt($('views').value, 10);
  if (!impressions || impressions < 0) {
    setStatus('err', '「曝光」必填且 > 0');
    return;
  }
  if (isNaN(views) || views < 0) {
    setStatus('err', '「观看」必填(可以是 0)');
    return;
  }

  const coverCtrInput = $('coverCtr').value;
  const coverCtr = coverCtrInput ? parseFloat(coverCtrInput) / 100 : null;
  const avgWatchInput = $('avgWatchSeconds').value;
  const avgWatchSeconds = avgWatchInput ? parseFloat(avgWatchInput) : null;

  const payload = {
    postId: POST_ID,
    impressions,
    views,
    coverCtr,
    likes: parseInt($('likes').value, 10) || 0,
    comments: parseInt($('comments').value, 10) || 0,
    saves: parseInt($('saves').value, 10) || 0,
    follows: parseInt($('follows').value, 10) || 0,
    shares: parseInt($('shares').value, 10) || 0,
    avgWatchSeconds,
    source: 'plugin-form',
  };

  $('submit-btn').disabled = true;
  $('submit-btn').textContent = '⏳ 提交中…';
  setStatus('warn', '⏳ 提交到 v3 · 跑 7 死法识别…');

  try {
    const resp = await chrome.runtime.sendMessage({
      type: 'sync-import-manual',
      ...payload,
    });
    if (!resp?.ok) {
      setStatus('err', `❌ ${resp?.error?.slice(0, 200) ?? '提交失败'}`);
      $('submit-btn').disabled = false;
      $('submit-btn').textContent = '📤 提交到 v3';
      return;
    }
    const r = resp.data;
    let html =
      `✅ 已同步 · CES <strong>${r.metrics.cesScore}</strong> ${r.metrics.cesLabel}`;
    if (r.humanSampleCreated) {
      html += `<br/>🎉 CES > 30 · 已自动反哺到样本库 · 下次生成会学这种成功模式`;
    }
    if (r.verdicts && r.verdicts.length > 0) {
      html += `<br/>⚠️ 发现 ${r.verdicts.length} 个死法:<ul class="verdict-list">`;
      for (const v of r.verdicts) {
        html += `<li><strong>${v.verdict}</strong>(${v.severity}):${v.reason}<br/><span style="color:#64748b">建议:${v.suggestion}</span></li>`;
      }
      html += `</ul>`;
    }
    setStatus('ok', html);
    $('submit-btn').textContent = '✓ 已提交 · 可关闭';
  } catch (err) {
    setStatus('err', `❌ ${err.message ?? err}`);
    $('submit-btn').disabled = false;
    $('submit-btn').textContent = '📤 提交到 v3';
  }
});

$('cancel-btn').addEventListener('click', () => {
  window.close();
});

// ============ helper ============

function setStatus(type, html) {
  const el = $('status');
  el.style.display = 'block';
  el.className = `status ${type}`;
  el.innerHTML = html;
}

function hideStatus() {
  $('status').style.display = 'none';
}
