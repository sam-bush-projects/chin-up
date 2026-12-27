import { describe, expect, it, vi } from "vitest";
import { mountPage } from "../src/page.js";
import { fakeWindow } from "./fake-window.js";

/** The mounted page, on a window whose whole document may offer full screen. */
function mount(documentElement: { requestFullscreen?: (options?: unknown) => Promise<void> }) {
  const request = vi.fn(() => Promise.resolve("granted"));
  const { win, tilt } = fakeWindow(request);
  Object.assign(win, { document: { documentElement } });
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  mountPage(root, win);
  const el = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
  const start = () => el("start").click();
  return { tilt, request, el, start };
}

describe("tilt-test", () => {
  it("AC-8: Start asks for full screen once, on the whole document, after tilt permission", () => {
    const requestFullscreen = vi.fn<(options?: unknown) => Promise<void>>(() => Promise.resolve());
    const documentElement = { requestFullscreen };
    const { request, start } = mount(documentElement);
    expect(requestFullscreen).not.toHaveBeenCalled(); // not before the tap
    start();
    start();
    // No await since the tap, so both were asked for inside it.
    expect(requestFullscreen).toHaveBeenCalledExactlyOnceWith({ navigationUI: "hide" });
    expect(requestFullscreen.mock.contexts[0]).toBe(documentElement);
    expect(request).toHaveBeenCalledBefore(requestFullscreen);
  });

  it("AC-8: with full screen refused or missing, tilt still starts and nothing throws", async () => {
    const refused = vi.fn(() => Promise.reject(new TypeError("refused")));
    const thrown = vi.fn((): Promise<void> => {
      throw new TypeError("thrown");
    });
    // A click listener's error does not reach click(): the DOM reports it on the window.
    const errors = vi.fn();
    window.addEventListener("error", errors);
    for (const requestFullscreen of [refused, thrown, undefined]) {
      const { tilt, el, start } = mount(requestFullscreen ? { requestFullscreen } : {});
      start();
      if (requestFullscreen) expect(requestFullscreen).toHaveBeenCalledTimes(1);
      await vi.waitFor(() => expect(el("status").textContent).toBe("Tilt on"));
      tilt(90, 0); // upright
      tilt(140, 0); // 50 degrees down
      expect(el("correct-count").textContent).toBe("1");
      expect(el("status").textContent).toBe("Tilt on");
    }
    expect(errors).not.toHaveBeenCalled();
    window.removeEventListener("error", errors);
  });
});
