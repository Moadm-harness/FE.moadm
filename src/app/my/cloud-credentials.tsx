"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSession } from "@/components/account-links";
import { Button, inputClass } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { safeInfra, type CloudCredential } from "@/lib/safeinfra";
import { validateAlias } from "@/lib/safeinfra-core";

type Errors = Partial<Record<"alias" | "access_key_id" | "secret_access_key", string>>;

// AWS keys for Safe Infra (API-04~06). The secret is sent once and never shown or stored again.
export function CloudCredentials() {
  const loggedIn = !!useSession();
  const [items, setItems] = useState<CloudCredential[] | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!loggedIn) return;
    let active = true;
    safeInfra.listCredentials().then(
      (r) => active && setItems(r.items),
      (e) => active && setLoadError(errorMessage(e)),
    );
    return () => {
      active = false;
    };
  }, [loggedIn]);

  if (!loggedIn) return null;

  async function remove(c: CloudCredential) {
    if (!window.confirm(`'${c.alias}' 키를 삭제할까요?\n이 키를 쓰는 AI 도구는 더 이상 AWS에 접근할 수 없어요.`)) return;
    try {
      await safeInfra.deleteCredential(c.id);
      setItems((list) => list?.filter((x) => x.id !== c.id) ?? null);
    } catch (e) {
      setLoadError(errorMessage(e));
    }
  }

  return (
    <section aria-labelledby="aws-keys" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 id="aws-keys" className="text-2xl font-bold tracking-[-0.02em]">
          AWS 키
        </h2>
        <p className="text-mute">AI 도구가 Safe Infra로 AWS를 다룰 때 쓰는 키예요.</p>
      </div>

      {loadError && (
        <p role="alert" className="text-sm text-[#e52222]">
          {loadError}
        </p>
      )}
      {items === null && !loadError && <p className="text-mute">불러오는 중…</p>}
      {items && items.length === 0 && <p className="text-mute">등록한 AWS 키가 없어요.</p>}
      {items && items.length > 0 && (
        <ul className="flex flex-col gap-3">
          {items.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-4 border border-line bg-white p-5">
              <div className="flex flex-col gap-1">
                <p className="font-semibold">{c.alias}</p>
                <p className="font-mono text-sm text-mute">
                  {c.access_key_id_masked} · 계정 {c.account_id}
                </p>
                <p className="text-sm text-mute">등록일 {new Date(c.created_at).toLocaleDateString("ko-KR")}</p>
              </div>
              <Button type="button" variant="ghost" onClick={() => remove(c)} aria-label={`${c.alias} 키 삭제`}>
                삭제
              </Button>
            </li>
          ))}
        </ul>
      )}

      <AddCredential onAdded={(c) => setItems((list) => [c, ...(list ?? [])])} />
    </section>
  );
}

function AddCredential({ onAdded }: { onAdded: (c: CloudCredential) => void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const alias = String(fd.get("alias") ?? "").trim();
    const access_key_id = String(fd.get("access_key_id") ?? "").trim();
    const secret_access_key = String(fd.get("secret_access_key") ?? "").trim();
    const errs: Errors = {};
    const aliasError = validateAlias(alias);
    if (aliasError) errs.alias = aliasError;
    if (!access_key_id) errs.access_key_id = "Access Key ID를 입력해 주세요.";
    if (!secret_access_key) errs.secret_access_key = "Secret Access Key를 입력해 주세요.";
    setErrors(errs);
    setNotice("");
    const first = Object.keys(errs)[0];
    if (first) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setBusy(true);
    try {
      onAdded(await safeInfra.createCredential({ provider: "aws", alias, access_key_id, secret_access_key }));
      form.reset(); // also clears the secret from the field
      setNotice("AWS 키를 등록했어요.");
    } catch (err) {
      setNotice(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const field = (name: keyof Errors, label: string, props: React.ComponentProps<"input">) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={`cc-${name}`} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={`cc-${name}`}
        name={name}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `cc-${name}-error` : undefined}
        className={inputClass}
        {...props}
      />
      {errors[name] && (
        <p id={`cc-${name}-error`} className="text-sm text-[#e52222]">
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-5 border border-line bg-white p-6">
      <p className="text-lg font-semibold">AWS 키 등록</p>
      {field("alias", "별칭", { placeholder: "prod", autoComplete: "off", maxLength: 32 })}
      {field("access_key_id", "Access Key ID", { placeholder: "AKIA…", autoComplete: "off", spellCheck: false })}
      {field("secret_access_key", "Secret Access Key", { type: "password", autoComplete: "new-password" })}
      <p className="text-sm text-mute">Secret Access Key는 등록한 뒤 다시 볼 수 없어요.</p>
      <Button type="submit" disabled={busy} className="self-start">
        {busy ? "확인하는 중…" : "등록"}
      </Button>
      {notice && (
        <p role="status" className="text-[15px]">
          {notice}
        </p>
      )}
    </form>
  );
}
