// Analytic extrema of the affine gap model over the continuous perturbation box.
export function guaranteedBounds(p, span, delta) {
  // All slider values are multiples of 0.1 mm. Evaluate their corners in
  // integer tenths until the final division, so a true 2 mm gap passes.
  // Keep the original precision for callers outside the slider grid.
  const onGrid = v => Number.isSafeInteger(v * 10) && (v * 10) / 10 === v;
  const scale = [p.w, p.x, span, delta].every(onGrid) ? 10 : 1;
  const w = p.w * scale, x = p.x * scale, radius = 2 * delta * scale;
  const widths = [w - radius, w + radius];
  const offsets = [x - radius, x + radius];
  const side = (sign) => {
    const values = widths.flatMap(width =>
      offsets.map(offset => (width - span * scale + sign * 2 * offset) / (2 * scale)),
    );
    return { min: Math.min(...values), max: Math.max(...values) };
  };
  return {
    kind: "guaranteed",
    Left: side(1),
    Right: side(-1),
    model: "affine gap = (w − span)/2 ± x; extrema at perturbation-box corners",
    box: { w: widths.map(v => v / scale), x: offsets.map(v => v / scale) },
  };
}
