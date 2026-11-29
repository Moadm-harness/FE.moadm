// Pure rules for the preset marketplace (FE issue #4), kept free of imports so tests can load them.

/** zip: file; git: repoUrl (+ repoRef). */
export type Source = { sourceType: "zip"; file: File } | { sourceType: "git"; repoUrl: string; repoRef?: string };

export const MAX_ZIP = 50 * 1024 * 1024;

/** Problems with the form before it's sent (the server checks the same rules). */
export function validatePreset(p: { title: string; description: string; priceKrw: number; source: Source }) {
  const e: Partial<Record<"title" | "description" | "priceKrw" | "source", string>> = {};
  const t = p.title.trim().length;
  if (t < 1 || t > 100) e.title = "제목은 1~100자로 입력해 주세요.";
  const d = p.description.trim().length;
  if (d < 1 || d > 5000) e.description = "설명은 1~5000자로 입력해 주세요.";
  if (!Number.isInteger(p.priceKrw) || p.priceKrw < 0 || p.priceKrw > 100_000_000) e.priceKrw = "가격은 0원~1억 원 사이 정수로 입력해 주세요.";
  e.source = validateSource(p.source);
  if (!e.source) delete e.source;
  return e;
}

export function validateSource(s: Source) {
  if (s.sourceType === "zip") {
    if (!s.file || !/\.zip$/i.test(s.file.name)) return "zip 파일을 골라 주세요.";
    if (s.file.size > MAX_ZIP) return "파일은 50MB까지 올릴 수 있어요.";
  } else if (!/^https:\/\/github\.com\/[^/\s]+\/[^/\s]+?(\.git)?\/?$/.test(s.repoUrl.trim())) return "공개 GitHub 저장소 주소를 입력해 주세요. 예: https://github.com/owner/repo";
  return undefined;
}

export const krw = (n: number) => (n === 0 ? "무료" : `₩${n.toLocaleString("ko-KR")}`);
