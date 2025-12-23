import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "展品评选系统",
  description: "博览会展品评选管理系统",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
