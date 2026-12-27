/** Asks the phone to keep its screen on. A phone that can't or won't is left alone. */
export function createWakeLock(win: Window) {
  let wanted = false;
  let held: WakeLockSentinel | null = null;
  const ignore = () => undefined;
  const release = (lock: WakeLockSentinel | null) => void lock?.release().catch(ignore);
  return {
    /** Call from inside a tap, with nothing awaited first. */
    on(): void {
      wanted = true;
      try {
        // Throws on a phone with no wake lock.
        void win.navigator.wakeLock.request("screen").then((lock) => {
          if (!wanted) return release(lock);
          release(held);
          held = lock;
        }, ignore);
      } catch {
        // The round works without it.
      }
    },
    off(): void {
      wanted = false;
      release(held);
      held = null;
    },
  };
}
