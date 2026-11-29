"use client";

import { useState } from "react";
import type { Source } from "@/lib/market";

export const field = "w-full border border-line bg-white px-4 py-3 text-[16px] outline-none focus:border-accent";
export const label = "flex flex-col gap-2 text-[15px] font-semibold";

/** zip file or public GitHub repo. Returns the current Source (file may be missing until picked). */
export function useSourceFields() {
  const [type, setType] = useState<"zip" | "git">("zip");
  const [file, setFile] = useState<File | null>(null);
  const [repoUrl, setRepoUrl] = useState("");
  const [repoRef, setRepoRef] = useState("");
  const source: Source = type === "zip" ? { sourceType: "zip", file: file as File } : { sourceType: "git", repoUrl, repoRef };

  const fields = (
    <fieldset className="flex flex-col gap-4">
      <legend className="pb-2 text-[15px] font-semibold">파일 올리는 방법</legend>
      <div className="flex gap-6">
        {(["zip", "git"] as const).map((t) => (
          <label key={t} className="flex items-center gap-2 text-[15px]">
            <input type="radio" name="sourceType" checked={type === t} onChange={() => setType(t)} />
            {t === "zip" ? "zip 파일 (최대 50MB)" : "공개 GitHub 저장소"}
          </label>
        ))}
      </div>
      {type === "zip" ? (
        <input type="file" accept=".zip,application/zip" aria-label="zip 파일" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <label className={label}>
            저장소 주소
            <input className={field} value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/owner/repo" />
          </label>
          <label className={label}>
            브랜치·태그 (선택)
            <input className={field} value={repoRef} onChange={(e) => setRepoRef(e.target.value)} placeholder="main" />
          </label>
        </div>
      )}
    </fieldset>
  );
  return { source, fields };
}
