import type { Metadata } from "next";
import { Black_Han_Sans, IBM_Plex_Sans_KR, JetBrains_Mono, Noto_Sans_KR } from "next/font/google";
import "./globals.css";

// Landing page keeps its original typeface.
const notoKr = Noto_Sans_KR({
  variable: "--font-noto-kr",
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
});

const plexKr = IBM_Plex_Sans_KR({
  variable: "--font-plex-kr",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const blackHan = Black_Han_Sans({
  variable: "--font-black-han",
  subsets: ["latin"],
  weight: "400",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Moadm — 코딩 몰라도 쓰는 나만의 AI Kit",
  description:
    "질문 몇 개로 쓰는 AI 도구에 맞는 AI Kit을 골라, 명령어 한 줄로 연결해 주는 서비스",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${plexKr.variable} ${blackHan.variable} ${notoKr.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
