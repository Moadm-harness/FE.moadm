// Keeps the 15-minute access token fresh with the 30-day refresh token (FE issue #2, API-04).
// Kept free of browser APIs so the rules can be unit tested.
import type { Session, Tokens } from "./session";

/** Refresh this long before expiry so a request doesn't leave with a token that dies on the way. */
export const REFRESH_EARLY_MS = 30_000;

export type TokenKeeperDeps = {
  read(): Session | null;
  /** POST /auth/refresh. Rejects when the refresh token is no longer valid. */
  refresh(refreshToken: string): Promise<Tokens>;
  save(s: Session): void;
  clear(): void;
  now(): number;
};

export class NotLoggedIn extends Error {}

export function createTokenKeeper(d: TokenKeeperDeps) {
  // One refresh at a time: the server revokes the old refresh token, so a second parallel
  // refresh with the same token would fail and log the user out.
  let inflight: Promise<string> | null = null;

  function refreshNow(): Promise<string> {
    inflight ??= (async () => {
      const s = d.read();
      if (!s) throw new NotLoggedIn();
      // Logout (or another login) while the refresh is in flight: don't bring the old session back.
      const unchanged = () => d.read()?.refreshToken === s.refreshToken;
      let t: Tokens;
      try {
        t = await d.refresh(s.refreshToken);
      } catch {
        if (unchanged()) d.clear();
        throw new NotLoggedIn();
      }
      if (!unchanged()) throw new NotLoggedIn();
      d.save({ ...s, token: t.accessToken, refreshToken: t.refreshToken, expiresAt: d.now() + t.expiresIn * 1000 });
      return t.accessToken;
    })().finally(() => {
      inflight = null;
    });
    return inflight;
  }

  /** A usable access token, refreshing first when it is (about to be) expired. */
  async function accessToken(): Promise<string> {
    const s = d.read();
    if (!s) throw new NotLoggedIn();
    if (s.expiresAt - REFRESH_EARLY_MS > d.now()) return s.token;
    return refreshNow();
  }

  return { accessToken, refreshNow };
}
