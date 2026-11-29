"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/landing-ui";
import { ErrorText, MarketHeader, STATUS, SubNav, useRequireLogin, useRun } from "@/app/market/market-ui";
import { market, saveFile, type Version, type VersionStatus } from "@/lib/market";

// API-11~14, operators only (the server answers 403 to everyone else).
export function Review() {
  const ready = useRequireLogin();
  const { error, run } = useRun();
  const [status, setStatus] = useState<VersionStatus>("pending");
  const [versions, setVersions] = useState<Version[]>();

  useEffect(() => {
    if (!ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount/tab change
    run(() => market.adminVersions(status)).then((r) => setVersions(r?.versions ?? []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, status]);

  if (!ready) return <p className="text-mute">불러오는 중…</p>;
  return (
    <>
      <MarketHeader title="프리셋 검토" sub="올라온 버전을 받아 확인하고 승인하거나 반려해요. 운영자만 쓸 수 있어요." />
      <SubNav />
      <div className="flex gap-2" role="tablist">
        {(["pending", "approved", "rejected"] as const).map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={status === s}
            onClick={() => {
              setVersions(undefined);
              setStatus(s);
            }}
            className={`border px-4 py-2 text-[15px] font-medium ${status === s ? "border-accent bg-accent-tint text-accent" : "border-line bg-white text-mute"}`}
          >
            {STATUS[s]}
          </button>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>
      {!versions ? (
        <p className="text-mute">불러오는 중…</p>
      ) : versions.length === 0 ? (
        <p className="text-mute">{STATUS[status]} 버전이 없어요.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {versions.map((v) => (
            <li key={v.versionId}>
              <VersionCard v={v} onDone={() => setVersions((l) => l?.filter((x) => x.versionId !== v.versionId))} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function VersionCard({ v, onDone }: { v: Version; onDone: () => void }) {
  const { busy, error, run, setError } = useRun();
  const [reason, setReason] = useState("");

  async function approve() {
    if (await run(() => market.approve(v.versionId))) onDone();
  }
  async function reject() {
    if (!reason.trim()) return setError("반려 사유를 입력해 주세요.");
    if (await run(() => market.reject(v.versionId, reason))) onDone();
  }

  return (
    <article className="flex flex-col gap-3 border border-line bg-white p-6">
      <p className="font-semibold">
        {v.presetId} · {v.versionId}
      </p>
      <p className="text-sm text-dim">
        {new Date(v.createdAt).toLocaleString("ko-KR")} ·{" "}
        {v.sourceType === "git" ? `${v.repoUrl}${v.repoRef ? ` (${v.repoRef})` : ""}` : `zip ${(v.fileSize / 1024 / 1024).toFixed(1)}MB`}
        {v.sha256 && ` · sha256 ${v.sha256.slice(0, 12)}…`}
      </p>
      {v.rejectReason && <p className="text-sm">반려 사유: {v.rejectReason}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => run(async () => saveFile(await market.adminDownload(v.versionId)))} className="text-sm font-semibold text-accent underline underline-offset-4">
          zip 받아서 확인
        </button>
      </div>
      {v.status === "pending" && (
        <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center">
          <input
            className="flex-1 border border-line px-4 py-2.5"
            placeholder="반려 사유 (반려할 때만)"
            value={reason}
            maxLength={1000}
            onChange={(e) => setReason(e.target.value)}
            aria-label="반려 사유"
          />
          <Button onClick={reject} disabled={busy} variant="ghost">
            반려
          </Button>
          <Button onClick={approve} disabled={busy}>
            승인
          </Button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </article>
  );
}
