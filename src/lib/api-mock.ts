// In-browser stand-in for the backend of FE issue #1, used while NEXT_PUBLIC_API_URL is unset.
// shortcut: data lives in this browser's localStorage and the "JWT" is fake; delete this file once the
// backend is deployed. It follows the issue's contract (shapes, status codes, error codes) so the
// screens don't change when the real API is switched on.
import type { Api, ApiError as ApiErrorType, Kit, KitSummary } from "./api";
import { QUESTIONS, recommendKit } from "./quiz";
import type { Answers, Survey } from "./survey";
import { visibleQuestions } from "./survey";

type Store = {
  accounts: Record<string, { id: string; pw: string }>;
  kits: Record<string, (Kit & { owner: string; answers: Answers })[]>;
  keys: Record<string, { keyPrefix: string; createdAt: string }>;
};
const KEY = "moadm.mock-api.v1";
const KIT_LIMIT = 50;

const load = (): Store => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "");
    if (v && v.accounts && v.kits && v.keys) return v;
  } catch {}
  return { accounts: {}, kits: {}, keys: {} };
};
const save = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s));
const now = () => new Date().toISOString();
const rand = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => (b % 36).toString(36)).join("");
// Not security: the mock only needs to tell passwords apart without keeping them in plain text.
const digest = (s: string) => [...s].reduce((h, c) => ((h * 33) ^ c.charCodeAt(0)) >>> 0, 5381).toString(36);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The draft questions in lib/quiz.ts, served in the API-03 shape. */
export const MOCK_SURVEY: Survey = {
  version: "draft-1",
  toolQuestionId: "tool",
  questions: QUESTIONS.map((q) => ({
    id: q.key,
    category: q.tag,
    text: q.title,
    help: q.help,
    type: "single" as const,
    required: true,
    ...(q.key === "screen" ? { showIf: { questionId: "goal", anyOf: ["website", "webapp", "game"] } } : {}),
    options: q.options.map((o) => ({ id: o.id, label: o.title, description: o.desc })),
  })),
};

