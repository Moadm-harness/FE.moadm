"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useSession } from "@/components/account-links";
import { Button } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { safeInfra, type AuthorizeRequest } from "@/lib/safeinfra";
import { consentLoginHref } from "@/lib/safeinfra-core";

const noop = () => () => {};
const readRequestId = () => new URLSearchParams(window.location.search).get("request_id") ?? "";

// An MCP client sent the user here (API-10 redirect). Show who asks (API-11), then send the decision (API-12).
export function Consent() {
  const requestId = useSyncExternalStore(noop, readRequestId, () => null);
  const session = useSession();
  const loggedIn = !!session;
  const router = useRouter();
  const [req, setReq] = useState<AuthorizeRequest | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!requestId) return; // server render, or no id (shown below)
    if (!loggedIn) return router.replace(consentLoginHref(requestId));
    let active = true;
    safeInfra.getAuthorizeRequest(requestId).then(
      (r) => active && setReq(r),
      (e) => active && setError(errorMessage(e)),
    );
    return () => {
      active = false;
    };
  }, [requestId, loggedIn, router]);

  async function decide(approve: boolean) {
    if (!requestId) return;
    setBusy(true);
    try {
      const { redirect_url } = await safeInfra.decideAuthorizeRequest(requestId, approve);
      window.location.assign(redirect_url);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  const shownError = requestId === "" ? "요청 정보가 없어요. AI 도구에서 연결을 다시 시작해 주세요." : error;
  if (shownError) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-[28px] leading-tight">연결을 진행할 수 없어요</h1>
        <p role="alert" className="text-[17px] text-graphite">
          {shownError}
        </p>
      </div>
    );
  }
  if (!req) {
    return (
      <p role="status" className="text-[17px] text-graphite">
        불러오는 중…
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-[28px] leading-tight md:text-[32px]">AI 도구 연결을 허용할까요?</h1>
        <p className="text-[17px] text-graphite">
          허용하면 이 AI 도구가 <span className="font-semibold text-ink">{session?.email}</span> 계정으로 Moadm Safe Infra를 쓸 수 있어요.
        </p>
      </div>

      <dl className="flex flex-col gap-4 border border-edge bg-white p-5 text-[15px]">
        <div className="flex flex-col gap-1">
          <dt className="text-sm text-steel">앱 이름 (등록한 쪽이 정한 이름이에요)</dt>
          <dd className="font-semibold break-all">{req.client_name || "(이름 없음)"}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-sm text-steel">돌아갈 주소</dt>
          <dd className="font-mono font-semibold break-all">{req.redirect_host}</dd>
        </div>
        {req.scope && (
          <div className="flex flex-col gap-1">
            <dt className="text-sm text-steel">권한 범위</dt>
            <dd className="font-mono break-all">{req.scope}</dd>
          </div>
        )}
      </dl>
      <p className="text-sm text-graphite">앱 이름은 누구나 정할 수 있어요. 돌아갈 주소가 내가 쓰는 AI 도구와 맞는지 확인해 주세요.</p>

      <div className="flex flex-wrap gap-3">
        <Button type="button" disabled={busy} onClick={() => decide(true)}>
          허용
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={() => decide(false)}>
          거부
        </Button>
      </div>
    </div>
  );
}
