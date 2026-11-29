"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useSession } from "@/components/account-links";
import { Button, inputClass } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { safeInfra, type CloudCredential, type NewCredential, type Provider } from "@/lib/safeinfra";
import { MAX_SERVICE_ACCOUNT_BYTES, SERVICE_ACCOUNT_TOO_LARGE, validateAlias, validateServiceAccountJson } from "@/lib/safeinfra-core";

type Errors = Partial<Record<"alias" | "access_key_id" | "secret_access_key" | "service_account_json", string>>;

const PROVIDER_LABEL: Record<Provider, string> = { aws: "AWS", gcp: "GCP" };

// Cloud keys for Safe Infra (API-04~06). Secrets (AWS secret key, GCP key file) are sent once and never shown or stored again.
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
    if (!window.confirm(`'${c.alias}' 키를 삭제할까요?\n이 키를 쓰는 AI 도구는 더 이상 ${PROVIDER_LABEL[c.provider] ?? "클라우드"}에 접근할 수 없어요.`)) return;
    try {
      await safeInfra.deleteCredential(c.id);
      setItems((list) => list?.filter((x) => x.id !== c.id) ?? null);
    } catch (e) {
      setLoadError(errorMessage(e));
    }
  }

  return (
    <section aria-labelledby="cloud-keys" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 id="cloud-keys" className="text-2xl font-bold tracking-[-0.02em]">
          클라우드 키
        </h2>
        <p className="text-mute">AI 도구가 Safe Infra로 AWS·GCP를 다룰 때 쓰는 키예요.</p>
        <p className="text-mute">MCP 사용에는 구독이 필요해요. 구독이 없으면 AI 도구에서 Safe Infra를 쓸 수 없어요.</p>
      </div>

      {loadError && (
        <p role="alert" className="text-sm text-[#e52222]">
          {loadError}
        </p>
      )}
      {items === null && !loadError && <p className="text-mute">불러오는 중…</p>}
      {items && items.length === 0 && <p className="text-mute">등록한 클라우드 키가 없어요.</p>}
      {items && items.length > 0 && (
        <ul className="flex flex-col gap-3">
          {items.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-4 border border-line bg-white p-5">
              <div className="flex flex-col gap-1">
                <p className="font-semibold">
                  <span className="mr-2 bg-surface-2 px-2 py-0.5 text-sm">{PROVIDER_LABEL[c.provider] ?? c.provider}</span>
                  {c.alias}
                </p>
                <p className="font-mono text-sm text-mute">
                  {c.access_key_id_masked} · {c.provider === "gcp" ? "프로젝트" : "계정"} {c.account_id}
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
  const [provider, setProvider] = useState<Provider>("aws");
  // The key file text is held in memory only until it is sent; it never goes to localStorage.
  const [json, setJson] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const fileRead = useRef(0);

  function pickProvider(p: Provider) {
    fileRead.current++; // drops a file read still in flight
    setProvider(p);
    setErrors({});
    setNotice("");
    setJson(""); // switching away must not keep a pasted key around
  }

  async function pickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const input = e.target;
    if (file.size > MAX_SERVICE_ACCOUNT_BYTES) {
      input.value = "";
      setJson("");
      setErrors((cur) => ({ ...cur, service_account_json: SERVICE_ACCOUNT_TOO_LARGE }));
      return;
    }
    const mine = ++fileRead.current;
    try {
      const text = await file.text();
      // Ignore a read that finished after the provider changed or another file was picked.
      if (mine !== fileRead.current) return;
      setJson(text);
      setErrors((cur) => ({ ...cur, service_account_json: undefined }));
    } catch {
      if (mine !== fileRead.current) return;
      input.value = "";
      setErrors((cur) => ({ ...cur, service_account_json: "파일을 읽지 못했어요. 다시 골라 주세요." }));
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const alias = String(fd.get("alias") ?? "").trim();
    const errs: Errors = {};
    const aliasError = validateAlias(alias);
    if (aliasError) errs.alias = aliasError;

    let body: NewCredential | undefined;
    if (provider === "aws") {
      const access_key_id = String(fd.get("access_key_id") ?? "").trim();
      const secret_access_key = String(fd.get("secret_access_key") ?? "").trim();
      if (!access_key_id) errs.access_key_id = "Access Key ID를 입력해 주세요.";
      if (!secret_access_key) errs.secret_access_key = "Secret Access Key를 입력해 주세요.";
      body = { provider: "aws", alias, access_key_id, secret_access_key };
    } else {
      const jsonError = validateServiceAccountJson(json);
      if (jsonError) errs.service_account_json = jsonError;
      body = { provider: "gcp", alias, service_account_json: json.trim() };
    }
    setErrors(errs);
    setNotice("");
    const first = Object.keys(errs)[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setBusy(true);
    try {
      onAdded(await safeInfra.createCredential(body));
      form.reset(); // also clears the secret fields and the chosen file
      setJson("");
      setNotice(`${PROVIDER_LABEL[provider]} 키를 등록했어요.`);
    } catch (err) {
      setNotice(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const field = (name: "alias" | "access_key_id" | "secret_access_key", label: string, props: React.ComponentProps<"input">) => (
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

  const option = (p: Provider) => (
    <label
      className={`flex flex-1 cursor-pointer items-center justify-center border px-4 py-3 text-[15px] font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${provider === p ? "border-accent bg-accent-tint text-accent" : "border-line text-mute"}`}
    >
      <input type="radio" name="provider" className="sr-only" checked={provider === p} onChange={() => pickProvider(p)} />
      {PROVIDER_LABEL[p]}
    </label>
  );

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-5 border border-line bg-white p-6">
      <p className="text-lg font-semibold">클라우드 키 등록</p>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">클라우드</legend>
        <div className="flex gap-3">
          {option("aws")}
          {option("gcp")}
        </div>
      </fieldset>
      {field("alias", "별칭", { placeholder: "prod", autoComplete: "off", maxLength: 32 })}
      {provider === "aws" ? (
        <>
          {field("access_key_id", "Access Key ID", { placeholder: "AKIA…", autoComplete: "off", spellCheck: false })}
          {field("secret_access_key", "Secret Access Key", { type: "password", autoComplete: "new-password" })}
          <p className="text-sm text-mute">Secret Access Key는 등록한 뒤 다시 볼 수 없어요.</p>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <label htmlFor="cc-service_account_json" className="text-sm font-semibold">
              서비스 계정 키 (JSON)
            </label>
            <textarea
              id="cc-service_account_json"
              name="service_account_json"
              rows={6}
              value={json}
              onChange={(e) => {
                fileRead.current++;
                setJson(e.target.value);
                // The text no longer matches the chosen file, so forget the file.
                const f = formRef.current?.querySelector<HTMLInputElement>("#cc-key-file");
                if (f) f.value = "";
              }}
              autoComplete="off"
              spellCheck={false}
              placeholder='{"type": "service_account", …}'
              aria-invalid={!!errors.service_account_json}
              aria-describedby={errors.service_account_json ? "cc-service_account_json-error" : "cc-service_account_json-hint"}
              className="w-full border border-edge bg-white px-4 py-3 font-mono text-sm outline-none transition-colors placeholder:text-steel focus:border-accent focus:ring-1 focus:ring-accent aria-[invalid=true]:border-[#ff4242]"
            />
            {errors.service_account_json ? (
              <p id="cc-service_account_json-error" className="text-sm text-[#e52222]">
                {errors.service_account_json}
              </p>
            ) : (
              <p id="cc-service_account_json-hint" className="text-sm text-steel">
                키 파일의 내용 전체를 붙여 넣거나 파일을 골라 주세요. 64KB 이하만 가능해요.
              </p>
            )}
            <label htmlFor="cc-key-file" className="mt-1 text-sm font-semibold">
              또는 키 파일 고르기
            </label>
            <input
              id="cc-key-file"
              type="file"
              accept=".json,application/json"
              onChange={pickFile}
              className="text-[15px] file:mr-4 file:border file:border-line file:bg-white file:px-4 file:py-2 file:font-semibold"
            />
          </div>
          <p className="text-sm text-mute">키 파일은 등록한 뒤 다시 볼 수 없어요. 이 브라우저에도 저장하지 않아요.</p>
        </>
      )}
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
