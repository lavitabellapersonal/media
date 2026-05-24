import type { Metadata } from "next";
import "./globals.css";
import { TRPCProvider } from "@/components/TRPCProvider";
import { TopBar } from "@/components/TopBar";
import { FontScaleProvider } from "@/components/FontScaleProvider";

export const metadata: Metadata = {
  title: "奇哥讲AI · 小红书创作助手 v0.2",
  description: "普通职场人用 AI 每天省 2 小时",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      {/* 内联脚本:首屏阻塞渲染前应用 zoom,避免"先小后大"的闪动 */}
      <head>
        <script
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var v = localStorage.getItem('xhs-v3-font-scale') || 'normal';
                  var factor = {small:0.9, normal:1.0, large:1.15, xl:1.3}[v] || 1.0;
                  var apply = function() {
                    if (document.body) {
                      document.body.style.zoom = String(factor);
                      document.documentElement.dataset.fontScale = v;
                    }
                  };
                  if (document.body) apply();
                  else document.addEventListener('DOMContentLoaded', apply);
                } catch(_) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <TRPCProvider>
          <FontScaleProvider />
          <TopBar />
          {children}
        </TRPCProvider>
      </body>
    </html>
  );
}
