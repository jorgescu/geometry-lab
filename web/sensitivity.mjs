// Analytic guaranteed extrema of the affine gap model over the continuous
// perturbation box. Valid because the model is affine in (w, x).
export function guaranteedBounds(p, span, delta) {
  const [wLo, wHi] = [p.w - 2 * delta, p.w + 2 * delta];
  const [xLo, xHi] = [p.x - 2 * delta, p.x + 2 * delta];
  const side = (sign) => {
    const values = [wLo, wHi].flatMap((w) =>
      [xLo, xHi].map((x) => (w - span) / 2 + sign * x),
    );
    return { min: Math.min(...values), max: Math.max(...values) };
  };
  return {
    kind: "guaranteed",
    Left: side(1),
    Right: side(-1),
    model: "affine gap = (w − span)/2 ± x; extrema at perturbation-box corners",
    box: { w: [wLo, wHi], x: [xLo, xHi] },
  };
}
