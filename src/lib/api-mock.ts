// In-browser stand-in for the backend of FE issues #1 (AI Kit, email + password login) and #2 (Paddle subscription),
// used while NEXT_PUBLIC_API_URL is unset.
// shortcut: data lives in this browser's localStorage and the tokens are fake; delete this file once the
// backend is deployed. It follows the issues' contracts (shapes, status codes, error codes) so the
// screens don't change when the real API is switched on.
import type { Api, ApiError as ApiErrorType, Kit, KitSummary } from "./api";
import { mockPresetApi } from "./api-mock-presets";
import type { Interval, Plan, Subscription } from "./billing";
import { QUESTIONS, recommendKit } from "./quiz";
import type { Answers, Survey } from "./survey";
import { visibleQuestions } from "./survey";

type Store = {
  // shortcut: only a PBKDF2 hash of the password is kept, and it is a mock. The real server uses bcrypt.
  accounts: Record<string, { id: string; passwordHash: string; verified: boolean }>; // email -> account
  verifications: Record<string, { email: string; exp: number }>; // one-time email verification tokens
  lastSent: Record<string, number>; // email -> when the last verification mail was sent
  access: Record<string, { userId: string; exp: number }>;
  subs: Record<string, Subscription>; // user id -> subscription
  kits: Record<string, (Kit & { owner: string; answers: Answers })[]>; // user id -> kits
  keys: Record<string, { keyPrefix: string; createdAt: string }>;
};
const KEY = "moadm.mock-api.v3";
const KIT_LIMIT = 50;
const VERIFY_TTL = 24 * 3_600_000;
const ACCESS_TTL = 24 * 3600;
const RESEND_MS = 60_000;
const TRIAL_MS = 7 * 86_400_000;

const empty = (): Store => ({ accounts: {}, verifications: {}, lastSent: {}, access: {}, subs: {}, kits: {}, keys: {} });
const load = (): Store => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "");
    if (v && typeof v === "object") return { ...empty(), ...v };
  } catch {}
  return empty();
};
const save = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s));
const now = () => new Date().toISOString();
const rand = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => (b % 36).toString(36)).join("");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Salted with the email and slowed down, so a copy of localStorage is not a cheap offline guessing target.
const passwordHash = async (email: string, password: string) => {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(email), iterations: 100_000 },
    key,
    256,
  );
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
};
const passwordBytes =(v: string) => new TextEncoder().encode(v).length;
const live = (s: Subscription) => s.status === "active" || s.status === "trialing" || s.status === "past_due";
// NEXT_PUBLIC_MOCK_SUBSCRIPTION=off acts like a server with the subscription feature off (issue #14):
// the 6 subscription APIs answer 503 SUBSCRIPTION_DISABLED and kits need no subscription.
const SUBSCRIPTION_OFF = process.env.NEXT_PUBLIC_MOCK_SUBSCRIPTION === "off";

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

// Like the real server's setup: one plan (pro) with one monthly price.
const prices = (code: string) => [{ interval: "month" as const, paddlePriceId: `pri_mock_${code}_month` }];
export const MOCK_PLANS: Plan[] = [
  { code: "pro", name: "Pro", products: ["ai-kit", "ai-kit-unlimited", "auto-update"], prices: prices("pro") },
];

/** The user behind a mock access token (also used by the Safe Infra mock), or null. */
export function mockUserId(accessToken: string) {
  const a = load().access[accessToken];
  return a && a.exp > Date.now() ? a.userId : null;
}

