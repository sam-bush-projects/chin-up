/** Opened from the Home Screen icon, so there is no address bar to hide. */
export function fromHomeScreen(win: Window): boolean {
  // An iPhone says it this way, and others by display mode. Not `fullscreen`: a
  // browser page in full screen matches that too.
  const { standalone } = (win.navigator ?? {}) as Navigator & { standalone?: boolean };
  return standalone === true || !!win.matchMedia?.("(display-mode: standalone)").matches;
}
