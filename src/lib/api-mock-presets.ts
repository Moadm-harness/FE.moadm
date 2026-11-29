// In-browser stand-in for the preset marketplace of FE issue #4 (API-01~10), used while NEXT_PUBLIC_API_URL is unset.
// shortcut: metadata lives in localStorage; uploaded zip bytes live only in memory (after a reload the
// download is an empty zip). Delete this file once the backend is deployed.
// New versions are approved immediately, because the operator review screen (API-11~14)
// is out of scope for this FE work; the real server keeps them "pending" until an operator approves.
import type { Api, MarketPreset, MyPreset, PresetVersion } from "./api";
import { MAX_PRICE_KRW, MAX_ZIP_BYTES, MIN_PAID_PRICE_KRW } from "./preset-form";
import type { Purchase } from "./purchase";

type PresetApi = Pick<
  Api,
  | "listPresets"
  | "getPreset"
  | "createPreset"
  | "updatePreset"
  | "deletePreset"
  | "addPresetVersion"
  | "myPresets"
  | "purchasePreset"
  | "myPurchases"
  | "downloadPreset"
>;
type StoredPreset = MarketPreset & { seller: string; listed: boolean; approvedVersionId: string | null; versions: PresetVersion[] };
type Store = { presets: StoredPreset[]; purchases: (Purchase & { buyer: string })[] };

const KEY = "moadm.mock-api.presets.v1";
const zips = new Map<string, Blob>();
// The smallest valid zip: just the end-of-central-directory record.
const EMPTY_ZIP = new Uint8Array([0x50, 0x4b, 0x05, 0x06, ...new Array(18).fill(0)]);

const load = (): Store => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "");
    if (v && Array.isArray(v.presets) && Array.isArray(v.purchases)) return v;
  } catch {}
  return { presets: [], purchases: [] };
};
const save = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s));
const now = () => new Date().toISOString();
const rand = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => (b % 36).toString(36)).join("");

const toPublic = ({ presetId, sellerId, title, description, priceKrw, createdAt, updatedAt }: StoredPreset): MarketPreset => ({
  presetId,
  sellerId,
  title,
  description,
  priceKrw,
  createdAt,
  updatedAt,
});
const toMine = (p: StoredPreset): MyPreset => {
  const v = p.versions[p.versions.length - 1];
  return {
    ...toPublic(p),
    listed: p.listed,
    approvedVersionId: p.approvedVersionId,
    latestVersion: { versionId: v.versionId, status: v.status, rejectReason: v.rejectReason, sourceType: v.sourceType, createdAt: v.createdAt },
  };
};
const isPublic = (p: StoredPreset) => p.listed && p.approvedVersionId !== null;

function paginate<T>(items: T[], cursor?: string, limit = 20) {
  const start = cursor ? Number(cursor) : 0;
  const end = start + limit;
  return { items: items.slice(start, end), nextCursor: end < items.length ? String(end) : null };
}

/** What Paddle's webhook does on the real server: mark the purchase with this transaction as paid. */
export function mockConfirmPayment(transactionId: string) {
  const s = load();
  const p = s.purchases.find((x) => x.paddleTransactionId === transactionId);
  if (p) {
    p.status = "paid";
    save(s);
  }
}

