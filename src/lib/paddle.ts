// Paddle checkout for paid presets (FE issue #4: API-08 returns pending + paddleTransactionId, the server
// confirms payment by webhook). Paddle.js v2 is loaded from Paddle's CDN on first use, not bundled.
import { usingMock } from "./api";
import { mockConfirmPayment } from "./api-mock-presets";

const SCRIPT = "https://cdn.paddle.com/paddle/v2/paddle.js";
const CLIENT_TOKEN = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
const SANDBOX = process.env.NEXT_PUBLIC_PADDLE_ENV === "sandbox";

type PaddleEvent = { name?: string };
type PaddleJs = {
  Environment: { set(env: "sandbox"): void };
  Initialize(o: { token: string; eventCallback?: (e: PaddleEvent) => void }): void;
  Checkout: { open(o: { transactionId: string }): void };
};
declare global {
  interface Window {
    Paddle?: PaddleJs;
  }
}

export class CheckoutUnavailable extends Error {}

let loading: Promise<PaddleJs> | null = null;
// Paddle.Initialize takes one event callback for the page, so route events to the checkout that is open now.
let onEvent: ((e: PaddleEvent) => void) | null = null;

function loadPaddle(token: string) {
  loading ??= new Promise<PaddleJs>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => {
      const p = window.Paddle;
      if (!p) return reject(new CheckoutUnavailable("Paddle.js did not load"));
      if (SANDBOX) p.Environment.set("sandbox");
      p.Initialize({ token, eventCallback: (e) => onEvent?.(e) });
      resolve(p);
    };
    s.onerror = () => reject(new CheckoutUnavailable("Paddle.js did not load"));
    document.head.append(s);
  }).catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

/**
 * Opens Paddle checkout for the transaction from API-08.
 * "completed" only means the buyer finished the window; the purchase is paid once API-09 says so.
 */
export async function openCheckout(transactionId: string): Promise<"completed" | "closed"> {
  if (!CLIENT_TOKEN) {
    // shortcut: with the in-browser mock there is no Paddle account, so act as if payment and webhook succeeded.
    if (usingMock) {
      mockConfirmPayment(transactionId);
      return "completed";
    }
    throw new CheckoutUnavailable("NEXT_PUBLIC_PADDLE_CLIENT_TOKEN is not set");
  }
  const paddle = await loadPaddle(CLIENT_TOKEN);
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
    paddle.Checkout.open({ transactionId });
  });
}
