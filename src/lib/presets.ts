// AI Kit presets (D-03: AI Kits made by other people).
// shortcut: example presets made by the Moadm team; upload, review and sales are not decided yet (plan.md D-03).
// Each preset is expressed as quiz answers (without the tool), so using one reuses the normal flow.
import type { Answers } from "./quiz";

export type Preset = {
  id: string;
  title: string;
  author: string;
  summary: string;
  audience: string;
  answers: Answers;
};

export const PRESETS: Preset[] = [
  {
    id: "shop-site",
    title: "가게 홈페이지 AI Kit",
    author: "Moadm 팀 (예시)",
    summary: "메뉴, 위치, 예약 안내가 있는 가게 홈페이지를 만들고 링크까지 받아요.",
    audience: "처음 만들어 보는 사장님",
    answers: { goal: "website", screen: "clean", level: "none", pain: "deploy" },
  },
  {
    id: "portfolio",
    title: "디자이너 포트폴리오 AI Kit",
    author: "Moadm 팀 (예시)",
    summary: "Figma로 만든 디자인을 그대로 살려서 포트폴리오 사이트로 옮겨요.",
    audience: "디자인 파일이 있는 디자이너",
    answers: { goal: "website", screen: "mine", level: "tutorial", pain: "start" },
  },
  {
    id: "side-project",
    title: "사이드 프로젝트 AI Kit",
    author: "Moadm 팀 (예시)",
    summary: "로그인과 결제가 있는 작은 서비스를, 에러를 잡아가며 끝까지 완성해요.",
    audience: "AI로 만들다 자꾸 막힌 분",
    answers: { goal: "webapp", screen: "unique", level: "ai-built", pain: "errors" },
  },
  {
    id: "safe-service",
    title: "안전 우선 서비스 AI Kit",
    author: "Moadm 팀 (예시)",
    summary: "운영 중인 서비스를 AI가 망가뜨리지 않도록 위험한 작업을 먼저 막아요.",
    audience: "이미 서비스를 운영하는 분",
    answers: { goal: "webapp", screen: "clean", level: "dev", pain: "mistakes" },
  },
  {
    id: "office-auto",
    title: "사무 자동화 AI Kit",
    author: "Moadm 팀 (예시)",
    summary: "엑셀 정리, 메일 보내기 같은 반복 업무를 쉬운 설명과 함께 자동화해요.",
    audience: "반복 업무를 줄이고 싶은 직장인",
    answers: { goal: "automation", level: "none", pain: "mistakes" },
  },
  {
    id: "mini-game",
    title: "미니 게임 AI Kit",
    author: "Moadm 팀 (예시)",
    summary: "브라우저에서 바로 되는 작은 게임을 계획부터 차근차근 만들어요.",
    audience: "재미로 만들어 보고 싶은 분",
    answers: { goal: "game", screen: "unique", level: "tutorial", pain: "start" },
  },
];
