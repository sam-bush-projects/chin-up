import { describe, expect, it } from "vitest";
import { createDetector, facingAngle } from "../src/tilt.js";

const results = (angles: (number | null)[]) => angles.map(createDetector()).filter(Boolean);

describe("tilt-test", () => {
  it.each([
    [90, 0, 0],
    [0, 90, 0],
    [0, -90, 0],
    [0, 0, 90],
    [180, 0, -90],
  ])("AC-1: facing angle of beta %d, gamma %d is %d", (beta, gamma, angle) => {
    expect(facingAngle(beta, gamma)).toBeCloseTo(angle, 3);
  });

  it("AC-1: a reading with no beta or gamma has no angle", () => {
    expect([facingAngle(null, 0), facingAngle(0, null)]).toEqual([null, null]);
  });

  it.each([
    ["one result per tilt", [0, -50, -60, -30, -50, 0, 50], ["correct", "pass"]],
    ["fires at -45 and +45", [0, -45, 0, 45], ["correct", "pass"]],
    ["not short of 45", [0, -44.9, 44.9], []],
    ["25 re-arms", [0, -50, 25, 50, -25, -50], ["correct", "pass", "correct"]],
    ["past 25 does not re-arm", [0, -50, 25.1, 50, -25.1, -50], ["correct"]],
    ["nothing when it starts at +90", [90, 50, -50], []],
    ["armed once upright after +90", [90, 0, 50], ["pass"]],
    ["null angles never arm it", [null, 50, null, -50], []],
    ["null after a result does not re-arm", [0, -50, null, -50], ["correct"]],
  ])("AC-2: %s", (_name, angles, expected) => {
    expect(results(angles)).toEqual(expected);
  });
});
