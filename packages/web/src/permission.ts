const ON = "Tilt on";
const BLOCKED = "Tilt blocked, use the buttons";
const NO_SENSOR = "No tilt sensor, use the buttons";

type Permission = { requestPermission?: () => Promise<string> };

/** Call from inside a tap: iPhones only ask for tilt permission there. */
export async function startTilt(
  win: Window & typeof globalThis,
  status: (text: string) => void,
  reading: (beta: number, gamma: number) => void,
): Promise<void> {
  const api = win.DeviceOrientationEvent as unknown as Permission | undefined;
  try {
    // No await before this call, or the tap no longer counts.
    if (api?.requestPermission && (await api.requestPermission()) !== "granted") {
      return status(BLOCKED);
    }
  } catch {
    return status(BLOCKED);
  }
  status(ON);
  let seen = false;
  const timer = win.setTimeout(() => status(NO_SENSOR), 1000);
  win.addEventListener("deviceorientation", ({ beta, gamma }) => {
    if (beta === null || gamma === null) return;
    if (!seen) {
      seen = true;
      win.clearTimeout(timer);
      status(ON);
    }
    reading(beta, gamma);
  });
}
