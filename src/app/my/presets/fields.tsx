"use client";

import type { ComponentProps } from "react";
import type { VersionStatus } from "@/lib/api";
import type { PresetErrors, SourceType } from "@/lib/preset-form";

const input =
  "w-full border border-edge bg-white px-4 text-base outline-none transition-colors placeholder:text-steel focus:border-accent focus:ring-1 focus:ring-accent aria-[invalid=true]:border-[#ff4242]";

export const VERSION_LABEL: Record<VersionStatus, string> = { pending: "심사 중", approved: "승인됨", rejected: "반려됨" };

function Message({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error)
    return (
      <p id={`${id}-error`} className="text-sm text-[#e52222]">
        {error}
      </p>
    );
  return hint ? (
    <p id={`${id}-hint`} className="text-sm text-steel">
      {hint}
    </p>
  ) : null;
}
const describedBy = (id: string, error?: string, hint?: string) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function TextField({ id, label, error, hint, ...props }: { id: string; label: string; error?: string; hint?: string } & ComponentProps<"input">) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input id={id} name={id} aria-invalid={!!error} aria-describedby={describedBy(id, error, hint)} className={`${input} h-12`} {...props} />
      <Message id={id} error={error} hint={hint} />
    </div>
  );
}

export function TextArea({ id, label, error, hint, ...props }: { id: string; label: string; error?: string; hint?: string } & ComponentProps<"textarea">) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <textarea id={id} name={id} rows={6} aria-invalid={!!error} aria-describedby={describedBy(id, error, hint)} className={`${input} py-3`} {...props} />
      <Message id={id} error={error} hint={hint} />
    </div>
  );
}

export type SourceState = { sourceType: SourceType; file: File | null; repoUrl: string; repoRef: string };
export const emptySource: SourceState = { sourceType: "zip", file: null, repoUrl: "", repoRef: "" };

/** Puts the source part of API-03 / API-06 into a multipart body. */
export function appendSource(form: FormData, s: SourceState) {
  form.set("sourceType", s.sourceType);
  if (s.sourceType === "zip" && s.file) form.set("file", s.file);
  if (s.sourceType === "git") {
    form.set("repoUrl", s.repoUrl.trim());
    if (s.repoRef.trim()) form.set("repoRef", s.repoRef.trim());
  }
}

// zip upload or public GitHub repository (API-03 / API-06 share these fields).
export function SourceFields({
  value,
  onChange,
  errors,
}: {
  value: SourceState;
  onChange: (v: SourceState) => void;
  errors: PresetErrors;
}) {
  const option = (t: SourceType, label: string) => (
    <label
      className={`flex flex-1 cursor-pointer items-center justify-center border px-4 py-3 text-[15px] font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${value.sourceType === t ? "border-accent bg-accent-tint text-accent" : "border-line text-mute"}`}
    >
      <input type="radio" name="sourceType" className="sr-only" checked={value.sourceType === t} onChange={() => onChange({ ...value, sourceType: t })} />
      {label}
    </label>
  );
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-sm font-semibold">프리셋 파일</legend>
      <div className="flex gap-3">
        {option("zip", "zip 파일 올리기")}
        {option("git", "GitHub 저장소")}
      </div>
      {value.sourceType === "zip" ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="file" className="text-sm font-semibold">
            zip 파일
          </label>
          <input
            id="file"
            type="file"
            accept=".zip,application/zip"
            aria-invalid={!!errors.file}
            aria-describedby={describedBy("file", errors.file, "최대 50MB")}
            onChange={(e) => onChange({ ...value, file: e.target.files?.[0] ?? null })}
            className="text-[15px] file:mr-4 file:border file:border-line file:bg-white file:px-4 file:py-2 file:font-semibold"
          />
          <Message id="file" error={errors.file} hint="최대 50MB" />
        </div>
      ) : (
        <>
          <TextField
            id="repoUrl"
            label="저장소 주소"
            placeholder="https://github.com/owner/repo"
            value={value.repoUrl}
            error={errors.repoUrl}
            hint="공개 저장소만 가져올 수 있어요."
            onChange={(e) => onChange({ ...value, repoUrl: e.target.value })}
          />
          <TextField
            id="repoRef"
            label="브랜치·태그 (선택)"
            placeholder="main"
            value={value.repoRef}
            onChange={(e) => onChange({ ...value, repoRef: e.target.value })}
          />
        </>
      )}
    </fieldset>
  );
}
