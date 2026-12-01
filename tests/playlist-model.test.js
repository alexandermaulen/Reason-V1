import test from "node:test";
import assert from "node:assert/strict";
import { snapBarsFor, snapBarFor, laneBarFromPointer } from "../src/core/playlist-model.js";

test("Reason snap values map musical divisions to bar fractions", () => {
  assert.equal(snapBarsFor("1/4"), 0.25);
  assert.equal(snapBarsFor("1/8"), 0.125);
  assert.equal(snapBarsFor("1/16"), 0.0625);
  assert.equal(snapBarsFor("1/32"), 0.03125);
  assert.equal(snapBarsFor("OFF"), 0);
});

test("snap rounds to the selected grid and OFF preserves free placement", () => {
  assert.equal(snapBarFor(0.13, "1/8"), 0.125);
  assert.equal(snapBarFor(0.14, "1/8"), 0.125);
  assert.equal(snapBarFor(0.14, "OFF"), 0.14);
  assert.equal(snapBarFor(-1, "1/16"), 0);
});

test("Pencil pointer position uses the scrolled lane rectangle exactly once", () => {
  // A lane at -400px after scrolling: pointer at -176px is bar 2 at 112px/bar.
  assert.equal(laneBarFromPointer(-176, -400, 112, 1), 2);
  // Zoom is included in the conversion.
  assert.equal(laneBarFromPointer(48, -400, 112, 2), 2);
});

test("Pencil pointer geometry rejects invalid dimensions", () => {
  assert.throws(() => laneBarFromPointer(10, 0, 0, 1), RangeError);
  assert.throws(() => laneBarFromPointer(10, 0, 112, 0), RangeError);
});
