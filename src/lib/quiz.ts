// Quiz content and kit recommendation. Add new questions to QUESTIONS; the quiz UI renders them in order.

export type Option = { id: string; glyph: string; title: string; desc: string };
export type Question = { key: string; tag: string; title: string; help: string; options: Option[] };

export const QUESTIONS: Question[] = [
  {
    key: "goal",
    tag: "목적",
    title: "무엇을 만들고 싶으세요?",
    help: "딱 하나만 골라주세요. 나중에 언제든 바꿀 수 있어요.",
    options: [
      { id: "website", glyph: "◐", title: "웹사이트 / 랜딩", desc: "포트폴리오, 가게·브랜드 홈페이지" },
      { id: "webapp", glyph: "</>", title: "웹앱 / 서비스", desc: "로그인, 결제가 있는 나만의 서비스" },
      { id: "automation", glyph: "⚙", title: "업무 자동화", desc: "엑셀 정리, 메일 발송, 크롤링" },
      { id: "game", glyph: "▶", title: "게임 / 재미", desc: "브라우저 게임, 인터랙티브 작품" },
    ],
  },
  {
    key: "level",
    tag: "경험",
    title: "코딩, 얼마나 해보셨어요?",
    help: "솔직하게 골라주세요. 설명 난이도를 맞춰 드려요.",
    options: [
      { id: "none", glyph: "0", title: "처음이에요", desc: "터미널, 코드 둘 다 낯설어요" },
      { id: "tutorial", glyph: "1", title: "따라 해본 적 있어요", desc: "강의·튜토리얼을 조금 따라 해봤어요" },
      { id: "ai-built", glyph: "2", title: "AI로 만들어 봤어요", desc: "뭔가 만들긴 했는데 자꾸 막혀요" },
      { id: "dev", glyph: "3", title: "개발 경험 있어요", desc: "코드는 읽을 줄 알아요, 세팅이 귀찮을 뿐" },
    ],
  },
  {
    key: "pain",
    tag: "고민",
    title: "지금 제일 막히는 건 뭐예요?",
    help: "가장 가까운 하나를 골라주세요. 그 부분을 먼저 챙겨 드려요.",
    options: [
      { id: "start", glyph: "?!", title: "어디서부터 시작할지", desc: "아이디어는 있는데 첫 단계를 모르겠어요" },
      { id: "errors", glyph: "!!", title: "에러가 계속 나요", desc: "빨간 글씨가 뜨면 뭘 해야 할지 몰라요" },
      { id: "design", glyph: "✦", title: "결과물이 촌스러워요", desc: "돌아가긴 하는데 예쁘지가 않아요" },
      { id: "deploy", glyph: "↑", title: "배포·공유가 어려워요", desc: "내 컴퓨터 밖으로 꺼내는 법을 몰라요" },
    ],
  },
  {
    key: "stack",
    tag: "스택",
    title: "쓰고 싶은 기술이 있나요?",
    help: "몰라도 괜찮아요. 목적에 맞는 걸 추천해 드려요.",
    options: [
      { id: "unsure", glyph: "?", title: "잘 모르겠어요", desc: "목적에 맞게 추천해 주세요 (가장 많이 선택)" },
      { id: "next", glyph: "⚛", title: "React · Next.js", desc: "웹앱·랜딩에 가장 무난한 조합" },
      { id: "python", glyph: "Py", title: "Python", desc: "자동화, 데이터, 백엔드" },
      { id: "baas", glyph: "DB", title: "Supabase · Firebase", desc: "로그인·DB를 코드 없이 빠르게" },
    ],
  },
  {
    key: "env",
    tag: "환경",
    title: "어디서 AI와 코딩하세요?",
    help: "선택한 환경에 맞는 설치 방법을 알려드려요.",
    options: [
      { id: "claude-code", glyph: ">_", title: "Claude Code", desc: "터미널·데스크톱 앱" },
      { id: "cursor", glyph: "▤", title: "Cursor", desc: "AI 코드 에디터" },
      { id: "windsurf", glyph: "≋", title: "Windsurf", desc: "AI 코드 에디터" },
      { id: "none", glyph: "…", title: "아직 없어요", desc: "설치부터 같이 도와드려요" },
    ],
  },
];

export type Answers = Record<string, string>;

export type KitItem = { name: string; kind: "스킬" | "플러그인"; desc: string };
export type Kit = { title: string; stackLabel: string; items: KitItem[] };

const COMMON: KitItem[] = [
  { name: "design-taste", kind: "플러그인", desc: "AI가 만든 티 안 나는 UI" },
  { name: "debug-buddy", kind: "스킬", desc: "에러 메시지를 쉬운 말로 풀어줘요" },
];

