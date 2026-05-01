// Puppeteer 截图专用 layout：移除所有顶栏 / provider / 装饰，纯白背景
// 这个 route group (render) 不会继承 app/layout.tsx 的 TopBar
import "../globals.css";

export default function RenderLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body style={{ margin: 0, padding: 0, background: '#fff' }}>{children}</body>
    </html>
  );
}
