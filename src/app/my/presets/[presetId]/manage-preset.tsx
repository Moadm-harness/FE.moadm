"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/landing-ui";
import { useRequireLogin } from "@/components/require-login";
import { ApiError, api, errorMessage, type MyPreset } from "@/lib/api";
import { PRICE_HINT, buildPresetPatch, validateSource, type PresetErrors } from "@/lib/preset-form";
import { SourceFields, TextArea, TextField, VERSION_LABEL, appendSource, emptySource } from "../fields";

/** The issue has no "get my preset" API, so find it in API-07 pages. */
async function findMyPreset(presetId: string): Promise<MyPreset | null> {
  let cursor: string | undefined;
  for (let i = 0; i < 20; i++) {
    const page = await api.myPresets(cursor ? { cursor, limit: 100 } : { limit: 100 });
    const found = page.presets.find((p) => p.presetId === presetId);
    if (found) return found;
    if (!page.nextCursor) return null;
    cursor = page.nextCursor;
  }
  return null;
}

// API-04 edit · API-05 delete · API-06 new version.
export function ManagePreset({ presetId }: { presetId: string }) {
  const session = useRequireLogin();
  const loggedIn = !!session;
  const [preset, setPreset] = useState<MyPreset | "missing" | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setPreset((await findMyPreset(presetId)) ?? "missing");
    } catch (e) {
      setLoadError(errorMessage(e));
    }
  }, [presetId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch once logged in
    if (loggedIn) load();
  }, [loggedIn, load]);

  if (!session || (!preset && !loadError)) return <p className="text-mute">불러오는 중…</p>;
  if (!preset)
    return (
      <div className="flex flex-col items-start gap-4 border border-line bg-white p-8" role="alert">
        <p className="text-mute">{loadError}</p>
        <Button onClick={load}>다시 시도</Button>
      </div>
    );
  if (preset === "missing")
    return (
      <div className="flex flex-col items-start gap-4 border border-line bg-white p-8">
        <p className="text-lg font-bold">프리셋을 찾을 수 없어요</p>
        <ButtonLink href="/my/presets">내 프리셋으로</ButtonLink>
      </div>
    );

  // key: reset the form to the server copy when the basic info changes (not when only a new version is added).
  const infoKey = JSON.stringify([preset.title, preset.description, preset.priceKrw, preset.listed]);
  return (
    <div className="flex flex-col gap-8">
      <EditForm key={infoKey} preset={preset} onSaved={setPreset} />
      <NewVersion preset={preset} onSaved={setPreset} />
      <DeletePreset preset={preset} />
    </div>
  );
}

const panel = "flex flex-col gap-6 border border-line bg-white p-7 md:p-8";

function EditForm({ preset, onSaved }: { preset: MyPreset; onSaved: (p: MyPreset) => void }) {
  const [title, setTitle] = useState(preset.title);
  const [description, setDescription] = useState(preset.description);
  const [price, setPrice] = useState(String(preset.priceKrw));
  const [listed, setListed] = useState(preset.listed);
  const [errors, setErrors] = useState<PresetErrors>({});
  const [note, setNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    const { errors: found, patch } = buildPresetPatch(preset, { title, description, price, listed });
    setErrors(found);
    setNote(null);
    if (Object.keys(found).length) return;
    if (!patch) return setNote("바뀐 내용이 없어요.");
    setSaving(true);
    try {
      onSaved(await api.updatePreset(preset.presetId, patch));
    } catch (err) {
      setNote(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className={panel}>
      <h2 className="text-xl font-bold">기본 정보</h2>
      <TextField id="title" label="제목" value={title} maxLength={100} error={errors.title} onChange={(e) => setTitle(e.target.value)} />
      <TextArea id="description" label="설명" value={description} maxLength={5000} error={errors.description} onChange={(e) => setDescription(e.target.value)} />
      <TextField id="price" label="가격 (원)" inputMode="numeric" value={price} error={errors.price} hint={PRICE_HINT} onChange={(e) => setPrice(e.target.value)} />
      <label className="flex cursor-pointer items-center gap-3 text-[15px] font-medium">
        <input type="checkbox" checked={listed} onChange={(e) => setListed(e.target.checked)} className="size-[18px] accent-[var(--color-accent)]" />
        목록에 공개하기
      </label>
      <p aria-live="polite" className="text-sm text-mute empty:hidden">
        {note}
      </p>
      <Button type="submit" disabled={saving} className="sm:w-fit">
        {saving ? "저장 중…" : "저장하기"}
      </Button>
    </form>
  );
}

function NewVersion({ preset, onSaved }: { preset: MyPreset; onSaved: (p: MyPreset) => void }) {
  const [source, setSource] = useState(emptySource);
  const [errors, setErrors] = useState<PresetErrors>({});
  const [note, setNote] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const v = preset.latestVersion;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    const found = validateSource(source);
    setErrors(found);
    setNote(null);
    if (Object.keys(found).length) return;
    const form = new FormData();
    appendSource(form, source);
    setSending(true);
    try {
      onSaved(await api.addPresetVersion(preset.presetId, form));
      setSource(emptySource);
      setNote("새 버전을 올렸어요. 심사가 끝나면 구매자에게 새 버전이 전달돼요.");
    } catch (err) {
      if (err instanceof ApiError && err.code === "PAYLOAD_TOO_LARGE") setErrors({ file: "파일은 50MB 이하만 올릴 수 있어요." });
      else setNote(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className={panel}>
      <div className="flex flex-col gap-2">
        <h2 className="text-xl font-bold">버전</h2>
        <p className="text-[15px] text-mute">
          최신 버전: {VERSION_LABEL[v.status]} · {v.sourceType === "zip" ? "zip 파일" : "GitHub 저장소"} ·{" "}
          {new Date(v.createdAt).toLocaleDateString("ko-KR")}
        </p>
        {v.status === "rejected" && v.rejectReason && <p className="text-sm text-[#e52222]">반려 사유: {v.rejectReason}</p>}
      </div>
      <SourceFields value={source} onChange={setSource} errors={errors} />
      <p aria-live="polite" className="text-sm text-mute empty:hidden">
        {note}
      </p>
      <Button type="submit" variant="ghost" disabled={sending || v.status === "pending"} className="sm:w-fit">
        {v.status === "pending" ? "심사 중인 버전이 있어요" : sending ? "올리는 중…" : "새 버전 올리기"}
      </Button>
    </form>
  );
}

function DeletePreset({ preset }: { preset: MyPreset }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function remove() {
    if (!window.confirm(`${preset.title}을 삭제할까요?\n삭제하면 되돌릴 수 없어요.`)) return;
    setBusy(true);
    try {
      await api.deletePreset(preset.presetId);
      router.push("/my/presets");
    } catch (err) {
      setNote(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <button type="button" onClick={remove} disabled={busy} className="text-[15px] font-medium text-[#e52222] hover:underline disabled:opacity-40">
        {busy ? "삭제하는 중…" : "프리셋 삭제하기"}
      </button>
      <p aria-live="polite" className="text-sm text-[#e52222] empty:hidden">
        {note}
      </p>
    </div>
  );
}
