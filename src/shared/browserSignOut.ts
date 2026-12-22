import type { BrowserKind } from './types';

/**
 * Signing a person out of a browser profile. ZamuVault never touches passwords, cookies or history
 * itself: it opens the browser, in the same profile, where the person signs out.
 *
 * - web:     the official sign-out page of the account provider (Google for Chrome, Microsoft for Edge).
 * - clear:   a window of that profile; the person presses Ctrl+Shift+Delete there. Clearing cookies
 *            signs out of every website.
 * - account: a window of that profile; the person signs the browser account out from the profile menu.
 *
 * Chrome and Edge refuse chrome:// and edge:// settings pages given on the command line, so the
 * settings themselves cannot be opened directly: the interface shows the short steps instead.
 */
export type BrowserProfileAction = 'web' | 'clear' | 'account';

export const BROWSER_PROFILE_ACTIONS: readonly BrowserProfileAction[] = ['web', 'clear', 'account'];

const SIGN_OUT_PAGES: Record<BrowserKind, string> = {
  chrome: 'https://accounts.google.com/Logout',
  // Covers personal, work and school accounts, and says when it is done. (login.live.com/logout.srf left an empty page.)
  edge: 'https://login.microsoftonline.com/common/oauth2/v2.0/logout',
};

export function isBrowserProfileAction(value: unknown): value is BrowserProfileAction {
  return typeof value === 'string' && (BROWSER_PROFILE_ACTIONS as readonly string[]).includes(value);
}

/** Only the profile folders the browsers create themselves: Default, Profile 1, Profile 2, ... */
export function isSafeProfileFolder(value: unknown): value is string {
  return typeof value === 'string' && /^(Default|Profile [1-9]\d{0,2})$/.test(value);
}

/** The page to open, or null to open a window of the profile. */
export function browserProfileTarget(browser: BrowserKind, action: BrowserProfileAction): string | null {
  return action === 'web' ? SIGN_OUT_PAGES[browser] : null;
}

/** Every page ZamuVault may open; the desktop process checks against the same list. */
export function allBrowserProfileTargets(): string[] {
  return Object.values(SIGN_OUT_PAGES);
}