export function mockApi(token: () => Promise<string>): Api {
  const fail = async (status: number, code: string, details?: ApiErrorType["details"]): Promise<never> => {
    const { ApiError } = await import("./api");
    throw new ApiError(status, code, code, details);
  };
  // The user id behind the current access token.
  const owner = async () => mockUserId(await token()) ?? fail(401, "UNAUTHORIZED");

  function issueTokens(s: Store, userId: string) {
    const accessToken = `mock.at.${rand(24)}`;
    s.access[accessToken] = { userId, exp: Date.now() + ACCESS_TTL * 1000 };
    // Like the real server, there is no refresh token.
    return { accessToken, refreshToken: "", expiresIn: ACCESS_TTL };
  }

  // Issues a verification token and returns the link the real server would mail.
  function issueVerification(s: Store, email: string) {
    const t = rand(32);
    s.verifications[t] = { email, exp: Date.now() + VERIFY_TTL };
    s.lastSent[email] = Date.now();
    return `/verify-email?token=${t}`;
  }

  async function mySub() {
    await subscriptionOn();
    const me = await owner();
    const s = load();
    const sub = s.subs[me];
    if (!sub) return fail(404, "SUBSCRIPTION_NOT_FOUND");
    return { s, me, sub };
  }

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

  // Subscription APIs on a server with the feature off. Auth comes first (401 before 503), like the real server.
  async function subscriptionOn(authed = true) {
    if (authed) await owner();
    if (SUBSCRIPTION_OFF) await fail(503, "SUBSCRIPTION_DISABLED");
  }

  // Kit save/update/connect need a valid subscription when the feature is on. Order: 401 -> 403 -> other errors.
  async function requireSubscription() {
    const me = await owner();
    if (SUBSCRIPTION_OFF) return;
    const sub = load().subs[me];
    if (!sub || !live(sub)) await fail(403, "SUBSCRIPTION_REQUIRED");
  }

  async function findKit(id: string) {
    const me = await owner();
    const s = load();
    const kit = (s.kits[me] ?? []).find((k) => k.kitId === id);
    if (!kit) return fail(404, "KIT_NOT_FOUND");
    return { s, me, kit };
  }
  const publicKit = ({ owner: _o, answers: _a, ...k }: Kit & { owner: string; answers: Answers }): Kit => k;

  function issueKey(s: Store, userId: string) {
    const accountKey = `mk_${rand(28)}`;
    s.keys[userId] = { keyPrefix: accountKey.slice(0, 8), createdAt: now() };
    return { accountKey, ...s.keys[userId] };
  }

  return {
    async signup(email, password) {
      const e = String(email ?? "").trim().toLowerCase();
      if (!EMAIL.test(e)) return fail(400, "INVALID_EMAIL");
      const pw = String(password ?? "");
      if (passwordBytes(pw) < 8 || passwordBytes(pw) > 72) return fail(400, "INVALID_PASSWORD");
      const s = load();
      if (s.accounts[e]) return fail(409, "EMAIL_ALREADY_EXISTS");
      s.accounts[e] = { id: `usr_${rand(12)}`, passwordHash: await passwordHash(e, pw), verified: false };
      const devLink = issueVerification(s, e);
      save(s);
      return { email: e, verificationEmailSent: true, devLink };
    },
    async login(email, password) {
      const e = String(email ?? "").trim().toLowerCase();
      const s = load();
      const a = s.accounts[e];
      if (!a || a.passwordHash !== (await passwordHash(e, String(password ?? "")))) return fail(401, "INVALID_CREDENTIALS");
      if (!a.verified) return fail(403, "EMAIL_NOT_VERIFIED");
      const tokens = issueTokens(s, a.id);
      save(s);
      return { ...tokens, user: { id: a.id, email: e } };
    },
    async verifyEmail(t) {
      const s = load();
      const v = s.verifications[t];
      if (!v || v.exp <= Date.now()) return fail(400, "INVALID_VERIFICATION_TOKEN");
      delete s.verifications[t]; // one-time
      if (s.accounts[v.email]) s.accounts[v.email].verified = true;
      save(s);
    },
    async resendVerification(email) {
      const e = String(email ?? "").trim().toLowerCase();
      if (!EMAIL.test(e)) return fail(400, "INVALID_EMAIL");
      const s = load();
      const a = s.accounts[e];
      // Like the real server: always succeed, and send nothing for an unknown, verified, or just-mailed account.
      if (!a || a.verified || Date.now() - (s.lastSent[e] ?? 0) < RESEND_MS) return;
      const devLink = issueVerification(s, e);
      save(s);
      return { devLink };
    },
    async plans() {
      await subscriptionOn(false);
      return { plans: MOCK_PLANS };
    },
    async subscription() {
      await subscriptionOn();
      const me = await owner();
      return { subscription: load().subs[me] ?? null };
    },
    async scheduleCancel() {
      const { s, me, sub } = await mySub();
      if (sub.scheduledChange?.action === "cancel") return fail(409, "CANCELLATION_ALREADY_SCHEDULED");
      s.subs[me] = { ...sub, scheduledChange: { action: "cancel", effectiveAt: sub.currentPeriodEnd ?? now() } };
      save(s);
      return { subscription: s.subs[me] };
    },
    async undoCancel() {
      const { s, me, sub } = await mySub();
      if (sub.scheduledChange?.action !== "cancel") return fail(409, "NO_SCHEDULED_CANCELLATION");
      s.subs[me] = { ...sub, scheduledChange: null };
      save(s);
      return { subscription: s.subs[me] };
    },
    async changeInterval(interval) {
      await subscriptionOn();
      if (interval !== "month" && interval !== "year") return fail(400, "INVALID_INTERVAL");
      const { s, me, sub } = await mySub();
      if (sub.interval === interval) return fail(409, "SAME_INTERVAL");
      if (!live(sub) || sub.scheduledChange) return fail(409, "SUBSCRIPTION_NOT_CHANGEABLE");
      // Like the server: a plan with no price for that interval has nothing to change to.
      if (!MOCK_PLANS.find((p) => p.code === sub.planCode)?.prices.some((p) => p.interval === interval)) return fail(409, "SUBSCRIPTION_NOT_CHANGEABLE");
      s.subs[me] = { ...sub, interval };
      save(s);
      return { subscription: s.subs[me] };
    },
    async entitlements() {
      await subscriptionOn();
      const me = await owner();
      const sub = load().subs[me];
      return { products: sub && live(sub) ? (MOCK_PLANS.find((p) => p.code === sub.planCode)?.products ?? []) : [] };
    },
    async mockCheckout(planCode: string, interval: Interval) {
      const me = await owner();
      const s = load();
      s.subs[me] = {
        status: "trialing",
        planCode,
        interval,
        currentPeriodEnd: new Date(Date.now() + TRIAL_MS).toISOString(),
        scheduledChange: null,
      };
      save(s);
    },

    async survey() {
      await owner();
      return MOCK_SURVEY;
    },
    preview,
    async createKit(answers, name) {
      await requireSubscription();
      const p = await preview(answers);
      const me = await owner();
      const s = load();
      const list = s.kits[me] ?? [];
      if (list.length >= KIT_LIMIT) return fail(409, "KIT_LIMIT_EXCEEDED");
      const t = now();
      const kit = { ...p, kitId: `kit_${rand(10)}`, name: name ?? "나만의 AI Kit", version: 1, createdAt: t, updatedAt: t, owner: me, answers };
      s.kits[me] = [kit, ...list];
      save(s);
      return publicKit(kit);
    },
    async listKits() {
      const me = await owner();
      const kits: KitSummary[] = (load().kits[me] ?? []).slice(0, 50).map((k) => ({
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
      await requireSubscription();
      if (patch.name === undefined && patch.answers === undefined) return fail(400, "INVALID_REQUEST");
      if (patch.name !== undefined && (patch.name.length < 1 || patch.name.length > 50)) return fail(400, "INVALID_KIT_NAME");
      const p = patch.answers && (await preview(patch.answers));
      const { s, me, kit } = await findKit(id);
      if (patch.name !== undefined) kit.name = patch.name;
      if (p && JSON.stringify(patch.answers) !== JSON.stringify(kit.answers))
        Object.assign(kit, p, { answers: patch.answers, version: kit.version + 1 });
      kit.updatedAt = now();
      // Newest first, like API-06.
      s.kits[me] = [kit, ...s.kits[me].filter((k) => k.kitId !== id)];
      save(s);
      return publicKit(kit);
    },
    async deleteKit(id) {
      const { s, me } = await findKit(id);
      s.kits[me] = s.kits[me].filter((k) => k.kitId !== id);
      save(s);
    },
    async connection(id) {
      await requireSubscription();
      const { s, me, kit } = await findKit(id);
      const key = issueKey(s, me);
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
      const k = load().keys[await owner()];
      return k ? { exists: true, ...k } : { exists: false };
    },
    async reissueAccountKey() {
      const me = await owner();
      const s = load();
      const k = issueKey(s, me);
      save(s);
      return k;
    },
    async deleteAccountKey() {
      const me = await owner();
      const s = load();
      delete s.keys[me];
      save(s);
    },
    ...mockPresetApi(owner, (status, code) => fail(status, code) as Promise<never>),
  };
}
