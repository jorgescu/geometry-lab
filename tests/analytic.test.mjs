import test from "node:test";
import assert from "node:assert/strict";
import { inspect } from "../web/analytic.mjs";
import { aabbGap } from "../web/clearance.mjs";

test("the 56 mm frame leaves two 4 mm gaps, bounded over the entire box", () => {
  const s = inspect();
  assert.deepEqual(s.nominal, [4, 4]);
  assert.deepEqual(s.clearances.map(c => c.distance), [4, 4]);
  for (const side of ["Left", "Right"])
    assert.deepEqual(s.guarantee[side], { min: 2.5, max: 5.5 });
  assert.deepEqual(inspect({ x: 4 }).clearances.map(c => c.distance), [8, 0]);
  assert.deepEqual(inspect({ x: 5 }).nominal, [9, -1]);
});

test("rotation affects box witnesses independently of the unrotated affine model", () => {
  const s = inspect({ x: 2, angle: 90 });
  assert.equal(s.exact, true);
  assert.deepEqual(s.point, [0, 1, 3]);
  assert.deepEqual(s.roundtrip, [1, 2, 3]);
  assert.deepEqual(s.nominal, [6, 2]);
  assert.deepEqual(s.clearances.map(c => c.distance), [22, 18]);
});

test("conservative rotated bounds stay inside the drawing at all control extremes", () => {
  for (const x of [-12, 12]) for (const dy of [-12, 12]) {
    for (let angle = -180; angle <= 180; angle++) {
      const s = inspect({ w: 76, angle, x, dy });
      assert.equal(s.exact, angle % 90 === 0);
      for (const [u, v] of s.bounds) assert.ok(Math.abs(u) < 46 && Math.abs(v) < 41);
      s.roundtrip.forEach((v, i) => assert.ok(Math.abs(v - i - 1) < 1e-10));
    }
  }
});

test("the Euclidean gap returns witness points on both boxes", () => {
  const result = aabbGap([[0, 0, 0], [1, 1, 2]], [[4, 5, 0], [6, 7, 2]]);
  assert.equal(result.distance, 5);
  assert.deepEqual(result.witness, [[1, 1, 1], [4, 5, 1]]);
});

test("invalid inputs cannot enter the workbench", () => {
  for (const args of [{ delta: Infinity }, { w: 0 }, { x: 13 }, { dy: NaN }, { angle: 181 }])
    assert.throws(() => inspect(args));
});
