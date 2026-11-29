import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

// Mono is only for code-like text (URLs, error messages).
const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

// Kakao's typefaces (SIL OFL 1.1, see ./fonts/OFL.txt): Small Sans for text, Big Sans for headlines.
// shortcut: full Korean woff2 files (~300KB each, no glyph subsetting); subset them if first load gets slow.
const kakaoSmall = localFont({
  variable: "--font-kakao-small",
  src: [
    { path: "./fonts/KakaoSmallSans-Regular.woff2", weight: "400" },
    { path: "./fonts/KakaoSmallSans-Bold.woff2", weight: "700" },
  ],
  display: "swap",
});
const kakaoBig = localFont({
  variable: "--font-kakao-big",
  src: [{ path: "./fonts/KakaoBigSans-Bold.woff2", weight: "700" }],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Moadm | 나만의 AI Kit 만들기",
  description:
    "질문 몇 개로 내 AI 도구에 맞는 AI Kit을 만들고, 문장 하나로 연결하세요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${jetbrains.variable} ${kakaoSmall.variable} ${kakaoBig.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
