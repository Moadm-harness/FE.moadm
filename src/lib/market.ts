// Client for the preset marketplace (FE issue #4, prefix /v1). Same switch as lib/api.ts:
// with NEXT_PUBLIC_API_URL unset, calls go to the in-browser mock below.
import { ApiError } from "./api";
import { accessToken } from "./safeinfra";
import { getSessionSnapshot } from "./session";
import { validatePreset, validateSource, type Source } from "./market-rules";

export * from "./market-rules";

export type Preset = { presetId: string; sellerId: string; title: string; description: string; priceKrw: number; createdAt: string; updatedAt: string };
export type VersionStatus = "pending" | "approved" | "rejected";
export type SourceType = "zip" | "git";
export type MyPreset = Preset & {
  listed: boolean;
  approvedVersionId: string | null;
  latestVersion: { versionId: string; status: VersionStatus; rejectReason: string | null; sourceType: SourceType; createdAt: string };
};
export type Version = {
  versionId: string;
  presetId: string;
  sourceType: SourceType;
  repoUrl: string | null;
  repoRef: string | null;
  fileSize: number;
  sha256: string;
  status: VersionStatus;
  rejectReason: string | null;
  createdAt: string;
};
export type Purchase = {
  purchaseId: string;
  presetId: string;
  amountKrw: number;
  status: "pending" | "paid" | "refunded";
  paddleTransactionId: string | null;
  createdAt: string;
};
export type Page<K extends string, T> = Record<K, T[]> & { nextCursor: string | null };
export type NewPreset = { title: string; description: string; priceKrw: number; source: Source };

export type MarketApi = {
  list(cursor?: string): Promise<Page<"presets", Preset>>;
  get(id: string): Promise<Preset>;
  create(p: NewPreset): Promise<MyPreset>;
  update(id: string, patch: Partial<Pick<MyPreset, "title" | "description" | "priceKrw" | "listed">>): Promise<MyPreset>;
  remove(id: string): Promise<void>;
  addVersion(id: string, s: Source): Promise<MyPreset>;
  mine(cursor?: string): Promise<Page<"presets", MyPreset>>;
  purchase(id: string): Promise<Purchase>;
  purchases(cursor?: string): Promise<Page<"purchases", Purchase>>;
  download(id: string): Promise<{ blob: Blob; filename: string }>;
  adminVersions(status: VersionStatus, cursor?: string): Promise<Page<"versions", Version>>;
  adminDownload(versionId: string): Promise<{ blob: Blob; filename: string }>;
  approve(versionId: string): Promise<Version>;
  reject(versionId: string, reason: string): Promise<Version>;
};

const qs = (o: Record<string, string | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
};

function form(fields: Record<string, string | number | undefined>, s?: Source) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) f.set(k, String(v));
  if (s) {
    f.set("sourceType", s.sourceType);
    if (s.sourceType === "zip") f.set("file", s.file);
    else {
      f.set("repoUrl", s.repoUrl.trim());
      if (s.repoRef?.trim()) f.set("repoRef", s.repoRef.trim());
    }
  }
  return f;
}

const BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

