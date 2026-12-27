import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startTilt } from "../src/permission.js";
import { fakeWindow } from "./fake-window.js";

const BLOCKED = "Tilt blocked, use the buttons";
const NO_SENSOR = "No tilt sensor, use the buttons";
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

function start(requestPermission?: () => Promise<string>) {
  const fake = fakeWindow(requestPermission);
  const status = vi.fn<(text: string) => void>();
  const reading = vi.fn<(beta: number, gamma: number) => void>();
  void startTilt(fake.win, status, reading);
  return { ...fake, status, reading };
}

describe("tilt-test", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("AC-3: asks once, during the tap, and granted gives Tilt on", async () => {
    const request = vi.fn(() => Promise.resolve("granted"));
    const { tilt, status, reading } = start(request);
    expect(request).toHaveBeenCalledTimes(1); // before any await
    await wait(0);
    expect(status).toHaveBeenLastCalledWith("Tilt on");
    tilt(0, 0);
    await wait(1000);
    expect(reading).toHaveBeenCalledWith(0, 0);
    expect(status).toHaveBeenLastCalledWith("Tilt on");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["denied", () => Promise.resolve("denied")],
    ["a rejection", () => Promise.reject(new Error("no"))],
    [
      "a throw",
      (): Promise<string> => {
        throw new Error("no");
      },
    ],
  ])("AC-3: %s gives Tilt blocked", async (_name, answer) => {
    const request = vi.fn(answer);
    const { status } = start(request);
    expect(request).toHaveBeenCalledTimes(1);
    await wait(1000);
    expect(status).toHaveBeenLastCalledWith(BLOCKED);
  });

  it("AC-3: without requestPermission, listens at once", async () => {
    const { tilt, status, reading } = start();
    tilt(90, 0);
    expect(reading).toHaveBeenCalledWith(90, 0);
    await wait(1000);
    expect(status).toHaveBeenLastCalledWith("Tilt on");
  });

  it("AC-3: no reading within 1 second gives No tilt sensor, until one arrives", async () => {
    const { tilt, status, reading } = start();
    tilt(null, null);
    await wait(999);
    expect(status).toHaveBeenLastCalledWith("Tilt on");
    await wait(1);
    expect(status).toHaveBeenLastCalledWith(NO_SENSOR);
    expect(reading).not.toHaveBeenCalled();
    tilt(90, 0);
    expect(status).toHaveBeenLastCalledWith("Tilt on");
  });
});
