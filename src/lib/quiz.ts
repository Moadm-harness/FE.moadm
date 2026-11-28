// "나만의 AI Kit 만들기" questions and AI Kit recommendation.
// Confirmed rules (DOC.true-plan/plan.md): starts with the AI tool (D-09), branches (D-09),
// combines pieces by their character, not by tech stack (D-10), never says "하네스" to users (D-12/13).
// Question wording, pieces and combination rules below are still UNCONFIRMED drafts (unconfirmed/survey.md).

export type Option = { id: string; title: string; desc: string };
export type Answers = Record<string, string>;
export type Question = {
  key: string;
  tag: string;
  title: string;
  help: string;
  options: Option[];
  /** Branching: the question is asked only when this returns true for the earlier answers. */
  when?: (answers: Answers) => boolean;
};

const UI_GOALS = new Set(["website", "webapp", "game"]);

export const QUESTIONS: Question[] = [
  {
    key: "tool",
    tag: "AI 도구",
    title: "어떤 AI 도구를 쓰세요?",
    help: "쓰는 도구에 맞는 연결 방법을 알려드려요.",
    options: [
      { id: "claude", title: "Claude", desc: "Claude Code, Claude 앱" },
      { id: "codex", title: "Codex", desc: "OpenAI Codex" },
      { id: "gemini", title: "Gemini", desc: "Gemini CLI" },
      { id: "antigravity", title: "Antigravity", desc: "Google Antigravity" },
      { id: "grok", title: "Grok", desc: "xAI Grok" },
      { id: "kimi", title: "Kimi", desc: "Moonshot Kimi" },
      { id: "opencode", title: "OpenCode", desc: "오픈소스 코딩 도구" },
      { id: "other", title: "다른 도구 / 아직 없어요", desc: "시작할 도구부터 같이 골라요" },
    ],
  },
  {
    key: "goal",
    tag: "목적",
    title: "AI로 무엇을 만들고 싶으세요?",
    help: "딱 하나만 골라주세요. 나중에 언제든 바꿀 수 있어요.",
    options: [
      { id: "website", title: "웹사이트", desc: "포트폴리오, 가게·브랜드 홈페이지" },
      { id: "webapp", title: "나만의 서비스", desc: "로그인, 결제가 있는 웹 서비스" },
      { id: "automation", title: "업무 자동화", desc: "엑셀 정리, 메일 발송, 자료 모으기" },
      { id: "game", title: "게임 / 재미", desc: "브라우저 게임, 인터랙티브 작품" },
    ],
  },
  {
    key: "screen",
    tag: "화면",
    title: "화면에서 무엇이 가장 중요해요?",
    help: "AI가 화면을 만들 때 어떤 쪽에 힘을 줄지 정해요.",
    when: (a) => UI_GOALS.has(a.goal),
    options: [
      { id: "clean", title: "깔끔하고 빠르게", desc: "무난하고 보기 좋은 화면이면 충분해요" },
      { id: "unique", title: "남과 다르게", desc: "AI가 만든 티가 안 났으면 좋겠어요" },
      { id: "mine", title: "내 디자인 그대로", desc: "Figma 같은 디자인 파일이 있어요" },
    ],
  },
  {
    key: "level",
    tag: "경험",
    title: "코딩, 얼마나 해보셨어요?",
    help: "솔직하게 골라주세요. AI가 설명하는 난이도를 맞춰 드려요.",
    options: [
      { id: "none", title: "처음이에요", desc: "터미널, 코드 둘 다 낯설어요" },
      { id: "tutorial", title: "따라 해본 적 있어요", desc: "강의·튜토리얼을 조금 따라 해봤어요" },
      { id: "ai-built", title: "AI로 만들어 봤어요", desc: "뭔가 만들긴 했는데 자꾸 막혀요" },
      { id: "dev", title: "개발 경험 있어요", desc: "코드는 읽을 줄 알아요, 세팅이 귀찮을 뿐" },
    ],
  },
  {
    key: "pain",
    tag: "고민",
    title: "지금 제일 막히는 건 뭐예요?",
    help: "가장 가까운 하나를 골라주세요. 그 부분을 먼저 챙겨 드려요.",
    options: [
      { id: "start", title: "어디서부터 시작할지", desc: "아이디어는 있는데 첫 단계를 모르겠어요" },
      { id: "errors", title: "에러가 계속 나요", desc: "빨간 글씨가 뜨면 뭘 해야 할지 몰라요" },
      { id: "mistakes", title: "AI가 뭘 망칠까 봐 무서워요", desc: "파일을 지우거나 돈이 드는 일을 할까 봐요" },
      { id: "deploy", title: "배포·공유가 어려워요", desc: "내 컴퓨터 밖으로 꺼내는 법을 몰라요" },
    ],
  },
];

