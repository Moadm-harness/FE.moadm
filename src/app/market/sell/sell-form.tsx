"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/landing-ui";
import { market, validatePreset } from "@/lib/market";
import { ErrorText, MarketHeader, SubNav, useRequireLogin, useRun } from "../market-ui";
import { field, label, useSourceFields } from "../source-fields";

// API-03: the preset starts with a pending version; it shows in the market once an operator approves it.
export function SellForm() {
  const ready = useRequireLogin();
  const router = useRouter();
  const { busy, error, run } = useRun();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("0");
  const { source, fields } = useSourceFields();
  const [errors, setErrors] = useState<ReturnType<typeof validatePreset>>({});

  async function submit(e: FormEvent) {
    e.preventDefault();
    const p = { title, description, priceKrw: Number(price), source };
    const v = validatePreset(p);
    setErrors(v);
    if (Object.keys(v).length) return;
    if (await run(() => market.create(p))) router.push("/market/mine");
  }

  if (!ready) return <p className="text-mute">불러오는 중…</p>;
  return (
    <>
      <MarketHeader title="프리셋 등록" sub="운영자가 내용을 확인한 뒤 마켓에 올라가요. 보통 하루 안에 끝나요." />
      <SubNav />
      <form onSubmit={submit} noValidate className="flex flex-col gap-6 border border-line bg-white p-7 md:p-8">
        <label className={label}>
          제목
          <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} aria-invalid={!!errors.title} />
          <ErrorText>{errors.title}</ErrorText>
        </label>
        <label className={label}>
          설명
          <textarea className={`${field} min-h-40`} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} aria-invalid={!!errors.description} />
          <ErrorText>{errors.description}</ErrorText>
        </label>
        <label className={label}>
          가격 (원, 0이면 무료)
          <input className={field} type="number" inputMode="numeric" min={0} max={100000000} step={1} value={price} onChange={(e) => setPrice(e.target.value)} aria-invalid={!!errors.priceKrw} />
          <ErrorText>{errors.priceKrw}</ErrorText>
        </label>
        {fields}
        <ErrorText>{errors.source}</ErrorText>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy}>
          {busy ? "올리는 중…" : "검토 요청하기"}
        </Button>
      </form>
    </>
  );
}