export function mockPresetApi(owner: () => Promise<string>, fail: (status: number, code: string) => Promise<never>): PresetApi {
  async function pageQuery(q: { cursor?: string; limit?: number } = {}) {
    if (q.cursor !== undefined && !/^\d+$/.test(q.cursor)) await fail(400, "INVALID_REQUEST");
    if (q.limit !== undefined && (!Number.isInteger(q.limit) || q.limit < 1 || q.limit > 100)) await fail(400, "INVALID_REQUEST");
    return q;
  }

  async function newVersion(form: FormData, presetId: string): Promise<PresetVersion> {
    const sourceType = form.get("sourceType");
    const base = { versionId: `ver_${rand(10)}`, presetId, status: "approved" as const, rejectReason: null, createdAt: now() };
    if (sourceType === "zip") {
      const file = form.get("file");
      if (!(file instanceof Blob)) return fail(400, "INVALID_REQUEST");
      if (file.size > MAX_ZIP_BYTES) return fail(413, "PAYLOAD_TOO_LARGE");
      const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
      if (head[0] !== 0x50 || head[1] !== 0x4b) return fail(422, "INVALID_PRESET_FILE");
      zips.set(base.versionId, file);
      return { ...base, sourceType, repoUrl: null, repoRef: null, fileSize: file.size, sha256: rand(32) };
    }
    if (sourceType === "git") {
      const repoUrl = form.get("repoUrl");
      if (typeof repoUrl !== "string" || !repoUrl.startsWith("https://github.com/")) return fail(422, "INVALID_REPOSITORY");
      const ref = form.get("repoRef");
      return { ...base, sourceType, repoUrl, repoRef: typeof ref === "string" && ref ? ref : null, fileSize: 0, sha256: rand(32) };
    }
    return fail(422, "UNSUPPORTED_SOURCE_TYPE");
  }

  async function mine(id: string) {
    const s = load();
    const p = s.presets.find((x) => x.presetId === id);
    if (!p) return fail(404, "PRESET_NOT_FOUND");
    if (p.seller !== (await owner())) return fail(403, "FORBIDDEN");
    return { s, p };
  }

  // API-03/04: free, or Paddle's KRW minimum and up.
  const validPrice = (n: number) => Number.isInteger(n) && (n === 0 || (n >= MIN_PAID_PRICE_KRW && n <= MAX_PRICE_KRW));
  const text = (v: FormDataEntryValue | null, max: number) => {
    const t = typeof v === "string" ? v.trim() : "";
    return t.length >= 1 && t.length <= max ? t : null;
  };

  return {
    async listPresets(q) {
      const { cursor, limit } = await pageQuery(q);
      const all = load().presets.filter(isPublic).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const { items, nextCursor } = paginate(all, cursor, limit);
      return { presets: items.map(toPublic), nextCursor };
    },
    async getPreset(id) {
      const p = load().presets.find((x) => x.presetId === id);
      if (!p || !isPublic(p)) return fail(404, "PRESET_NOT_FOUND");
      return toPublic(p);
    },
    async createPreset(form) {
      const me = await owner();
      const title = text(form.get("title"), 100);
      const description = text(form.get("description"), 5000);
      const price = Number(form.get("priceKrw"));
      if (!title || !description || !validPrice(price)) return fail(400, "INVALID_REQUEST");
      const presetId = `pre_${rand(10)}`;
      const version = await newVersion(form, presetId);
      const t = now();
      const p: StoredPreset = {
        presetId,
        sellerId: `acc_${me}`,
        seller: me,
        title,
        description,
        priceKrw: price,
        createdAt: t,
        updatedAt: t,
        listed: true,
        approvedVersionId: version.versionId,
        versions: [version],
      };
      const s = load();
      s.presets.push(p);
      save(s);
      return toMine(p);
    },
    async updatePreset(id, patch) {
      const { s, p } = await mine(id);
      if (!Object.keys(patch).length) return fail(400, "INVALID_REQUEST");
      if (patch.priceKrw !== undefined && !validPrice(patch.priceKrw)) return fail(400, "INVALID_REQUEST");
      Object.assign(p, patch, { updatedAt: now() });
      save(s);
      return toMine(p);
    },
    async deletePreset(id) {
      const { s } = await mine(id);
      s.presets = s.presets.filter((x) => x.presetId !== id);
      save(s);
    },
    async addPresetVersion(id, form) {
      const { p } = await mine(id);
      if (p.versions[p.versions.length - 1].status === "pending") return fail(409, "VERSION_PENDING");
      const version = await newVersion(form, id);
      // Re-load: newVersion awaited a file read, and another tab may have saved meanwhile.
      const s = load();
      const fresh = s.presets.find((x) => x.presetId === id);
      if (!fresh) return fail(404, "PRESET_NOT_FOUND");
      fresh.versions.push(version);
      fresh.approvedVersionId = version.versionId;
      fresh.updatedAt = now();
      save(s);
      return toMine(fresh);
    },
    async myPresets(q) {
      const { cursor, limit } = await pageQuery(q);
      const me = await owner();
      const all = load().presets.filter((p) => p.seller === me).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const { items, nextCursor } = paginate(all, cursor, limit);
      return { presets: items.map(toMine), nextCursor };
    },
    async purchasePreset(id) {
      const me = await owner();
      const s = load();
      const p = s.presets.find((x) => x.presetId === id);
      if (!p || !isPublic(p)) return fail(404, "PRESET_NOT_FOUND");
      if (p.seller === me) return fail(403, "OWN_PRESET");
      const existing = s.purchases.find((x) => x.presetId === id && x.buyer === me && x.status !== "refunded");
      if (existing?.status === "paid") return fail(409, "ALREADY_PURCHASED");
      if (existing) {
        if (existing.amountKrw !== p.priceKrw) return fail(409, "PRESET_CHANGED");
        const { buyer: _b, ...pub } = existing;
        return pub;
      }
      const free = p.priceKrw === 0;
      const purchase: Purchase = {
        purchaseId: `pur_${rand(10)}`,
        presetId: id,
        amountKrw: p.priceKrw,
        status: free ? "paid" : "pending",
        paddleTransactionId: free ? null : `txn_mock_${rand(12)}`,
        createdAt: now(),
      };
      s.purchases.push({ ...purchase, buyer: me });
      save(s);
      return purchase;
    },
    async myPurchases(q) {
      const { cursor, limit } = await pageQuery(q);
      const me = await owner();
      const all = load()
        .purchases.filter((x) => x.buyer === me)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(({ buyer: _b, ...pub }) => pub);
      const { items, nextCursor } = paginate(all, cursor, limit);
      return { purchases: items, nextCursor };
    },
    async downloadPreset(id) {
      const me = await owner();
      const s = load();
      const p = s.presets.find((x) => x.presetId === id);
      if (!p || !p.approvedVersionId) return fail(404, "PRESET_NOT_FOUND");
      const bought = s.purchases.some((x) => x.presetId === id && x.buyer === me && x.status === "paid");
      if (p.seller !== me && !bought) return isPublic(p) ? fail(403, "FORBIDDEN") : fail(404, "PRESET_NOT_FOUND");
      const blob = zips.get(p.approvedVersionId) ?? new Blob([EMPTY_ZIP], { type: "application/zip" });
      return { blob, filename: `${p.title}.zip` };
    },
  };
}