export type SearchParams = Record<string, string | string[] | undefined>;

/** Questions asked for these answers, in order (branching applied). */
export function visibleQuestions(answers: Answers) {
  return QUESTIONS.filter((q) => !q.when || q.when(answers));
}

// Keep only answers that match a real option of a question that is actually asked,
// so hand-edited URLs and answers from an abandoned branch are dropped.
export function parseAnswers(sp: SearchParams): Answers {
  const answers: Answers = {};
  for (const q of QUESTIONS) {
    if (q.when && !q.when(answers)) continue;
    const v = sp[q.key];
    if (typeof v === "string" && q.options.some((o) => o.id === v)) answers[q.key] = v;
  }
  return answers;
}

// Index of the first unanswered visible question (visible count when all are answered).
export function firstUnanswered(answers: Answers) {
  const qs = visibleQuestions(answers);
  const i = qs.findIndex((q) => !answers[q.key]);
  return i === -1 ? qs.length : i;
}

// URL `step` is 1-based; you can't skip ahead past the first unanswered question.
export function resolveStep(stepParam: unknown, answers: Answers) {
  const requested = typeof stepParam === "string" ? Number(stepParam) - 1 : 0;
  const safe = Number.isInteger(requested) && requested > 0 ? requested : 0;
  return Math.min(safe, firstUnanswered(answers), visibleQuestions(answers).length - 1);
}

// ---------- AI Kit ----------
// Pieces follow the character groups in unconfirmed/survey.md. Names are user-facing (no tool brand names).
export type KitItem = { name: string; group: string; desc: string };
export type Kit = { title: string; items: KitItem[] };

const PIECES = {
  fast: { name: "빠른 흐름", group: "일하는 순서", desc: "바로 만들어 보고 나중에 고쳐요" },
  planFirst: { name: "계획 먼저", group: "일하는 순서", desc: "만들기 전에 계획을 먼저 보여줘요" },
  selfReview: { name: "스스로 리뷰", group: "검사", desc: "AI가 만든 것을 다시 확인해요" },
  simplify: { name: "코드 정리", group: "검사", desc: "복잡해진 부분을 단순하게 정리해요" },
  uiQuality: { name: "화면 품질", group: "화면", desc: "화면을 깔끔하게 만들어요" },
  uiUnique: { name: "AI 티 없애기", group: "화면", desc: "AI가 만든 것 같은 모양을 피해요" },
  uiLink: { name: "디자인 연결", group: "화면", desc: "내 디자인 파일을 읽고 그대로 만들어요" },
  memory: { name: "기본 기억", group: "기억", desc: "규칙과 중요한 사실을 기억해요" },
  docs: { name: "최신 문서", group: "정보", desc: "도구의 최신 사용 설명서를 읽어요" },
  browserCheck: { name: "직접 눌러 보기", group: "확인", desc: "AI가 화면을 직접 눌러 보고 확인해요" },
  guard: { name: "차단 규칙", group: "안전", desc: "파일 지우기 같은 위험한 작업을 미리 막아요" },
  vetting: { name: "조각 검수", group: "안전", desc: "위험한 지시가 들어 있는지 검사해요" },
  keyVault: { name: "키 보관", group: "안전", desc: "비밀 키를 암호화해서 보관해요" },
  connect: { name: "서비스 연결", group: "연결", desc: "배포 서비스와 연결해서 링크를 받아요" },
  plainTalk: { name: "쉬운 설명", group: "표현", desc: "전문 용어를 쉬운 말로 풀어줘요" },
} satisfies Record<string, KitItem>;

