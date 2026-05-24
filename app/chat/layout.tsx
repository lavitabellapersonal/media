// chat 页专用 layout:把 children 包成全高容器,
// 不渲染 TopBar(根 layout 已经渲染过)。这样三栏可以基于此填满剩余空间。
//
// 2026-05-14 用 dvh 替代 vh,移动浏览器工具栏出现时也精确。
// TopBar 实际高度 56-60px,用 56px 兜底,zoom=1.0 时精确。
// zoom != 1.0 在 /settings/display 有警告,不在本 layout 兜底。
export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        height: 'calc(100dvh - 56px)',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {children}
    </div>
  );
}
