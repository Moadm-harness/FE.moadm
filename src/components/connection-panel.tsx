"use client";

import Link from "next/link";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui";
import { ApiError, api, errorMessage, type Connection } from "@/lib/api";

// API-10. Only on click: getting a connection can issue a new account key, which disconnects tools
// using the old one. The result (it holds the secret accountKey) stays in this component's state only.
export function ConnectionPanel({ kitId }: { kitId: string }) {
  const [conn, setConn] = useState<Connection | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // 403 SUBSCRIPTION_REQUIRED: connecting needs a valid subscription (issue #14). Right after payment it can
  // still be 403 until Paddle's webhook arrives, so the button stays usable.
  const [needSub, setNeedSub] = useState(false);

  async function load() {
    if (conn && !window.confirm("연결 문장을 다시 받을까요?\n지금 연결된 AI 도구는 연결이 끊겨요. 새 문장을 다시 붙여 넣어 주세요.")) return;
    setBusy(true);
    setError("");
    setNeedSub(false);
    try {
      setConn(await api.connection(kitId));
    } catch (e) {
      setError(errorMessage(e));
      setNeedSub(e instanceof ApiError && e.code === "SUBSCRIPTION_REQUIRED");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {conn && (
        <>
          <Copyable label="AI 도구에 보낼 문장" text={conn.prompt} />
          <Copyable label="터미널 명령어" text={conn.command} mono />
          <p className="text-sm text-steel">
            계정 키 <span className="font-mono">{conn.keyPrefix}…</span> · 이 키는 다시 보여 드리지 않아요.
          </p>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-[#e52222]">
          {error}
          {needSub && (
            <>
              {" "}
              <Link href="/my" className="underline underline-offset-4">
                구독 확인하기
              </Link>
            </>
          )}
        </p>
      )}
      <div>
        <Button type="button" onClick={load} disabled={busy} variant={conn ? "ghost" : undefined} className="!h-10 !px-4 !text-[15px]">
          {busy ? "받는 중…" : conn ? "다시 받기" : "연결 문장 받기"}
        </Button>
      </div>
    </div>
  );
}

function Copyable({ label, text, mono = false }: { label: string; text: string; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex flex-col gap-3 border border-edge bg-paper p-4 sm:flex-row sm:items-center">
        <p className={`min-w-0 flex-1 text-[15px] leading-relaxed break-all select-all ${mono ? "font-mono" : ""}`}>{text}</p>
        <CopyButton text={text} />
      </div>
    </div>
  );
}
