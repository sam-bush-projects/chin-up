import { fromHomeScreen } from "./home-screen.js";

/**
 * Asks the browser to show the whole page full screen, without its address bar.
 * Call it inside a tap. Where it is refused or missing, the page plays as before.
 * The Home Screen app has no address bar, so it never asks: Chrome covers the
 * page with a notice for a few seconds each time it enters full screen.
 */
export function goFullScreen(win: Window): void {
  if (fromHomeScreen(win)) return;
  try {
    void win.document?.documentElement
      ?.requestFullscreen?.({ navigationUI: "hide" })
      ?.catch(() => {});
  } catch {
    // Some browsers throw instead of rejecting.
  }
}
