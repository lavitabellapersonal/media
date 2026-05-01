import type { Metadata } from "next";
import "./globals.css";
import { TRPCProvider } from "@/components/TRPCProvider";
import { TopBar } from "@/components/TopBar";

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
      <body>
        <TRPCProvider>
          <TopBar />
          {children}
        </TRPCProvider>
      </body>
    </html>
  );
}
