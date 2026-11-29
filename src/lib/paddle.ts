// Paddle.js overlay checkout (FE issue #2). Loaded from Paddle's CDN on first use, as Paddle requires
// (Paddle.js must not be self-hosted), so there's no npm dependency.
// Env: NEXT_PUBLIC_PADDLE_CLIENT_TOKEN (client-side token), NEXT_PUBLIC_PADDLE_ENV ("sandbox" | "production").

type PaddleEvent = { name?: string };
type PaddleJs = {
  Environment: { set(env: "sandbox"): void };
  Initialize(o: { token: string; eventCallback?: (e: PaddleEvent) => void }): void;
  Checkout: {
    open(o: {
      items: { priceId: string; quantity: number }[];
      customer?: { email: string };
      customData: Record<string, string>;
      settings?: { locale?: string; displayMode?: "overlay" };
    }): void;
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
 * Opens the overlay checkout. customData.user_id is required: the server uses it to match the
 * Paddle subscription to the account (issue #2, "FE가 해야 하는 것" 1).
 */
export async function openCheckout(o: { priceId: string; userId: string; email: string; onCompleted(): void; onClosed?(): void }) {
  const p = await load();
  onEvent = (e) => {
    if (e.name === "checkout.completed") o.onCompleted();
    else if (e.name === "checkout.closed") o.onClosed?.();
  };
  p.Checkout.open({
    items: [{ priceId: o.priceId, quantity: 1 }],
    customer: { email: o.email },
    customData: { user_id: o.userId },
    settings: { locale: "ko", displayMode: "overlay" },
  });
}
