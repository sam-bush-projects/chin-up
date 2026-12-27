/** Which way to turn the page so it reads sideways and the right way up. No DOM. */
import { facingAngle } from "./tilt.js";

export type Turn = "none" | "cw" | "ccw";

const RAD = Math.PI / 180;
const CLEARLY_UP = 0.5;
const MAX_FACING = 45;

/** Remembers the last direction for when the phone cannot tell. */
export function createDirection(): (
  upright: boolean,
  beta?: number | null,
  gamma?: number | null,
) => Turn {
  let last: Exclude<Turn, "none"> = "cw";
  return (upright, beta, gamma) => {
    const facing = facingAngle(beta ?? null, gamma ?? null);
    if (facing !== null && Math.abs(facing) <= MAX_FACING) {
      // How far the right edge points up: 1 is straight up, -1 straight down.
      // Gamma's sign alone is wrong once beta passes 90.
      const rightUp = -Math.cos(beta! * RAD) * Math.sin(gamma! * RAD);
      if (rightUp > CLEARLY_UP) last = "cw";
      else if (rightUp < -CLEARLY_UP) last = "ccw";
    }
    return upright ? last : "none";
  };
}
