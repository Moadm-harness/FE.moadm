"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/landing-ui";
import { useRequireLogin } from "@/components/require-login";
import { ApiError, api, errorMessage } from "@/lib/api";
import { PRICE_HINT, parsePrice, validatePresetForm, type PresetErrors } from "@/lib/preset-form";
import { SourceFields, TextArea, TextField, appendSource, emptySource } from "../fields";

// API-03: multipart upload of a new preset.
export function NewPresetForm() {
  const session = useRequireLogin();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("0");
  const [source, setSource] = useState(emptySource);
  const [errors, setErrors] = useState<PresetErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  if (!session) return <p className="text-mute">불러오는 중…</p>;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    const found = validatePresetForm({ title, description, price, ...source });
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;

    const form = new FormData();
    form.set("title", title.trim());
    form.set("description", description.trim());
    form.set("priceKrw", String(parsePrice(price)));
    appendSource(form, source);
    setSending(true);
    try {
      const created = await api.createPreset(form);
      router.push(`/my/presets/${encodeURIComponent(created.presetId)}`);
    } catch (err) {
      if (err instanceof ApiError && err.code === "PAYLOAD_TOO_LARGE") setErrors({ file: "파일은 50MB 이하만 올릴 수 있어요." });
      else setFormError(errorMessage(err));
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6 border border-line bg-white p-7 md:p-8">
      <TextField id="title" label="제목" value={title} maxLength={100} error={errors.title} onChange={(e) => setTitle(e.target.value)} />
      <TextArea
        id="description"
        label="설명"
        value={description}
        maxLength={5000}
        error={errors.description}
        hint="어떤 사람에게, 무엇을 만들 때 좋은지 적어 주세요."
        onChange={(e) => setDescription(e.target.value)}
      />
      <TextField
        id="price"
        label="가격 (원)"
        inputMode="numeric"
        value={price}
        error={errors.price}
        hint={`${PRICE_HINT} (0원이면 무료로 받을 수 있어요.)`}
        onChange={(e) => setPrice(e.target.value)}
      />
      <SourceFields value={source} onChange={setSource} errors={errors} />
      <p aria-live="polite" className="text-sm text-[#e52222] empty:hidden">
        {formError}
      </p>
      <Button type="submit" disabled={sending}>
        {sending ? "올리는 중…" : "심사 요청하기"}
      </Button>
    </form>
  );
}
