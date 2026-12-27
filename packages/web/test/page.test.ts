import { describe, expect, it, vi } from "vitest";
import { mountPage } from "../src/page.js";
import { fakeWindow } from "./fake-window.js";

function mount(requestPermission?: () => Promise<string>) {
  const fake = fakeWindow(requestPermission);
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  mountPage(root, fake.win);
  const el = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
  const click = (id: string) => (el(id).click(), root.dataset.flash);
  const counts = () => ["correct-count", "pass-count"].map((id) => el(id).textContent?.trim());
  return { ...fake, root, el, click, counts };
}

describe("tilt-test", () => {
  it("AC-4: with tilt blocked, the buttons count and flash", async () => {
    const { root, el, click, counts } = mount(() => Promise.resolve("denied"));
    click("start");
    await vi.waitFor(() => expect(el("status").textContent).toBe("Tilt blocked, use the buttons"));
    const flashes = new MutationObserver(() => {});
    flashes.observe(root, { attributeFilter: ["data-flash"], attributeOldValue: true });
    for (const [id, colour] of [
      ["correct", "green"],
      ["correct", "green"],
      ["pass", "red"],
    ] as const) {
      expect(click(id)).toBe(colour);
      // Set from nothing each time, or the same colour twice would not flash again.
      expect(flashes.takeRecords().at(-1)?.oldValue).toBeNull();
    }
    expect(counts()).toEqual(["2", "1"]);
  });

  it("AC-4: a tilt counts through the page's own listener", () => {
    const { tilt, click, counts } = mount();
    click("start");
    tilt(90, 0); // upright
    tilt(140, 0); // 50 degrees down
    expect(counts()).toEqual(["1", "0"]);
  });
});
