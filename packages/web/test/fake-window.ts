/** A window of its own for each test, so listeners never leak between tests. */
export function fakeWindow(requestPermission?: () => Promise<string>) {
  const page = Object.assign(new EventTarget(), { hidden: false });
  // Empty, like a phone with no wake lock, until a test adds one.
  const navigator: { wakeLock?: unknown } = {};
  const win = Object.assign(new EventTarget(), {
    DeviceOrientationEvent: requestPermission ? { requestPermission } : {},
    setTimeout: (run: () => void, ms?: number) => setTimeout(run, ms),
    clearTimeout: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
    // A phone held upright, until a test resizes it.
    innerWidth: 390,
    innerHeight: 844,
    document: page,
    navigator,
  });
  const tilt = (beta: number | null, gamma: number | null) =>
    win.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta, gamma }));
  const resize = (innerWidth: number, innerHeight: number) => {
    Object.assign(win, { innerWidth, innerHeight });
    win.dispatchEvent(new Event("resize"));
  };
  const setHidden = (hidden: boolean) => {
    page.hidden = hidden;
    page.dispatchEvent(new Event("visibilitychange"));
  };
  return {
    win: win as unknown as Window & typeof globalThis,
    navigator,
    tilt,
    resize,
    hide: () => setHidden(true),
    show: () => setHidden(false),
  };
}
