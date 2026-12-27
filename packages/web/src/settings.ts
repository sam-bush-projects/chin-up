/** Timer and pass settings, remembered on the phone. */
export type Settings = { seconds: number; passes: number };

export const TIMERS: readonly number[] = [30, 60, 90, 120];
/** `Infinity` is unlimited. */
export const PASSES: readonly number[] = [Infinity, 3, 0];
export const DEFAULTS: Readonly<Settings> = { seconds: 60, passes: Infinity };

const KEY = "chin-up-settings";
// JSON would turn Infinity into null.
const UNLIMITED = "unlimited";

/** The defaults when nothing good is saved, or storage is blocked. */
export function loadSettings(win: Window): Settings {
  try {
    const saved = JSON.parse(win.localStorage.getItem(KEY)!) as Record<string, unknown>;
    const seconds = saved.seconds as number;
    const passes = saved.passes === UNLIMITED ? Infinity : (saved.passes as number);
    if (TIMERS.includes(seconds) && PASSES.includes(passes)) return { seconds, passes };
  } catch {
    // Blocked storage, or text that is not an object.
  }
  return { ...DEFAULTS };
}

export function saveSettings(win: Window, { seconds, passes }: Settings): void {
  try {
    const saved = { seconds, passes: passes === Infinity ? UNLIMITED : passes };
    win.localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Not remembered; the round still uses them.
  }
}