// shortcut: hardcoded kit catalog per goal; replace with API data once the backend exists.
const KITS: Record<string, Omit<Kit, "items"> & { items: KitItem[] }> = {
  website: {
    title: "랜딩 스타터 키트",
    stackLabel: "Next.js",
    items: [
      { name: "landing-starter", kind: "스킬", desc: "섹션 구성부터 반응형까지" },
      { name: "seo-basics", kind: "스킬", desc: "검색에 잘 걸리게 기본 세팅" },
      { name: "deploy-checklist", kind: "스킬", desc: "배포 전 빠뜨린 것 점검" },
    ],
  },
  webapp: {
    title: "웹앱 스타터 키트",
    stackLabel: "Next.js + Supabase",
    items: [
      { name: "nextjs-starter", kind: "스킬", desc: "프로젝트 뼈대를 대신 만들어요" },
      { name: "supabase-auth", kind: "스킬", desc: "로그인·회원가입 한 번에" },
      { name: "payments-kit", kind: "스킬", desc: "결제 붙이기 가이드" },
      { name: "deploy-checklist", kind: "스킬", desc: "배포 전 빠뜨린 것 점검" },
    ],
  },
  automation: {
    title: "자동화 스타터 키트",
    stackLabel: "Python",
    items: [
      { name: "python-runner", kind: "스킬", desc: "스크립트 실행 환경 자동 세팅" },
      { name: "sheet-tools", kind: "스킬", desc: "엑셀·구글시트 읽고 쓰기" },
      { name: "scheduler", kind: "스킬", desc: "매일 정해진 시간에 실행" },
    ],
  },
  game: {
    title: "게임 스타터 키트",
    stackLabel: "HTML Canvas",
    items: [
      { name: "canvas-game", kind: "스킬", desc: "게임 루프·입력 처리 뼈대" },
      { name: "sprite-helper", kind: "플러그인", desc: "이미지·애니메이션 다루기" },
      { name: "deploy-checklist", kind: "스킬", desc: "배포 전 빠뜨린 것 점검" },
    ],
  },
};

const STACK_LABEL: Record<string, string> = {
  next: "React · Next.js",
  python: "Python",
  baas: "Supabase · Firebase",
};

// The skill that targets the user's biggest blocker goes first in the list.
const PAIN_ITEMS: Record<string, KitItem[]> = {
  start: [{ name: "idea-to-plan", kind: "스킬", desc: "아이디어를 단계별 할 일로 쪼개줘요" }],
  errors: [{ name: "debug-buddy", kind: "스킬", desc: "에러 메시지를 쉬운 말로 풀어줘요" }],
  design: [{ name: "design-taste", kind: "플러그인", desc: "AI가 만든 티 안 나는 UI" }],
  deploy: [
    { name: "deploy-checklist", kind: "스킬", desc: "배포 전 빠뜨린 것 점검" },
    { name: "domain-setup", kind: "스킬", desc: "내 도메인 연결까지 안내" },
  ],
};

const BEGINNER_ITEM: KitItem = { name: "first-steps", kind: "스킬", desc: "모든 단계를 쉬운 말로 설명해줘요" };
const BEGINNER_LEVELS = new Set(["none", "tutorial"]);

export function recommendKit(answers: Answers): Kit {
  const kit = KITS[answers.goal] ?? KITS.webapp;
  const stackLabel = STACK_LABEL[answers.stack] ?? kit.stackLabel;
  const all = [
    ...(PAIN_ITEMS[answers.pain] ?? []),
    ...(BEGINNER_LEVELS.has(answers.level) ? [BEGINNER_ITEM] : []),
    ...kit.items,
    ...COMMON,
  ];
  const items = all.filter((it, i) => all.findIndex((x) => x.name === it.name) === i);
  return { title: kit.title, stackLabel, items };
}

export function optionTitle(key: string, id: string | undefined) {
  return QUESTIONS.find((q) => q.key === key)?.options.find((o) => o.id === id)?.title;
}

export const PLANS = {
  starter: { name: "Starter", monthly: 9900, desc: "키트 1개 · 기본 스킬 15종" },
  pro: { name: "Pro", monthly: 19900, desc: "스킬 40종+ · 키트 무제한 전환" },
} as const;
export type PlanId = keyof typeof PLANS;

export const won = (n: number) => `₩${n.toLocaleString("ko-KR")}`;
// Yearly = 10 months price (2 months free).
export const priceFor = (plan: PlanId, yearly: boolean) => PLANS[plan].monthly * (yearly ? 10 : 1);
