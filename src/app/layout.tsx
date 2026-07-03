import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "小小来临",
  description: "一家人的孕期时光册"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
