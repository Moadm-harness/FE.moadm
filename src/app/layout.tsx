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
  title: "MOADM — 초보 바이브코더를 위한 하네스",
  description:
    "검증된 플러그인·스킬을 내 목적과 스택에 맞게 골라 한 번에 설치하는 구독 서비스",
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