export function mockApi(token: () => string): Api {
  const fail = async (status: number, code: string, details?: ApiErrorType["details"]) => {
    const { ApiError } = await import("./api");
    throw new ApiError(status, code, code, details);
  };
  const owner = () => {
    const t = token();
    return decodeURIComponent(t.slice("mock.".length));
  };

  async function validate(answers: Answers) {
    const details: ApiErrorType["details"] = [];
    const visible = new Set(visibleQuestions(MOCK_SURVEY, answers).map((q) => q.id));
    for (const [qid, ids] of Object.entries(answers)) {
      const q = MOCK_SURVEY.questions.find((x) => x.id === qid);
      if (!q) details.push({ questionId: qid, reason: "unknown_question" });
      else if (!visible.has(qid)) details.push({ questionId: qid, reason: "hidden" });
      else if (ids.some((id) => !q.options.some((o) => o.id === id))) details.push({ questionId: qid, reason: "unknown_option" });
      else if (q.type === "single" && ids.length > 1) details.push({ questionId: qid, reason: "too_many" });
    }
    for (const q of visibleQuestions(MOCK_SURVEY, answers))
      if (q.required && !answers[q.id]?.length) details.push({ questionId: q.id, reason: "required" });
    if (details.length) await fail(400, "INVALID_ANSWERS", details);
  }

  async function preview(answers: Answers) {
    await validate(answers);
    const flat = Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, v[0]]));
    return {
      tool: flat.tool,
      surveyVersion: MOCK_SURVEY.version,
      fragments: recommendKit(flat).items.map((it, i) => ({
        id: `f${i}`,
        category: it.group,
        name: it.name,
        description: it.desc,
        mode: "native" as const,
        reasons: [],
      })),
      appliedRules: [],
      warnings: [],
    };
  }

  async function findKit(id: string) {
    const s = load();
    const kit = (s.kits[owner()] ?? []).find((k) => k.kitId === id);
    if (!kit) await fail(404, "KIT_NOT_FOUND");
    return { s, kit: kit! };
  }
  const publicKit = ({ owner: _o, answers: _a, ...k }: Kit & { owner: string; answers: Answers }): Kit => k;

  function issueKey(s: Store, email: string) {
    const accountKey = `mk_${rand(28)}`;
    s.keys[email] = { keyPrefix: accountKey.slice(0, 8), createdAt: now() };
    return { accountKey, ...s.keys[email] };
  }

  return {
    async signup(email, password) {
      if (!EMAIL.test(email)) return fail(400, "INVALID_EMAIL");
      const bytes = new TextEncoder().encode(password).length;
      if (bytes < 8 || bytes > 72) return fail(400, "INVALID_PASSWORD");
      const s = load();
      if (s.accounts[email]) return fail(409, "EMAIL_ALREADY_EXISTS");
      s.accounts[email] = { id: `acc_${rand(10)}`, pw: digest(password) };
      save(s);
      return { accountId: s.accounts[email].id, email };
    },
    async login(email, password) {
      const acc = load().accounts[email];
      if (!acc || acc.pw !== digest(password)) return fail(401, "INVALID_CREDENTIALS");
      return { accessToken: `mock.${encodeURIComponent(email)}`, tokenType: "Bearer" as const, expiresIn: 86400 };
    },
    async survey() {
      token();
      return MOCK_SURVEY;
    },
    preview,
    async createKit(answers, name) {
      const p = await preview(answers);
      const s = load();
      const me = owner();
      const list = s.kits[me] ?? [];
      if (list.length >= KIT_LIMIT) return fail(409, "KIT_LIMIT_EXCEEDED");
      const t = now();
      const kit = { ...p, kitId: `kit_${rand(10)}`, name: name ?? "나만의 AI Kit", version: 1, createdAt: t, updatedAt: t, owner: me, answers };
      s.kits[me] = [kit, ...list];
      save(s);
      return publicKit(kit);
    },
    async listKits() {
      const kits: KitSummary[] = (load().kits[owner()] ?? []).slice(0, 50).map((k) => ({
        kitId: k.kitId,
        name: k.name,
        tool: k.tool,
        version: k.version,
        fragmentCount: k.fragments.length,
        createdAt: k.createdAt,
        updatedAt: k.updatedAt,
      }));
      return { kits };
    },
    async getKit(id) {
      return publicKit((await findKit(id)).kit);
    },
    async updateKit(id, patch) {
      if (patch.name === undefined && patch.answers === undefined) return fail(400, "INVALID_REQUEST");
      if (patch.name !== undefined && (patch.name.length < 1 || patch.name.length > 50)) return fail(400, "INVALID_KIT_NAME");
      const p = patch.answers && (await preview(patch.answers));
      const { s, kit } = await findKit(id);
      if (patch.name !== undefined) kit.name = patch.name;
      if (p && JSON.stringify(patch.answers) !== JSON.stringify(kit.answers))
        Object.assign(kit, p, { answers: patch.answers, version: kit.version + 1 });
      kit.updatedAt = now();
      // Newest first, like API-06.
      s.kits[owner()] = [kit, ...s.kits[owner()].filter((k) => k.kitId !== id)];
      save(s);
      return publicKit(kit);
    },
    async deleteKit(id) {
      const { s } = await findKit(id);
      s.kits[owner()] = s.kits[owner()].filter((k) => k.kitId !== id);
      save(s);
    },
    async connection(id) {
      const { s, kit } = await findKit(id);
      const key = issueKey(s, owner());
      save(s);
      const manifestUrl = `https://api.moadm.app/v1/remote/kits/${kit.kitId}`;
      return {
        manifestUrl,
        accountKey: key.accountKey,
        keyPrefix: key.keyPrefix,
        command: `npx moadm connect ${kit.kitId} --key ${key.accountKey}`,
        prompt: `Moadm AI Kit을 연결해 줘. 구성표: ${manifestUrl} 계정 키: ${key.accountKey}`,
      };
    },
    async accountKey() {
      const k = load().keys[owner()];
      return k ? { exists: true, ...k } : { exists: false };
    },
    async reissueAccountKey() {
      const s = load();
      const k = issueKey(s, owner());
      save(s);
      return k;
    },
    async deleteAccountKey() {
      const s = load();
      delete s.keys[owner()];
      save(s);
    },
  };
}