async function send(method: string, path: string, body?: FormData | object, auth = true): Promise<Response> {
  const headers: Record<string, string> = {};
  if (auth) headers.Authorization = `Bearer ${await accessToken()}`;
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(`${BASE}/v1${path}`, { method, headers, body: body instanceof FormData ? body : body && JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "NETWORK", "서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(res.status, data.code ?? (res.status === 413 ? "PAYLOAD_TOO_LARGE" : "INTERNAL_ERROR"), data.message ?? "");
  }
  return res;
}
const json = async <T>(r: Promise<Response>): Promise<T> => {
  const res = await r;
  return res.status === 204 ? (undefined as T) : res.json();
};
const file = async (r: Promise<Response>, fallback: string) => {
  const res = await r;
  const cd = res.headers.get("Content-Disposition") ?? "";
  const m = /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(cd);
  return { blob: await res.blob(), filename: m ? decodeURIComponent(m[1] ?? m[2]) : fallback };
};
const enc = encodeURIComponent;

const httpMarket: MarketApi = {
  list: (cursor) => json(send("GET", `/presets${qs({ cursor })}`, undefined, false)),
  get: (id) => json(send("GET", `/presets/${enc(id)}`, undefined, false)),
  create: (p) => json(send("POST", "/presets", form({ title: p.title.trim(), description: p.description.trim(), priceKrw: p.priceKrw }, p.source))),
  update: (id, patch) => json(send("PATCH", `/presets/${enc(id)}`, patch)),
  remove: (id) => json(send("DELETE", `/presets/${enc(id)}`)),
  addVersion: (id, s) => json(send("POST", `/presets/${enc(id)}/versions`, form({}, s))),
  mine: (cursor) => json(send("GET", `/account/presets${qs({ cursor })}`)),
  purchase: (id) => json(send("POST", `/presets/${enc(id)}/purchases`)),
  purchases: (cursor) => json(send("GET", `/account/purchases${qs({ cursor })}`)),
  download: (id) => file(send("GET", `/presets/${enc(id)}/download`), `${id}.zip`),
  adminVersions: (status, cursor) => json(send("GET", `/admin/preset-versions${qs({ status, cursor })}`)),
  adminDownload: (id) => file(send("GET", `/admin/preset-versions/${enc(id)}/download`), `${id}.zip`),
  approve: (id) => json(send("POST", `/admin/preset-versions/${enc(id)}/approve`)),
  reject: (id, reason) => json(send("POST", `/admin/preset-versions/${enc(id)}/reject`, { reason })),
};

// ---- In-browser mock ----
// shortcut: everyone is an operator, paid purchases are "paid" at once (no Paddle), and uploaded zips
// live only in memory until reload. Delete once the backend is deployed.
type MStore = { presets: (MyPreset & { versions: Version[] })[]; purchases: (Purchase & { buyer: string })[] };
const MKEY = "moadm.mock-market.v1";
const zips = new Map<string, Blob>();
const mload = (): MStore => {
  try {
    const v = JSON.parse(localStorage.getItem(MKEY) ?? "");
    if (v?.presets && v?.purchases) return v;
  } catch {}
  return { presets: [], purchases: [] };
};
const msave = (s: MStore) => localStorage.setItem(MKEY, JSON.stringify(s));
const id = (p: string) => `${p}_${Math.random().toString(36).slice(2, 10)}`;
const iso = () => new Date().toISOString();
const PAGE = 20;
const paginate = <T>(all: T[], cursor?: string) => {
  const start = Number(cursor ?? 0) || 0;
  return { items: all.slice(start, start + PAGE), nextCursor: start + PAGE < all.length ? String(start + PAGE) : null };
};
const fail = (status: number, code: string): never => {
  throw new ApiError(status, code, code);
};
const me = () => {
  const s = getSessionSnapshot();
  return s ? s.email : fail(401, "UNAUTHORIZED");
};
const pub = ({ presetId, sellerId, title, description, priceKrw, createdAt, updatedAt }: Preset): Preset => ({
  presetId,
  sellerId,
  title,
  description,
  priceKrw,
  createdAt,
  updatedAt,
});
const mine = ({ versions: _v, ...p }: MStore["presets"][number]): MyPreset => p;
const isPublic = (p: MyPreset) => p.listed && p.approvedVersionId !== null;

function newVersion(presetId: string, s: Source): Version {
  const versionId = id("ver");
  if (s.sourceType === "zip") zips.set(versionId, s.file);
  return {
    versionId,
    presetId,
    sourceType: s.sourceType,
    repoUrl: s.sourceType === "git" ? s.repoUrl.trim() : null,
    repoRef: s.sourceType === "git" ? s.repoRef?.trim() || null : null,
    fileSize: s.sourceType === "zip" ? s.file.size : 0,
    sha256: "",
    status: "pending",
    rejectReason: null,
    createdAt: iso(),
  };
}
const latest = (v: Version) => ({ versionId: v.versionId, status: v.status, rejectReason: v.rejectReason, sourceType: v.sourceType, createdAt: v.createdAt });
const zipOf = (v: Version) => ({
  blob: zips.get(v.versionId) ?? new Blob([`mock preset ${v.presetId}\n${v.repoUrl ?? "(zip not kept after reload)"}\n`], { type: "application/zip" }),
  filename: `${v.presetId}.zip`,
});

const mockMarket: MarketApi = {
  async list(cursor) {
    const r = paginate(mload().presets.filter(isPublic).map(pub), cursor);
    return { presets: r.items, nextCursor: r.nextCursor };
  },
  async get(pid) {
    const p = mload().presets.find((x) => x.presetId === pid);
    if (!p || !isPublic(p)) return fail(404, "PRESET_NOT_FOUND");
    return pub(p);
  },
  async create(n) {
    const who = me();
    if (Object.keys(validatePreset(n)).length) return fail(400, "INVALID_REQUEST");
    const s = mload();
    const presetId = id("pre");
    const v = newVersion(presetId, n.source);
    const p = { presetId, sellerId: who, title: n.title.trim(), description: n.description.trim(), priceKrw: n.priceKrw, createdAt: iso(), updatedAt: iso(), listed: true, approvedVersionId: null, latestVersion: latest(v), versions: [v] };
    s.presets.unshift(p);
    msave(s);
    return mine(p);
  },
  async update(pid, patch) {
    const who = me();
    const s = mload();
    const p = s.presets.find((x) => x.presetId === pid) ?? fail(404, "PRESET_NOT_FOUND");
    if (p.sellerId !== who) return fail(403, "FORBIDDEN");
    Object.assign(p, patch, { updatedAt: iso() });
    msave(s);
    return mine(p);
  },
  async remove(pid) {
    const who = me();
    const s = mload();
    const p = s.presets.find((x) => x.presetId === pid) ?? fail(404, "PRESET_NOT_FOUND");
    if (p.sellerId !== who) return fail(403, "FORBIDDEN");
    s.presets = s.presets.filter((x) => x !== p);
    msave(s);
  },
  async addVersion(pid, src) {
    const who = me();
    if (validateSource(src)) return fail(400, "INVALID_REQUEST");
    const s = mload();
    const p = s.presets.find((x) => x.presetId === pid) ?? fail(404, "PRESET_NOT_FOUND");
    if (p.sellerId !== who) return fail(403, "FORBIDDEN");
    if (p.latestVersion.status === "pending") return fail(409, "VERSION_PENDING");
    const v = newVersion(pid, src);
    p.versions.unshift(v);
    p.latestVersion = latest(v);
    msave(s);
    return mine(p);
  },
  async mine(cursor) {
    const who = me();
    const r = paginate(mload().presets.filter((p) => p.sellerId === who).map(mine), cursor);
    return { presets: r.items, nextCursor: r.nextCursor };
  },
  async purchase(pid) {
    const who = me();
    const s = mload();
    const p = s.presets.find((x) => x.presetId === pid);
    if (!p || !isPublic(p)) return fail(404, "PRESET_NOT_FOUND");
    if (p.sellerId === who) return fail(403, "OWN_PRESET");
    if (s.purchases.some((x) => x.buyer === who && x.presetId === pid && x.status === "paid")) return fail(409, "ALREADY_PURCHASED");
    const b = { purchaseId: id("pur"), presetId: pid, amountKrw: p.priceKrw, status: "paid" as const, paddleTransactionId: null, createdAt: iso(), buyer: who };
    s.purchases.unshift(b);
    msave(s);
    const { buyer: _b, ...out } = b;
    return out;
  },
  async purchases(cursor) {
    const who = me();
    const r = paginate(
      mload()
        .purchases.filter((x) => x.buyer === who)
        .map(({ buyer: _b, ...x }) => x),
      cursor,
    );
    return { purchases: r.items, nextCursor: r.nextCursor };
  },
  async download(pid) {
    const who = me();
    const s = mload();
    const p = s.presets.find((x) => x.presetId === pid) ?? fail(404, "PRESET_NOT_FOUND");
    const bought = s.purchases.some((x) => x.buyer === who && x.presetId === pid && x.status === "paid");
    if (p.sellerId !== who && !bought) return fail(403, "FORBIDDEN");
    const v = p.versions.find((x) => x.versionId === p.approvedVersionId) ?? fail(404, "PRESET_NOT_FOUND");
    return zipOf(v);
  },
  async adminVersions(status, cursor) {
    me();
    const r = paginate(
      mload()
        .presets.flatMap((p) => p.versions)
        .filter((v) => v.status === status),
      cursor,
    );
    return { versions: r.items, nextCursor: r.nextCursor };
  },
  async adminDownload(vid) {
    me();
    const v = mload().presets.flatMap((p) => p.versions).find((x) => x.versionId === vid) ?? fail(404, "PRESET_VERSION_NOT_FOUND");
    return zipOf(v);
  },
  async approve(vid) {
    return decide(vid, "approved", null);
  },
  async reject(vid, reason) {
    if (!reason.trim() || reason.length > 1000) return fail(400, "INVALID_REQUEST");
    return decide(vid, "rejected", reason.trim());
  },
};

async function decide(vid: string, status: VersionStatus, reason: string | null) {
  me();
  const s = mload();
  const p = s.presets.find((x) => x.versions.some((v) => v.versionId === vid)) ?? fail(404, "PRESET_VERSION_NOT_FOUND");
  const v = p.versions.find((x) => x.versionId === vid)!;
  if (v.status !== "pending") return fail(409, "VERSION_NOT_PENDING");
  v.status = status;
  v.rejectReason = reason;
  if (status === "approved") p.approvedVersionId = vid;
  if (p.latestVersion.versionId === vid) p.latestVersion = latest(v);
  msave(s);
  return v;
}

export const market: MarketApi = BASE ? httpMarket : mockMarket;

const MESSAGES: Record<string, string> = {
  INVALID_REQUEST: "입력한 내용을 다시 확인해 주세요.",
  UNAUTHORIZED: "로그인이 필요해요.",
  FORBIDDEN: "이 프리셋에 대한 권한이 없어요.",
  PRESET_NOT_FOUND: "프리셋을 찾을 수 없어요.",
  PRESET_VERSION_NOT_FOUND: "버전을 찾을 수 없어요.",
  PAYLOAD_TOO_LARGE: "파일은 50MB까지 올릴 수 있어요.",
  INVALID_PRESET_FILE: "zip 파일을 열 수 없어요. 파일을 확인해 주세요.",
  INVALID_REPOSITORY: "저장소를 가져올 수 없어요. 공개 저장소인지, 주소와 브랜치가 맞는지 확인해 주세요.",
  UNSUPPORTED_SOURCE_TYPE: "zip 파일이나 GitHub 저장소만 올릴 수 있어요.",
  UPSTREAM_ERROR: "GitHub에서 저장소를 가져오지 못했어요. 잠시 후 다시 시도해 주세요.",
  SERVICE_BUSY: "요청이 많아요. 잠시 후 다시 시도해 주세요.",
  VERSION_PENDING: "검토 중인 버전이 있어요. 검토가 끝난 뒤 새 버전을 올려 주세요.",
  VERSION_NOT_PENDING: "이미 처리된 버전이에요.",
  OWN_PRESET: "내가 올린 프리셋은 구매할 수 없어요.",
  ALREADY_PURCHASED: "이미 구매한 프리셋이에요.",
  PRESET_CHANGED: "프리셋 정보가 바뀌었어요. 새로고침한 뒤 다시 시도해 주세요.",
  PAYMENT_ERROR: "결제를 시작하지 못했어요. 잠시 후 다시 시도해 주세요.",
};

export function marketError(e: unknown) {
  if (e instanceof ApiError) return MESSAGES[e.code] ?? (e.code === "NETWORK" ? e.message : "문제가 생겼어요. 잠시 후 다시 시도해 주세요.");
  return "문제가 생겼어요. 잠시 후 다시 시도해 주세요.";
}


/** Saves a downloaded zip through a temporary link. */
export function saveFile({ blob, filename }: { blob: Blob; filename: string }) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Paddle.js opens checkout for a transaction the server created (API-08); the webhook confirms payment.
type PaddleJs = { Initialize(o: { token: string; eventCallback?: (e: { name: string }) => void }): void; Checkout: { open(o: { transactionId: string }): void } };
let paddle: Promise<PaddleJs> | null = null;
let onPaid = () => {};
export function openPaddle(transactionId: string, onDone: () => void) {
  const clientToken = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
  if (!clientToken) return Promise.reject(new ApiError(0, "PAYMENT_ERROR", "Paddle client token missing"));
  paddle ??= new Promise<PaddleJs>((resolve, reject) => {
    const s = Object.assign(document.createElement("script"), { src: "https://cdn.paddle.com/paddle/v2/paddle.js", async: true });
    s.onload = () => {
      const P = (window as unknown as { Paddle: PaddleJs }).Paddle;
      P.Initialize({ token: clientToken, eventCallback: (e) => e.name === "checkout.completed" && onPaid() });
      resolve(P);
    };
    s.onerror = () => {
      paddle = null;
      reject(new ApiError(0, "PAYMENT_ERROR", "Paddle.js failed to load"));
    };
    document.head.append(s);
  });
  return paddle.then((P) => {
    onPaid = onDone;
    P.Checkout.open({ transactionId });
  });
}
