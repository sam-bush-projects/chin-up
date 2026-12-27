/**
 * Asks the browser to show the whole page full screen, without its address bar.
 * Call it inside a tap. Where it is refused or missing, the page plays as before.
 */
export function goFullScreen(win: Window): void {
  try {
    void win.document?.documentElement
      ?.requestFullscreen?.({ navigationUI: "hide" })
      ?.catch(() => {});
  } catch {
    // Some browsers throw instead of rejecting.
  }
}
