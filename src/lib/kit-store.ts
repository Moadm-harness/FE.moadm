// "내 AI Kit" storage.
// shortcut: kits live in this browser's localStorage until accounts and the connection server exist;
// then load them from the API and drop this file.
import type { Answers, PlanId } from "./quiz";

export type SavedKit = {
  code: string; // AI Kit number (stable for the same answers)
  token: string; // connection key used in the connect prompt; reissuing replaces it
  answers: Answers;
  plan: PlanId;
  yearly: boolean;
  createdAt: number;
};

const KEY = "moadm.kits.v1";
const EVENT = "moadm-kits";
const EMPTY: SavedKit[] = [];

// localStorage is user-editable, so keep only well-formed entries.
export function parseKits(raw: string | null): SavedKit[] {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return EMPTY;
    return data.filter(
      (k): k is SavedKit =>
        !!k &&
        typeof k.code === "string" &&
        typeof k.token === "string" &&
        typeof k.answers === "object" &&
        k.answers !== null &&
        (k.plan === "starter" || k.plan === "pro") &&
        typeof k.createdAt === "number",
    );
  } catch {
    return EMPTY;
  }
}

/** Adds the kit unless it's already saved (keeps an existing, possibly reissued, token). */
export function addKit(list: SavedKit[], kit: SavedKit) {
  return list.some((k) => k.code === kit.code) ? list : [kit, ...list];
}

export function removeKit(list: SavedKit[], code: string) {
  return list.filter((k) => k.code !== code);
}

export function reissueToken(list: SavedKit[], code: string, token: string) {
  return list.map((k) => (k.code === code ? { ...k, token } : k));
}

export function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 12);
}

export function maskToken(token: string) {
  return `${"•".repeat(8)}${token.slice(-4)}`;
}

// ---- browser-only: useSyncExternalStore adapters ----
let cache: { raw: string | null; list: SavedKit[] } = { raw: null, list: EMPTY };

export function getKitsSnapshot() {
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) cache = { raw, list: parseKits(raw) };
  return cache.list;
}

export const getKitsServerSnapshot = () => EMPTY;

export function subscribeKits(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function writeKits(list: SavedKit[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(EVENT));
}
