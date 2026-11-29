// Client-side checks for the preset marketplace forms (FE issue #4, API-03/04/06).
// The server validates again; these only catch mistakes before a 50MB upload starts.

export const MAX_ZIP_BYTES = 50 * 1024 * 1024;
export const MAX_PRICE_KRW = 100_000_000;
// Paddle's smallest KRW charge: the server rejects 1..979 (issue #4, BE PR #12), so free (0) or >= 980.
export const MIN_PAID_PRICE_KRW = 980;
export const PRICE_ERROR = `가격은 0원(무료) 또는 ${MIN_PAID_PRICE_KRW}원 이상 100,000,000원 이하의 정수로 입력해 주세요.`;
export const PRICE_HINT = `0원(무료) 또는 ${MIN_PAID_PRICE_KRW}원 이상`;
const GITHUB_REPO = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+?(\.git)?\/?$/;

export type SourceType = "zip" | "git";
/** What the user typed or picked. `file` only needs the fields File has. */
export type SourceFields = { sourceType: SourceType; file?: { name: string; size: number } | null; repoUrl?: string; repoRef?: string };
export type PresetFields = SourceFields & { title: string; description: string; price: string };
export type PresetErrors = Partial<Record<"title" | "description" | "price" | "file" | "repoUrl", string>>;

function titleError(v: string) {
  const n = v.trim().length;
  return n < 1 || n > 100 ? "제목은 1~100자로 입력해 주세요." : undefined;
}
function descriptionError(v: string) {
  const n = v.trim().length;
  return n < 1 || n > 5000 ? "설명은 1~5000자로 입력해 주세요." : undefined;
}

/** Price input → integer KRW, or null unless it is 0 or a whole number in 980..100,000,000. */
export function parsePrice(v: string): number | null {
  const s = v.replace(/,/g, "").trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n === 0 || (n >= MIN_PAID_PRICE_KRW && n <= MAX_PRICE_KRW) ? n : null;
}

export function validateSource(f: SourceFields): PresetErrors {
  const e: PresetErrors = {};
  if (f.sourceType === "zip") {
    if (!f.file) e.file = "zip 파일을 골라 주세요.";
    else if (!f.file.name.toLowerCase().endsWith(".zip")) e.file = "zip 파일만 올릴 수 있어요.";
    else if (f.file.size > MAX_ZIP_BYTES) e.file = "파일은 50MB 이하만 올릴 수 있어요.";
  } else if (!GITHUB_REPO.test(f.repoUrl?.trim() ?? "")) {
    e.repoUrl = "공개 GitHub 저장소 주소를 입력해 주세요. 예: https://github.com/owner/repo";
  }
  return e;
}

export function validatePresetForm(f: PresetFields): PresetErrors {
  const e: PresetErrors = { ...validateSource(f) };
  const t = titleError(f.title);
  if (t) e.title = t;
  const d = descriptionError(f.description);
  if (d) e.description = d;
  if (parsePrice(f.price) === null) e.price = PRICE_ERROR;
  return e;
}

export type PresetPatch = { title?: string; description?: string; priceKrw?: number; listed?: boolean };
export type PatchFields = { title: string; description: string; price: string; listed: boolean };

/**
 * Only the fields that changed go into PATCH (API-04 needs at least one).
 * Returns errors, or the patch (null when nothing changed).
 */
export function buildPresetPatch(
  before: { title: string; description: string; priceKrw: number; listed: boolean },
  f: PatchFields,
): { errors: PresetErrors; patch: PresetPatch | null } {
  const errors: PresetErrors = {};
  const t = titleError(f.title);
  if (t) errors.title = t;
  const d = descriptionError(f.description);
  if (d) errors.description = d;
  // A price saved before the 980 minimum existed stays editable as long as the price field is left alone.
  const untouched = f.price.replace(/,/g, "").trim() === String(before.priceKrw);
  const price = untouched ? before.priceKrw : parsePrice(f.price);
  if (price === null) errors.price = PRICE_ERROR;
  if (Object.keys(errors).length) return { errors, patch: null };

  const patch: PresetPatch = {};
  if (f.title.trim() !== before.title) patch.title = f.title.trim();
  if (f.description.trim() !== before.description) patch.description = f.description.trim();
  if (price !== before.priceKrw) patch.priceKrw = price!;
  if (f.listed !== before.listed) patch.listed = f.listed;
  return { errors, patch: Object.keys(patch).length ? patch : null };
}

/** File name from a Content-Disposition header (RFC 6266 filename* first), or the fallback. */
export function filenameFromDisposition(header: string | null, fallback: string) {
  if (!header) return fallback;
  let name: string | undefined;
  const star = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(header);
  if (star) {
    try {
      name = decodeURIComponent(star[1].trim().replace(/^"|"$/g, ""));
    } catch {}
  }
  if (!name) {
    const plain = /filename\s*=\s*"([^"]+)"|filename\s*=\s*([^;]+)/.exec(header);
    name = (plain?.[1] ?? plain?.[2])?.trim();
  }
  // Never let a server-supplied name carry a path.
  return name ? name.replace(/[\\/]/g, "_") : fallback;
}

export const won = (n: number) => (n === 0 ? "무료" : `₩${n.toLocaleString("ko-KR")}`);