const GOAL_TITLE: Record<string, string> = {
  website: "웹사이트를 만드는 AI Kit",
  webapp: "나만의 서비스를 만드는 AI Kit",
  automation: "업무를 자동화하는 AI Kit",
  game: "게임을 만드는 AI Kit",
};

export function recommendKit(a: Answers): Kit {
  const picked: KitItem[] = [];
  const add = (...xs: KitItem[]) => picked.push(...xs);

  // The piece for the user's biggest blocker goes first.
  if (a.pain === "errors") add(PIECES.selfReview, PIECES.simplify);
  if (a.pain === "mistakes") add(PIECES.guard);
  if (a.pain === "deploy") add(PIECES.connect);

  // Exactly one "일하는 순서" piece (draft rule R1).
  add(a.level === "dev" && a.pain !== "start" ? PIECES.fast : PIECES.planFirst);
  if (a.level === "none" || a.level === "tutorial") add(PIECES.plainTalk);

  // Screen pieces: 화면 품질 and AI 티 없애기 exclude each other (draft rule R2).
  if (a.screen === "clean") add(PIECES.uiQuality);
  if (a.screen === "unique") add(PIECES.uiUnique);
  if (a.screen === "mine") add(PIECES.uiLink, PIECES.uiQuality);
  if (a.goal === "webapp") add(PIECES.browserCheck);

  add(PIECES.memory, PIECES.docs, PIECES.guard, PIECES.vetting);
  // Any piece that needs a key brings 키 보관 (draft rule R6).
  if (picked.includes(PIECES.connect)) add(PIECES.keyVault);

  const items = picked.filter((it, i) => picked.indexOf(it) === i);
  return { title: GOAL_TITLE[a.goal] ?? "나만의 AI Kit", items };
}

export function optionTitle(key: string, id: string | undefined) {
  return QUESTIONS.find((q) => q.key === key)?.options.find((o) => o.id === id)?.title;
}

// Prices and plans are NOT confirmed in DOC.true-plan (revenue model is still a proposal).
export const PLANS = {
  starter: { name: "Starter", monthly: 9900, desc: "AI Kit 1개" },
  pro: { name: "Pro", monthly: 19900, desc: "AI Kit 무제한 · 자동 업데이트" },
} as const;
export type PlanId = keyof typeof PLANS;

export function parsePlan(v: unknown): PlanId | undefined {
  return typeof v === "string" && Object.hasOwn(PLANS, v) ? (v as PlanId) : undefined;
}

// Query string carrying quiz answers, the chosen plan and (optionally) the 1-based step.
export function flowQuery(answers: Answers, plan?: PlanId, step?: number) {
  const p = new URLSearchParams(answers);
  if (plan) p.set("plan", plan);
  if (step !== undefined) p.set("step", String(step + 1));
  return p.toString();
}

// shortcut: kit code is a client-side hash of the answers; replace with the id the backend issues after payment.
export function kitCode(answers: Answers) {
  const s = visibleQuestions(answers)
    .map((q) => answers[q.key] ?? "")
    .join("|");
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36).padStart(7, "0").slice(-7);
}

// D-07: users get a connection prompt, never files. The AI tool fetches and updates the kit remotely.
// shortcut: URL format is a placeholder until the connection server exists.
export function connectPrompt(code: string) {
  return `Moadm AI Kit을 연결해 줘. 연결 주소: https://moadm.app/connect/${code}`;
}

export const won = (n: number) => `₩${n.toLocaleString("ko-KR")}`;
// Yearly = 10 months price (2 months free).
export const priceFor = (plan: PlanId, yearly: boolean) => PLANS[plan].monthly * (yearly ? 10 : 1);
