import test from "node:test";
import assert from "node:assert/strict";
import { inspect } from "../web/analytic.mjs";
import { guaranteedBounds } from "../web/sensitivity.mjs";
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
  for (const args of [{ delta: Infinity }, { w: 0 }, { x: 13 }, { dy: NaN }, { angle: 181 }, { delta: -0.1 }, { x: -13 }, { w: 77 }])
    assert.throws(() => inspect(args));
});

test("the 2 mm threshold includes exact decimal limits on either side", () => {
  for (const sign of [-1, 1]) {
    const side = sign === 1 ? "Right" : "Left";
    const view = x => inspect({ w: 53, x: sign * x, delta: 0.1 });
    const s = view(0.2);
    assert.deepEqual(s.guarantee[side], { min: 2, max: 2.6 });
    assert.equal(s.guarantee[side].min, s.minimum);
    assert.ok(view(0.3).guarantee[side].min < s.minimum);
    assert.ok(view(0.1).guarantee[side].min > s.minimum);
    assert.ok(view(0.20001).guarantee[side].min < s.minimum);
  }
});

test("every slider combination agrees with the unrotated worst-case gap", () => {
  let boundaryCases = 0;
  // Independent closed form in 0.05 mm units. Each side can lose
  // delta from the frame and another 2 * delta from displacement.
  for (let w2 = 80; w2 <= 152; w2++) {
    for (let x10 = -120; x10 <= 120; x10++) {
      for (let d10 = 0; d10 <= 20; d10++) {
        const worst = 5 * (w2 - 96) - 2 * Math.abs(x10) - 6 * d10;
        const s = guaranteedBounds({ w: w2 / 2, x: x10 / 10 }, 48, d10 / 10);
        assert.equal(Math.min(s.Left.min, s.Right.min), worst / 20);
        if (worst === 40) boundaryCases++;
      }
    }
  }
  assert.equal(boundaryCases, 777);
});
