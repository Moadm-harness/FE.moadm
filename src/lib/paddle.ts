// Paddle.js overlay checkout (FE issue #2). Loaded from Paddle's CDN on first use, as Paddle requires
// (Paddle.js must not be self-hosted), so there's no npm dependency.
// Env: NEXT_PUBLIC_PADDLE_CLIENT_TOKEN (client-side token), NEXT_PUBLIC_PADDLE_ENV ("sandbox" | "production").
// Two flows share one Paddle.js instance: subscriptions (issue #2, items + customData) and preset purchases
// (issue #4, a transaction the server already created).
import { usingMock } from "./api";
import { mockConfirmPayment } from "./api-mock-presets";

type PaddleEvent = { name?: string };
type PaddleJs = {
  Environment: { set(env: "sandbox"): void };
  Initialize(o: { token: string; eventCallback?: (e: PaddleEvent) => void }): void;
  Checkout: {
    open(
      o:
        | {
            items: { priceId: string; quantity: number }[];
            customer?: { email: string };
            customData: Record<string, string>;
            settings?: { locale?: string; displayMode?: "overlay" };
          }
        | { transactionId: string; settings?: { locale?: string; displayMode?: "overlay" } },
    ): void;
  };
};
declare global {
  interface Window {
    Paddle?: PaddleJs;
  }
}

const TOKEN = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
const SANDBOX = process.env.NEXT_PUBLIC_PADDLE_ENV !== "production";
const SRC = "https://cdn.paddle.com/paddle/v2/paddle.js";

export const paddleConfigured = !!TOKEN;

// Paddle.Initialize may be called once per page, so the event handler is swapped per checkout instead.
let onEvent: ((e: PaddleEvent) => void) | null = null;
let ready: Promise<PaddleJs> | null = null;

function load(): Promise<PaddleJs> {
  ready ??= new Promise<PaddleJs>((resolve, reject) => {
    const init = () => {
      const p = window.Paddle;
      if (!p || !TOKEN) return reject(new Error("Paddle unavailable"));
      if (SANDBOX) p.Environment.set("sandbox");
      p.Initialize({ token: TOKEN, eventCallback: (e) => onEvent?.(e) });
      resolve(p);
    };
    if (window.Paddle) return init();
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = init;
    s.onerror = () => reject(new Error("Paddle.js failed to load"));
    document.head.appendChild(s);
  }).catch((e) => {
    ready = null; // allow a retry after a network error
    throw e;
  });
  return ready;
}

/**
 * Opens the overlay checkout. customData.account_id is required: without it the server can't tell
 * who owns the Paddle subscription (issue #14, "FE가 해야 하는 것" 1).
 */
export async function openCheckout(o: { priceId: string; accountId: string; email: string; onCompleted(): void; onClosed?(): void }) {
  const p = await load();
  onEvent = (e) => {
    if (e.name === "checkout.completed") o.onCompleted();
    else if (e.name === "checkout.closed") o.onClosed?.();
  };
  p.Checkout.open({
    items: [{ priceId: o.priceId, quantity: 1 }],
    customer: { email: o.email },
    customData: { account_id: o.accountId },
    settings: { locale: "ko", displayMode: "overlay" },
  });
}

export class CheckoutUnavailable extends Error {}

/**
 * Opens checkout for the transaction from API-08 (issue #4).
 * "completed" only means the buyer finished the window; the purchase is paid once API-09 says so (webhook).
 */
export async function openTransactionCheckout(transactionId: string): Promise<"completed" | "closed"> {
  if (!TOKEN) {
    // shortcut: with the in-browser mock there is no Paddle account, so act as if payment and webhook succeeded.
    if (usingMock) {
      mockConfirmPayment(transactionId);
      return "completed";
    }
    throw new CheckoutUnavailable("NEXT_PUBLIC_PADDLE_CLIENT_TOKEN is not set");
  }
  const p = await load().catch(() => {
    throw new CheckoutUnavailable("Paddle.js did not load");
  });
  return new Promise((resolve, reject) => {
    // Resolve on completion right away (Paddle keeps its success screen open), so polling starts sooner.
    onEvent = (e) => {
      if (e.name === "checkout.completed" || e.name === "checkout.closed") {
        onEvent = null;
        resolve(e.name === "checkout.completed" ? "completed" : "closed");
      } else if (e.name === "checkout.error") {
        // Without this the caller waits forever if Paddle fails before showing its window.
        onEvent = null;
        reject(new CheckoutUnavailable("Paddle checkout error"));
      }
    };
    p.Checkout.open({ transactionId, settings: { locale: "ko", displayMode: "overlay" } });
  });
}
