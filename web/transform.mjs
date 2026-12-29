// Rigid transforms for the analytic workbench.
// Matrices are 3x4 row-major [R | t] applied as apply(m, p) = R·p + t.
// compose(a, b) applies b first, then a. Quarter turns are exact (snapped to
// integer tables); other angles carry ordinary floating-point error (~1e-16).

export const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

const finite = (name, ...values) => {
  for (const v of values)
    if (!Number.isFinite(v)) throw Error("Invalid " + name);
};

// Exact quarter-turn tables, right-handed, rows of R.
const QUARTERS = {
  0: [
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, -1, 0, 1, 0],
    [1, 0, 0, 0, -1, 0, 0, 0, -1],
    [1, 0, 0, 0, 0, 1, 0, -1, 0],
  ],
  1: [
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
    [0, 0, 1, 0, 1, 0, -1, 0, 0],
    [-1, 0, 0, 0, 1, 0, 0, 0, -1],
    [0, 0, -1, 0, 1, 0, 1, 0, 0],
  ],
  2: [
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
    [0, -1, 0, 1, 0, 0, 0, 0, 1],
    [-1, 0, 0, 0, -1, 0, 0, 0, 1],
    [0, 1, 0, -1, 0, 0, 0, 0, 1],
  ],
};

export function translation(x, y, z) {
  finite("translation", x, y, z);
  return [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
}

export function rotation(axis, degrees) {
  if (![0, 1, 2].includes(axis)) throw Error("Invalid rotation axis");
  finite("rotation angle", degrees);
  const quarter = ((degrees % 360) + 360) % 360;
  if (quarter % 90 === 0) {
    const q = QUARTERS[axis][quarter / 90];
    return [q[0], q[1], q[2], 0, q[3], q[4], q[5], 0, q[6], q[7], q[8], 0];
  }
  const c = Math.cos((degrees * Math.PI) / 180),
    s = Math.sin((degrees * Math.PI) / 180);
  const r =
    axis === 0
      ? [1, 0, 0, 0, c, -s, 0, s, c]
      : axis === 1
        ? [c, 0, s, 0, 1, 0, -s, 0, c]
        : [c, -s, 0, s, c, 0, 0, 0, 1];
  return [r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0];
}

// True when R maps axes to signed axes, so bounding boxes transform exactly.
export function isAxisAligned(m) {
  for (let row = 0; row < 3; row++) {
    let ones = 0;
    for (let col = 0; col < 3; col++) {
      const v = m[row * 4 + col];
      if (v === 0) continue;
      if (Math.abs(v) !== 1) return false;
      ones++;
    }
    if (ones !== 1) return false;
  }
  return true;
}

export function compose(a, b) {
  const out = new Array(12);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++)
      out[row * 4 + col] =
        a[row * 4] * b[col] +
        a[row * 4 + 1] * b[4 + col] +
        a[row * 4 + 2] * b[8 + col];
    out[row * 4 + 3] =
      a[row * 4] * b[3] +
      a[row * 4 + 1] * b[7] +
      a[row * 4 + 2] * b[11] +
      a[row * 4 + 3];
  }
  return out;
}

// Rigid inverse: R⁻¹ = Rᵀ, t⁻¹ = -Rᵀ·t. Exact for axis-aligned matrices.
export function inverse(m) {
  const out = new Array(12);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) out[row * 4 + col] = m[col * 4 + row];
    out[row * 4 + 3] = -(
      m[row] * m[3] +
      m[4 + row] * m[7] +
      m[8 + row] * m[11]
    );
  }
  return out;
}

export function apply(m, p) {
  return [
    m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3],
    m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7],
    m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11],
  ];
}

// Bounds are [[minX,minY,minZ],[maxX,maxY,maxZ]] as produced by mesh.mjs.
// Exact when the matrix is axis-aligned; otherwise a conservative enclosure.
export function applyBounds(m, bounds) {
  const corners = [];
  for (let mask = 0; mask < 8; mask++)
    corners.push(
      apply(m, [
        mask & 1 ? bounds[1][0] : bounds[0][0],
        mask & 2 ? bounds[1][1] : bounds[0][1],
        mask & 4 ? bounds[1][2] : bounds[0][2],
      ]),
    );
  const reduce = [Math.min, Math.max].map((fn) =>
    [0, 1, 2].map((i) => fn(...corners.map((c) => c[i]))),
  );
  return { bounds: reduce, exact: isAxisAligned(m) };
}

// The specimen uses micrometre fractions (six decimal places in mm and degrees).
const quantize = (n) => {
  const q = Number(Number(n).toFixed(6));
  return q === 0 ? 0 : q; // normalize -0 so code and matrix agree exactly
};

export const moveOp = (x, y, z) => {
  finite("move", x, y, z);
  return { op: "move", v: [quantize(x), quantize(y), quantize(z)] };
};
export const rotOp = (axis, degrees) => {
  finite("rotation angle", degrees);
  const d = quantize(degrees);
  return { op: "rot", axis, degrees: d, matrix: rotation(axis, d) };
};
const opMatrix = (o) => (o.op === "move" ? translation(...o.v) : o.matrix);

export function planMatrix(plan) {
  let m = identity();
  for (const o of plan) m = compose(opMatrix(o), m);
  return m;
}

export function formatMatrix(m) {
  return (
    [0, 1, 2]
      .map(
        (row) =>
          m
            .slice(row * 4, row * 4 + 4)
            .map((v) => Number(v.toFixed(6)))
            .join("\t"),
      )
      .join("\n") + "\n0\t0\t0\t1"
  );
}
