import { describe, expect, it } from "vitest";
import { mountPage } from "../src/page.js";
import { createDirection } from "../src/word-direction.js";
import { fakeWindow } from "./fake-window.js";

const UPRIGHT = [390, 844] as const;
const SIDEWAYS = [844, 390] as const;

// (beta, gamma) readings.
const RIGHT_EDGE_UP = [0, -90] as const;
const LEFT_EDGE_UP = [0, 90] as const;
// Past 45 degrees up or down, each with one long edge clearly up.
const FAR_UP_RIGHT = [0, -40] as const;
const FAR_UP_LEFT = [0, 40] as const;
const FAR_DOWN_RIGHT = [180, 40] as const;
const FAR_DOWN_LEFT = [180, -40] as const;

function mount([width, height]: readonly [number, number]) {
  const fake = fakeWindow();
  fake.resize(width, height);
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  mountPage(root, fake.win);
  const start = () => root.querySelector<HTMLElement>("#start")!.click();
  const turn = () => root.dataset.turn;
  const tiltTo = (reading: readonly [number, number]) => (fake.tilt(...reading), turn());
  const resizeTo = (size: readonly [number, number]) => (fake.resize(...size), turn());
  return { ...fake, root, start, turn, tiltTo, resizeTo };
}

describe("tilt-test", () => {
  it("AC-6: an upright window turns clockwise before any reading", () => {
    const direction = createDirection();
    expect(direction(true)).toBe("cw");
    expect(direction(true, null, null)).toBe("cw");
  });

  it("AC-6: the right edge up turns clockwise, the left edge up anticlockwise", () => {
    const direction = createDirection();
    expect(direction(true, ...LEFT_EDGE_UP)).toBe("ccw");
    expect(direction(true, ...RIGHT_EDGE_UP)).toBe("cw");
    expect(direction(true, 0, 60)).toBe("ccw");
    expect(direction(true, 0, -60)).toBe("cw");
  });

  it("AC-6: past upside down in beta, the sign of gamma does not decide the edge", () => {
    const direction = createDirection();
    expect(direction(true, 180, -60)).toBe("ccw");
    expect(direction(true, 180, 60)).toBe("cw");
  });

  it("AC-6: with neither long edge clearly up, the last direction is kept", () => {
    const direction = createDirection();
    expect(direction(true, 90, 0)).toBe("cw");
    expect(direction(true, 70, 90)).toBe("cw"); // left edge only a little up
    expect(direction(true, 50, 90)).toBe("ccw");
    expect(direction(true, 90, 0)).toBe("ccw");
    expect(direction(true, 70, -90)).toBe("ccw"); // right edge only a little up
    expect(direction(true, 50, -90)).toBe("cw");
  });

  it.each([
    ["up", FAR_UP_RIGHT, FAR_UP_LEFT],
    ["down", FAR_DOWN_RIGHT, FAR_DOWN_LEFT],
  ])("AC-6: past 45 degrees %s, the last direction is kept", (_way, right, left) => {
    const direction = createDirection();
    expect(direction(true, ...left)).toBe("cw");
    direction(true, ...LEFT_EDGE_UP);
    expect(direction(true, ...right)).toBe("ccw");
  });

  it("AC-6: a missing or half reading keeps the last direction", () => {
    const direction = createDirection();
    direction(true, ...LEFT_EDGE_UP);
    expect(direction(true)).toBe("ccw");
    expect(direction(true, null, null)).toBe("ccw");
    expect(direction(true, null, -90)).toBe("ccw");
    expect(direction(true, 0, null)).toBe("ccw");
  });

  it("AC-6: a sideways window is not turned, and the direction is not forgotten", () => {
    const direction = createDirection();
    expect(direction(false)).toBe("none");
    direction(true, ...LEFT_EDGE_UP);
    expect(direction(false)).toBe("none");
    expect(direction(false, 90, 0)).toBe("none");
    expect(direction(true)).toBe("ccw");
  });

  it("AC-6: the page opens in an upright window turned clockwise, as a whole", () => {
    const { root, turn } = mount(UPRIGHT);
    expect(turn()).toBe("cw");
    // The turn is on the root, so everything inside it turns.
    for (const id of ["word", "correct", "pass", "status"]) {
      expect(root.querySelector(`#${id}`), id).not.toBeNull();
    }
  });

  it("AC-6: the page opens in a sideways window not turned, whatever the tilt", () => {
    const { start, turn, tiltTo } = mount(SIDEWAYS);
    expect(turn()).toBe("none");
    start();
    expect(tiltTo(LEFT_EDGE_UP)).toBe("none");
    expect(tiltTo(RIGHT_EDGE_UP)).toBe("none");
  });

  it("AC-6: the page follows the edge that is up, and keeps it past 45 degrees", () => {
    const { start, tiltTo } = mount(UPRIGHT);
    start();
    expect(tiltTo(LEFT_EDGE_UP)).toBe("ccw");
    expect(tiltTo(FAR_UP_RIGHT)).toBe("ccw");
    expect(tiltTo(FAR_DOWN_RIGHT)).toBe("ccw");
    expect(tiltTo(RIGHT_EDGE_UP)).toBe("cw");
    expect(tiltTo(FAR_UP_LEFT)).toBe("cw");
    expect(tiltTo(FAR_DOWN_LEFT)).toBe("cw");
  });

  it("AC-6: the page follows the window when it changes while open", () => {
    const { start, turn, tiltTo, resizeTo } = mount(UPRIGHT);
    expect(resizeTo(SIDEWAYS)).toBe("none"); // no Start and no reading needed
    expect(resizeTo(UPRIGHT)).toBe("cw");
    start();
    tiltTo(LEFT_EDGE_UP);
    expect(resizeTo(SIDEWAYS)).toBe("none");
    expect(resizeTo(UPRIGHT)).toBe("ccw");
    expect(turn()).toBe("ccw");
  });
});
