// Orthographic software depth buffer. Display-only offsets never touch OBJ data.
import { dot, minus, contours } from "./mesh.mjs";
import { routes } from "./model.mjs";
const colors = {
  metal: [174, 185, 191],
  slate: [95, 111, 133],
  berry: [204, 48, 102],
  gold: [219, 161, 91],
  blue: [72, 154, 166],
};
const berry = "#fe89ae",
  old = "#80ddd5",
  white = "#dddcda";
export const poses = {
  ISO: [0.69, 0.57],
  Front: [0, 0],
  Side: [Math.PI / 2, 0],
  Top: [0, Math.PI / 2],
};
const center = (p) =>
  p.stats.bounds[0].map((x, i) => x + p.stats.size[i] * 0.5);
function transform(p, a, { explode, frame }) {
  let [x, y, z] = p;
  if (a.id === "Door" && frame?.door === 0) {
    const hinge = center(a)[0] - 20;
    [x, y] = [hinge + y + 24, -24 - (x - hinge)];
  }
  if (explode) {
    const c = center(a);
    x += 0.52 * c[0];
    y += 0.55 * c[1];
    z += 0.6 * c[2];
  }
  return [x, y, z];
}
export function render(canvas, state, o) {
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  if (!width || !height) return () => null;
  const section = o.tab === "Section",
    compare = o.tab === "Compare";
  const { selected, ref, frame, hidden } = o;
  const plates = state.parts.filter(
    (p) => !hidden.has(p.id) && p.operation <= o.build,
  );
  const prior =
    compare && ref
      ? ref.parts.filter(
          (a) =>
            !state.parts.some((n) => n.id === a.id) ||
            plates.some((n) => n.id === a.id && a.hash !== n.hash),
        )
      : [];
  const d = Math.min(2, Math.max(1.5, devicePixelRatio)),
    W = (canvas.width = Math.round(width * d)),
    H = (canvas.height = Math.round(height * d));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const [a, b] = section ? poses.Top : o.pose;
  const right = [Math.cos(a), Math.sin(a), 0];
  const look = [
    Math.sin(a) * Math.cos(b),
    -Math.cos(a) * Math.cos(b),
    Math.sin(b),
  ];
  const down = [
    Math.sin(a) * Math.sin(b),
    -Math.cos(a) * Math.sin(b),
    -Math.cos(b),
  ];
  const xyz = (p) => [dot(right, p), dot(down, p), dot(look, p)];
  const shape = (p, m) => (section ? p : transform(p, m, o));
  const verts = [...state.parts, ...prior].flatMap((m) =>
    m.v.map((v) => shape(v, m)),
  );
  const points = verts.map(xyz);
  const [lo, hi] = [Math.min, Math.max].map((fn) =>
    [0, 1].map((i) => fn(...points.map((p) => p[i]))),
  );
  const scale = Math.min(
    (W * (width > 620 ? 0.72 : 0.84)) / Math.max(1, hi[0] - lo[0]),
    (H * 0.76) / Math.max(1, hi[1] - lo[1]),
  );
  const project = (p) => {
    const [x, y, z] = xyz(p);
    return [
      W / 2 + (x - (lo[0] + hi[0]) / 2) * scale,
      H / 2 + (y - (lo[1] + hi[1]) / 2) * scale,
      z,
    ];
  };
  function line(a, b, color, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight * d;
    ctx.stroke();
  }
  function text(label, x, y, color, size = 11, align = "left") {
    ctx.font = size * d + "px ui-monospace,monospace";
    ctx.textAlign = align;
    ctx.lineWidth = 4 * d;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#101216";
    ctx.strokeText(label, x, y);
    ctx.fillStyle = color;
    ctx.fillText(label, x, y);
  }
  const floor = Math.min(...verts.map((p) => p[2]));
  for (let n = -180; n <= 180; n += 10) {
    for (let i = 0; i < 2; i++) {
      const p = (x) => project(i ? [n, x, floor] : [x, n, floor]);
      line(p(-180), p(180), n ? "#20242c" : "#454353", 0.7);
    }
  }
  const routesNow = (frame?.event?.route ?? []).map((x) => routes[x]);
  const active = routesNow.flat();
  if (frame?.commands & 1) active.push("Inlet");
  if (frame?.commands & 2) active.push("Heater");
  if (frame?.commands & 8) active.push("Pump");
  if (frame?.commands & 20) active.push("Motor");
  if (frame?.state === "FAULT") active.push("Controller");
  const ptrs = new Uint8Array(W * H);
  const image = ctx.getImageData(0, 0, W, H);
  const zbuf = new Float32Array(W * H).fill(-Infinity);
  function triangle(a, b, c, rgb, index) {
    const [ax, ay, az] = a,
      [bx, by, bz] = b,
      [cx, cy, cz] = c;
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-6) return;
    const left = Math.max(0, Math.floor(Math.min(ax, bx, cx))),
      up = Math.max(0, Math.floor(Math.min(ay, by, cy)));
    const right = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))),
      bot = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = up; y <= bot; y++)
      for (let x = left; x <= right; x++) {
        const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det;
        const v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
        if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue;
        const z = u * az + v * bz + (1 - u - v) * cz,
          j = y * W + x;
        if (z < zbuf[j]) continue;
        zbuf[j] = z;
        ptrs[j] = index;
        image.data.set(rgb, j * 4);
      }
  }
  function wire(m, col) {
    const pp = m.v.map((p) => project(shape(p, m)));
    ctx.strokeStyle = col;
    ctx.lineWidth = d * 0.65;
    ctx.beginPath();
    for (const f of m.f) {
      ctx.moveTo(...pp[f[0]].slice(0, 2));
      for (const i of f.slice(1)) ctx.lineTo(...pp[i].slice(0, 2));
      ctx.closePath();
    }
    ctx.stroke();
  }
  if (section) {
    if (ref && ref.p.z !== state.p.z) {
      ctx.setLineDash([4 * d, 4 * d]);
      for (const m of ref.parts.filter((p) => p.id === selected))
        for (const [p, q] of contours(m, ref.p.z).lines)
          line(project(p), project(q), old, 3);
      ctx.setLineDash([]);
    }
    for (const m of plates)
      for (const [p, q] of contours(m, state.p.z).lines)
        line(project(p), project(q), m.id === selected ? berry : white, 2);
  } else {
    for (const [idx, m] of plates.entries()) {
      if (o.xray && m.id !== selected) continue;
      const pp = m.v.map((p) => project(shape(p, m)));
      const highlight = m.id === selected || active.includes(m.id);
      const col = active.includes(m.id)
        ? [243, 168, 90]
        : highlight
          ? [232, 68, 127]
          : colors[m.color];
      m.f.forEach((f, i) => {
        let n = m.normals[i];
        if (m.id === "Door" && frame?.door === 0) n = [n[1], -n[0], n[2]];
        const intensity =
          0.53 +
          0.52 * Math.max(0, dot(n, [-0.25, -0.6, 0.76])) +
          0.22 * Math.max(0, dot(n, [0.8, 0.57, 0.12]));
        const shine = 42 * Math.pow(Math.max(0, dot(n, look)), 12);
        const rgb = col.map((c) => c * intensity + shine).concat(255);
        for (let j = 2; j < f.length; j++)
          triangle(pp[f[0]], pp[f[j - 1]], pp[f[j]], rgb, idx + 1);
      });
    }
    // Screen-space contours at component boundaries and depth discontinuities.
    const rgba = image.data;
    for (let j = W + 1; j < ptrs.length - W; j++) {
      if (!ptrs[j]) continue;
      if (
        ptrs[j] !== ptrs[j - 1] ||
        ptrs[j] !== ptrs[j - W] ||
        Math.abs(zbuf[j] - zbuf[j - W]) * scale > 5
      ) {
        for (let i = 0; i < 3; i++) rgba[j * 4 + i] *= 0.44;
      }
    }
    ctx.putImageData(image, 0, 0);
    if (o.xray)
      for (const m of plates) if (m.id !== selected) wire(m, "#93b4cb35");
    for (const m of prior) wire(m, "#80ddd566");
    if (state.p.kind === "reed") {
      const node = (id) => plates.find((p) => p.id === id);
      const pos = (m) => project(shape(center(m), m));
      for (const [a, b] of routesNow)
        if (node(a) && node(b)) line(pos(node(a)), pos(node(b)), "#edc78f", 2);
      for (const m of plates) {
        const [x, y] = pos(m);
        text(m.id, x, y, white, width < 540 ? 9 : 12, "center");
      }
    } else if (width >= 590) {
      const rightmost = plates.find((m) => m.id === "Right");
      const primary = plates.find((m) => m.id === selected);
      for (const m of [
        primary,
        rightmost === primary ? null : rightmost,
      ].filter(Boolean)) {
        const side = m === primary ? -1 : 1,
          pt = project(shape(center(m), m));
        const labelY = H * (side === 1 ? 0.68 : 0.22);
        const tag = side === 1 ? W - 20 * d : 20 * d,
          elbow = tag - side * 92 * d;
        const color = m === primary ? berry : "#b2bfd2";
        line(pt, [elbow, labelY], color, 0.8);
        line([elbow, labelY], [tag, labelY], color, 0.8);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 3 * d, 0, 7);
        ctx.fill();
        text(
          String(m.operation + 1).padStart(2, "0") + "  " + m.id.toUpperCase(),
          tag,
          labelY - 7 * d,
          color,
          11,
          side === 1 ? "right" : "left",
        );
      }
    }
  }
  // Fixed triad and physical scale, independent of view rotation.
  const x = 48 * d,
    y = H - 41 * d;
  for (let i = 0; i < 3; i++) {
    const X = right[i],
      Y = down[i];
    if (Math.hypot(X, Y) < 0.1) continue;
    const c = [berry, old, white][i];
    line([x, y], [x + 24 * d * X, y + 24 * d * Y], c, 1.3);
    text("XYZ"[i], x + 34 * d * X, y + 34 * d * Y + 4 * d, c, 10, "center");
  }
  const len = scale * 10;
  const ex = W - 18 * d,
    ey = H - 28 * d;
  line([ex - len, ey], [ex, ey], white);
  for (const off of [0, len])
    line([ex - off, ey - 3 * d], [ex - off, ey + 3 * d], white);
  text("10 mm", ex, ey - 8 * d, white, 11, "right");
  return (x, y) =>
    plates[ptrs[Math.floor(y * d) * W + Math.floor(x * d)] - 1]?.id;
}
