'use client';

// 全局字体缩放 Provider
//
// 痛点(2026-05-14 用户反馈):"字体太小,不利于观看"。
// 现状:全系统 1000+ 处用 inline `fontSize: 13/14/15` 写死,无法逐个改。
// 解决:用 CSS `zoom` 在 body 全局缩放,所有 px / rem / 内联 style 一起按比例放大。
//
// `zoom` 是非标准 CSS,但 Chrome / Safari / Edge / Firefox 126+(2024-05+)都支持。
// 优势:viewport 不变,布局不破,只是视觉变大。

import { useEffect } from 'react';

export type FontScale = 'small' | 'normal' | 'large' | 'xl';

export const FONT_SCALE_VALUES: Record<FontScale, number> = {
  small: 0.9,
  normal: 1.0,
  large: 1.15,
  xl: 1.3,
};

export const FONT_SCALE_LABELS: Record<FontScale, string> = {
  small: '小 · 紧凑',
  normal: '正常 · 100%',
  large: '大 · 默认 (115%)',
  xl: '超大 · 130%',
};

const STORAGE_KEY = 'xhs-v3-font-scale';
// 2026-05-14 修:默认改回 normal(1.0)。
// 之前默认 large(1.15)在 Chrome 100% 缩放下会让 chat layout 用的 calc(100vh - 60px)
// 出现 ~15vh 溢出,要上下拖动。zoom 跟 100vh 公式天生冲突。
// 用户真想要大字可去 /settings/display 主动切,或直接用浏览器 Cmd/Ctrl + 缩放(更可靠)。
const DEFAULT_SCALE: FontScale = 'normal';

/** 读取用户偏好(SSR 安全) */
export function readFontScale(): FontScale {
  if (typeof window === 'undefined') return DEFAULT_SCALE;
  const v = window.localStorage.getItem(STORAGE_KEY);
  if (v === 'small' || v === 'normal' || v === 'large' || v === 'xl') return v;
  return DEFAULT_SCALE;
}

/** 写入用户偏好 + 立即应用 */
export function writeFontScale(scale: FontScale): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, scale);
  applyFontScale(scale);
  // 广播给其他 Tab(同 origin)
  window.dispatchEvent(new CustomEvent('xhs-font-scale-change', { detail: scale }));
}

/** 设置 body zoom · 直接 DOM 操作,避免 React rerender 全树 */
export function applyFontScale(scale: FontScale): void {
  if (typeof document === 'undefined') return;
  const factor = FONT_SCALE_VALUES[scale];
  document.body.style.zoom = String(factor);
  // 同时 set data attr 方便 css 选择器条件
  document.documentElement.dataset.fontScale = scale;
}

/**
 * 挂载在 RootLayout 里。首次渲染 + storage 变化时同步。
 * 不渲染任何 UI。
 */
export function FontScaleProvider() {
  useEffect(() => {
    // 首次挂载:读 localStorage 应用
    applyFontScale(readFontScale());

    // 监听 storage 事件(其他 Tab 改了)+ 自定义事件(本 Tab 改了)
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) applyFontScale(readFontScale());
    };
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent).detail as FontScale;
      if (detail) applyFontScale(detail);
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('xhs-font-scale-change', onCustom);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('xhs-font-scale-change', onCustom);
    };
  }, []);

  return null;
}
