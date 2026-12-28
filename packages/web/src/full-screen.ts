import { fromHomeScreen } from "./home-screen.js";

/**
 * Asks the browser to show the whole page full screen, without its address bar.
 * Call it inside a tap. Where it is refused or missing, the page plays as before.
 * The Home Screen app has no address bar, so it never asks.
 *
 * Returns a check: does this tap take the page into full screen? It turns false
 * once the browser refuses, so read it as late as the answer is needed.
 */
export function goFullScreen(win: Window): () => boolean {
  if (fromHomeScreen(win)) return () => false;
  const page = win.document?.documentElement;
  let entering = !!page?.requestFullscreen && !win.document.fullscreenElement;
  const refused = () => {
    entering = false;
  };
  try {
    void page?.requestFullscreen?.({ navigationUI: "hide" })?.catch(refused);
  } catch {
    refused(); // Some browsers throw instead of rejecting.
  }
  return () => entering;
}
