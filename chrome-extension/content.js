// chrome-extension/content.js · v3.0.0 · 极简助手主入口
//
// 1. 拿 stagedPayload(background 已存在 chrome.storage)
// 2. 根据 contentForm 选 3 套步骤之一
// 3. 调 window.__xhs.showGuide 弹浮动多步向导 panel
//
// 不点小红书 DOM · 不切 tab · 不上传文件 · 只:
//   - 适时调 navigator.clipboard.writeText 预备粘贴内容
//   - 给用户文字提示

(() => {
  window.__xhsHelperExtension = '3.0.0';

  // eslint-disable-next-line no-console
  console.log(
    '[小红书助手] content script loaded · v3.0.0(极简助手 · 不点 DOM)',
  );

  const X = window.__xhs;
  if (!X) {
    // eslint-disable-next-line no-console
    console.error(
      '[小红书助手] common.js 没加载 · 检查 manifest content_scripts.js 顺序',
    );
    return;
  }

  // ============== 3 套步骤列表 ==============

  // 共用 · 标题剪贴板 step
  const TITLE_STEP = {
    title: '📋 标题已复制到剪贴板',
    body:
      '点小红书 <b>标题</b> 输入框 → 按 <kbd>⌘V</kbd> 粘贴<br>' +
      '<div style="margin-top:6px;padding:6px 10px;background:#f3f4f6;border-radius:6px;font-size:12px;">' +
      '预览:「{title}」</div>',
    ctaLabel: '✅ 粘完,下一步',
    onEnter: async (X_, payload) => {
      if (payload?.title) await X_.writeClipboard(payload.title);
    },
  };

  // 共用 · 正文+话题剪贴板 step
  const BODY_STEP = {
    title: '📋 正文 + 话题已复制到剪贴板',
    body:
      '点小红书 <b>正文</b> 输入框 → 按 <kbd>⌘V</kbd> 粘贴(已含 #话题)<br>' +
      '<div style="margin-top:6px;padding:6px 10px;background:#f3f4f6;border-radius:6px;font-size:12px;">' +
      '预览:「{bodyHead}…」<br>末尾:{tagsLine}</div>',
    ctaLabel: '✅ 粘完,下一步',
    onEnter: async (X_, payload) => {
      const body = payload?.body || '';
      const tagsLine = (payload?.tags || []).map((t) => `#${t}`).join(' ');
      const combined = tagsLine ? `${body}\n\n${tagsLine}` : body;
      await X_.writeClipboard(combined);
    },
  };

  // 共用 · AIGC 提示 step
  const AIGC_STEP = {
    title: '✅ 选 AIGC 内容类型声明',
    body:
      '位置:<b>内容设置 → 添加内容类型声明 → 下拉</b><br>' +
      '建议选:「AI 创作」或「AI 辅助」<br>' +
      '<span style="font-size:11px;color:#6b7280;">(扩展不自动选 · 你看下拉选项后手工挑)</span>',
    ctaLabel: '✅ 选好,下一步',
    skipLabel: '跳过 · 不勾',
  };

  // 共用 · 最终 step
  const FINAL_STEP = {
    title: '🚀 检查 + 发布',
    body:
      '最后检查所有内容 → 点小红书页面底部 <b>「发布」</b> 按钮<br><br>' +
      '<span style="color:#6b7280;font-size:11px;">' +
      '发布后回 v3 跟 agent 说「已发布」→ 触发 metrics 同步' +
      '</span>',
    ctaLabel: '👋 关闭助手',
    isFinal: true,
  };

  // ===== 视频路径 · 7 步(short_video / long_video) =====
  const VIDEO_STEPS = [
    {
      title: '📍 切到「上传视频」tab',
      body:
        '请点小红书页面 <b>上方的「上传视频」</b> tab<br>' +
        '<span style="font-size:11px;color:#6b7280;">(扩展不自动切 · 你点 · 然后回这里点下一步)</span>',
      ctaLabel: '✅ 切好了,下一步',
    },
    {
      title: '📂 拖入视频文件 short.mp4',
      body:
        'Finder 已为你打开打包目录<br>' +
        '<code style="font-size:11px;">…/{outputDirTail}/short.mp4</code><br>' +
        '把这个文件 <b>拖入小红书页面中央</b>',
      ctaLabel: '✅ 拖完,下一步',
    },
    {
      title: '🖼 自定义封面(可选)',
      body:
        '视频上传完后会出现「设置封面」区<br>' +
        '把 Finder 里的 <b>cover.png</b> 拖到「自定义封面」位置<br>' +
        '<span style="font-size:11px;color:#6b7280;">不拖也行 · 小红书会自动从视频抽帧</span>',
      ctaLabel: '✅ 拖完',
      skipLabel: '跳过 · 用智能推荐',
    },
    TITLE_STEP,
    BODY_STEP,
    AIGC_STEP,
    FINAL_STEP,
  ];

  // ===== 图文路径 · 6 步(image_cards / image_ai) =====
  const IMAGE_STEPS = [
    {
      title: '📍 切到「上传图文」tab',
      body:
        '请点小红书页面 <b>上方的「上传图文」</b> tab<br>' +
        '<span style="font-size:11px;color:#6b7280;">(扩展不自动切)</span>',
      ctaLabel: '✅ 切好了,下一步',
    },
    {
      title: '📂 拖入图片(共 {imageCount} 张)',
      body:
        'Finder 已为你打开打包目录<br>' +
        '<code style="font-size:11px;">…/{outputDirTail}/</code><br>' +
        '把目录里的 <b>cover.png + page-N.png 全选拖入</b><br>' +
        '<span style="font-size:11px;color:#6b7280;">cover 自动放第 1 位 · 顺序无需调整</span>',
      ctaLabel: '✅ 拖完,下一步',
    },
    TITLE_STEP,
    BODY_STEP,
    AIGC_STEP,
    FINAL_STEP,
  ];

  // ===== 长文路径 · 4 步(text)· 只第一步页 · 二级页用户自己做 =====
  const LONGFORM_STEPS = [
    {
      title: '📍 切到「写长文」tab',
      body:
        '请点小红书页面 <b>上方的「写长文」</b> tab<br>' +
        '<span style="font-size:11px;color:#6b7280;">(切完后进入全屏 Word 风格编辑器)</span>',
      ctaLabel: '✅ 切好了,下一步',
    },
    {
      title: '📋 标题已复制到剪贴板',
      body:
        '点编辑器顶部 <b>「输入标题」</b> → <kbd>⌘V</kbd> 粘贴<br>' +
        '<div style="margin-top:6px;padding:6px 10px;background:#f3f4f6;border-radius:6px;font-size:12px;">' +
        '预览:「{title}」</div>',
      ctaLabel: '✅ 粘完,下一步',
      onEnter: async (X_, payload) => {
        if (payload?.title) await X_.writeClipboard(payload.title);
      },
    },
    {
      title: '📋 正文已复制到剪贴板',
      body:
        '点编辑器 <b>「输入文字」</b> → <kbd>⌘V</kbd> 粘贴<br>' +
        '<div style="margin-top:6px;padding:6px 10px;background:#f3f4f6;border-radius:6px;font-size:12px;">' +
        '预览:「{bodyHead}…」</div>',
      ctaLabel: '✅ 粘完,下一步',
      onEnter: async (X_, payload) => {
        if (payload?.body) await X_.writeClipboard(payload.body);
      },
    },
    {
      title: '🚀 点「一键排版」进入下一步',
      body:
        '点编辑器底部的 <b>「一键排版」</b> 按钮 → 进入发布配置页<br>' +
        '<span style="font-size:11px;color:#6b7280;">' +
        '⚠️ 二级页(话题 / AIGC / 发布)本扩展暂未覆盖 · 你手工选 + 点发布<br>' +
        '话题清单:{tagsLine}' +
        '</span>',
      ctaLabel: '👋 关闭助手',
      isFinal: true,
    },
  ];

  const STEPS_BY_FORM = {
    short_video: VIDEO_STEPS,
    long_video: VIDEO_STEPS,
    image_cards: IMAGE_STEPS,
    image_ai: IMAGE_STEPS,
    text: LONGFORM_STEPS,
  };

  // ============== 主流程 ==============

  async function main() {
    // 等小红书 SPA 初次渲染完
    await X.sleep(1500);

    // 拿 stagedPayload
    const resp = await new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage({ type: 'content-ready' }, (r) => resolve(r));
      } catch {
        resolve(null);
      }
    });

    if (!resp || !resp.ok || !resp.payload) {
      // eslint-disable-next-line no-console
      console.log('[小红书助手] 无 staged payload · 不显示向导');
      return;
    }
    const payload = resp.payload;
    const contentForm = payload.contentForm || 'image_cards';

    // eslint-disable-next-line no-console
    console.log(
      `[小红书助手] payload 就绪 · postId=${payload.postId} · contentForm=${contentForm}`,
    );

    const steps = STEPS_BY_FORM[contentForm] || IMAGE_STEPS;
    const postSummary = `《${payload.title || '(未命名)'}》· ${contentForm} · ${payload.postId}`;

    await X.showGuide({
      postSummary,
      steps,
      payload,
      storageKey: `xhs-guide-step-${payload.postId}`,
    });
  }

  main();
})();
