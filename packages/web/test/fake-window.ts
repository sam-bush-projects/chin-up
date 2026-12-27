/** A window of its own for each test, so listeners never leak between tests. */
export function fakeWindow(requestPermission?: () => Promise<string>) {
  const win = Object.assign(new EventTarget(), {
    DeviceOrientationEvent: requestPermission ? { requestPermission } : {},
    setTimeout: (run: () => void, ms?: number) => setTimeout(run, ms),
    clearTimeout: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
  });
  const tilt = (beta: number | null, gamma: number | null) =>
    win.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta, gamma }));
  return { win: win as unknown as Window & typeof globalThis, tilt };
}
