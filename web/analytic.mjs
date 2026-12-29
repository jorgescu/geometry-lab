import { moveOp, rotOp, planMatrix, apply, inverse, applyBounds, formatMatrix } from "./transform.mjs";
import { aabbGap } from "./clearance.mjs";
import { defaults, validate, design } from "./model.mjs";
import { guaranteedBounds } from "./sensitivity.mjs";

const initial = { w: 56, x: 0, delta: 0.5, angle: 0, dy: 0, dz: 0 };

export function inspect(options = {}) {
  const { w, x, delta, angle, dy, dz } = { ...initial, ...options };
  const p = validate({ ...defaults("mount"), w, x });
  if (!Number.isFinite(delta) || delta < 0 || delta > 5 ||
      !Number.isFinite(angle) || Math.abs(angle) > 180 ||
      ![dy, dz].every(v => Number.isFinite(v) && Math.abs(v) <= 12))
    throw Error("Input outside supported analytic range");

  const { span, minimum } = design(p);
  const matrix = planMatrix([rotOp(2, angle), moveOp(x, dy, dz)]);
  const { bounds, exact } = applyBounds(matrix, [[-span / 2, -8, -4], [span / 2, 8, 4]]);
  const walls = [
    [[-w / 2 - 4, -32, -32], [-w / 2, 32, 32]],
    [[w / 2, -32, -32], [w / 2 + 4, 32, 32]],
  ];
  const point = apply(matrix, [1, 2, 3]);
  return {
    span, minimum, matrix, bounds, walls, exact, point,
    roundtrip: apply(inverse(matrix), point),
    clearances: walls.map(wall => aabbGap(wall, bounds)),
    // The affine tolerance experiment deliberately ignores the rotation.
    nominal: [(w - span) / 2 + x, (w - span) / 2 - x],
    guarantee: guaranteedBounds(p, span, delta),
  };
}

function drawBox(svg, [[x0, y0], [x1, y1]], fill, stroke) {
  const box = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  const attrs = { x: x0, y: -y1, width: x1 - x0, height: y1 - y0, fill, stroke, "stroke-width": 0.4 };
  for (const [name, value] of Object.entries(attrs)) box.setAttribute(name, value);
  svg.append(box);
}

function mount() {
  const $ = id => document.getElementById(id);
  const f = v => v.toFixed(3);
  const keys = Object.keys(initial);
  function draw() {
    try {
      const inputs = Object.fromEntries(keys.map(k => [k, $(k).valueAsNumber]));
      const s = inspect(inputs);
      for (const k of keys) $(k + "-value").textContent = f(inputs[k]);
      $("matrix").textContent = formatMatrix(s.matrix);
      $("witness").textContent = JSON.stringify(s.clearances.map(c => ({
        distance_mm: c.distance, witness_mm: c.witness, bounds_overlap: c.overlapping,
      })), null, 2);
      $("tier").textContent = s.exact
        ? "Axis-aligned specimen. Exact box distance. Overlap includes contact."
        : "Rotated specimen. The enclosing boxes give a lower bound. Overlap does NOT prove interference.";
      $("nominal").textContent = s.nominal.map(f).join(" / ") + " mm";
      const intervals = [s.guarantee.Left, s.guarantee.Right];
      $("guarantee").textContent = intervals.map(v => "[" + f(v.min) + ", " + f(v.max) + "]").join(" / ") + " mm";
      $("verdict").textContent = intervals.every(v => v.min >= s.minimum)
        ? "Unrotated affine model meets 2 mm throughout the perturbation box."
        : "Unrotated affine model does not guarantee 2 mm.";
      $("point").textContent = s.point.map(f).join(", ") + " → " + s.roundtrip.map(f).join(", ");
      const svg = $("specimen");
      svg.replaceChildren();
      for (const wall of s.walls) drawBox(svg, wall, "#888", "#ccc");
      drawBox(svg, s.bounds, "#304f60", "#91c6d9");
      $("error").textContent = "";
    } catch (e) {
      $("error").textContent = e.message;
    }
  }
  for (const k of keys) $(k).addEventListener("input", draw);
  $("reset").addEventListener("click", () => {
    for (const k of keys) $(k).value = initial[k];
    draw();
  });
  draw();
}

if (typeof document !== "undefined") mount();
