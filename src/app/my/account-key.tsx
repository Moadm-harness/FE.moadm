"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { useRequireLogin } from "@/components/require-login";
import { api, errorMessage, type AccountKeyStatus, type NewAccountKey } from "@/lib/api";

// API-11~13. The account key lets AI tools fetch every kit of this account.
// A newly issued key is shown once from state and never stored in the browser.
export function AccountKey() {
  const session = useRequireLogin();
  const [status, setStatus] = useState<AccountKeyStatus | null>(null);
  const [fresh, setFresh] = useState<NewAccountKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!session) return;
    let live = true;
    api.accountKey().then(
      (s) => live && setStatus(s),
      (e) => live && setError(errorMessage(e)),
    );
    return () => {
      live = false;
    };
  }, [session]);

  async function run(confirmText: string, fn: () => Promise<void>) {
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const reissue = () =>
    run(
      status?.exists ? "계정 키를 다시 발급할까요?\n지금 키는 바로 쓸 수 없게 되고, 연결된 AI 도구는 모두 끊겨요." : "계정 키를 발급할까요?",
      async () => {
        const k = await api.reissueAccountKey();
        setFresh(k);
        setStatus({ exists: true, keyPrefix: k.keyPrefix, createdAt: k.createdAt });
      },
    );
  const remove = () =>
    run("계정 키를 삭제할까요?\n연결된 AI 도구는 모두 끊겨요.", async () => {
      await api.deleteAccountKey();
      setFresh(null);
      setStatus({ exists: false });
    });

  if (!status && !error) return null;
  return (
    <section className="flex flex-col gap-4 border border-line bg-white p-7 md:p-8" aria-labelledby="account-key-title">
      <h2 id="account-key-title" className="text-xl font-bold">
        계정 키
      </h2>
      <p className="text-[15px] text-mute">AI 도구가 내 AI Kit을 받아 갈 때 쓰는 키예요. 다른 사람에게 알려 주지 마세요.</p>
      {status && (
        <p className="text-[15px]">
          {status.exists ? (
            <>
              <span className="font-mono">{status.keyPrefix}…</span>
              {status.createdAt && <span className="text-dim"> · {new Date(status.createdAt).toLocaleDateString("ko-KR")} 발급</span>}
            </>
          ) : (
            "발급한 키가 없어요."
          )}
        </p>
      )}
      {fresh && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">새 계정 키 (지금만 보여요)</p>
          <div className="flex flex-col gap-3 border border-line bg-bg-alt p-4 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1 font-mono text-[15px] break-all select-all">{fresh.accountKey}</p>
            <CopyButton text={fresh.accountKey} />
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-[#e52222]">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-5">
        <button type="button" onClick={reissue} disabled={busy} className="text-sm font-semibold text-accent underline underline-offset-4 disabled:opacity-50">
          {status?.exists ? "키 재발급" : "키 발급"}
        </button>
        {status?.exists && (
          <button type="button" onClick={remove} disabled={busy} className="text-sm font-semibold text-[#e52222] disabled:opacity-50">
            키 삭제
          </button>
        )}
      </div>
    </section>
  );
}
