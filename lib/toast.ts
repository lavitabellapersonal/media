// 2026-05-29 rev2.6 · 轻量非阻塞 toast(替代阻塞式 alert)
// 零依赖 · 直接操作 DOM · 任何 client 组件 import 即用 · 复用 fallback banner 分级配色
//
// 用法:
//   import { toast } from '@/lib/toast';
//   toast('打包失败: ' + err.message, 'error');
//   toast('已复制到剪贴板', 'success');

type ToastType = 'error' | 'success' | 'info';

const STYLE: Record<ToastType, { bg: string; border: string; color: string; icon: string }> = {
  error: { bg: '#fef2f2', border: '#fca5a5', color: '#991b1b', icon: '⚠️' },
  success: { bg: '#ecfdf5', border: '#6ee7b7', color: '#047857', icon: '✓' },
  info: { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af', icon: 'ℹ️' },
};

// opts.sticky=true · 常驻不自动消失,加「知道了 ✕」按钮,点击才关
//   (2026-06-02 · 给"发布材料 3 步指引"这种重要多步提示用,防一闪而过看不清)
export function toast(
  message: string,
  type: ToastType = 'info',
  opts?: { sticky?: boolean },
): void {
  if (typeof document === 'undefined') return; // SSR 安全
  const s = STYLE[type];
  const el = document.createElement('div');
  Object.assign(el.style, {
    position: 'fixed',
    top: '20px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: '99999',
    padding: '12px 20px',
    background: s.bg,
    border: `1.5px solid ${s.border}`,
    color: s.color,
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: '600',
    lineHeight: '1.6',
    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
    maxWidth: '80vw',
    whiteSpace: 'pre-line', // 支持多行 \n 提示
    fontFamily: '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
    transition: 'opacity 0.3s, transform 0.3s',
    opacity: '0',
  } as Partial<CSSStyleDeclaration>);

  const dismiss = () => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(-50%) translateY(-8px)';
    setTimeout(() => el.remove(), 300);
  };

  if (opts?.sticky) {
    const text = document.createElement('div');
    text.textContent = `${s.icon} ${message}`;
    el.appendChild(text);
    const btn = document.createElement('button');
    btn.textContent = '知道了 ✕';
    Object.assign(btn.style, {
      marginTop: '12px',
      padding: '6px 16px',
      background: '#ffffff',
      border: `1px solid ${s.border}`,
      borderRadius: '8px',
      color: s.color,
      fontSize: '13px',
      fontWeight: '700',
      cursor: 'pointer',
      display: 'block',
    } as Partial<CSSStyleDeclaration>);
    btn.onclick = dismiss;
    el.appendChild(btn);
  } else {
    el.textContent = `${s.icon} ${message}`;
  }

  document.body.appendChild(el);
  requestAnimationFrame(() => {
    el.style.opacity = '1';
  });

  // sticky 不自动消失;其余 error/长提示停留久一点
  if (!opts?.sticky) {
    const dwell = type === 'error' ? 5000 : 3200;
    setTimeout(dismiss, dwell);
  }
}
