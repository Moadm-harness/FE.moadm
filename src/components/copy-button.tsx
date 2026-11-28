"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      // Clipboard can be blocked (permissions, insecure context); tell the user to copy by hand.
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <>
      <Button type="button" onClick={copy} className="shrink-0 !h-10 !px-4 !text-[15px]">
        {state === "copied" ? "복사됨" : "복사하기"}
      </Button>
      <span role="status" className="sr-only">
        {state === "copied" ? "연결 문장을 복사했어요" : state === "failed" ? "복사하지 못했어요. 직접 선택해서 복사해 주세요" : ""}
      </span>
    </>
  );
}
