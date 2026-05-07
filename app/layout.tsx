import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Upstage AX | 5분 정책 브리프 챌린지",
  description:
    "Solar Pro + Document AI 기반 RAG 멀티스텝 에이전트 — 지자체 정책 브리프를 5분 안에 생성합니다.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-navy-50/40">{children}</body>
    </html>
  );
}
