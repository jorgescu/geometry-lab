// Unsigned Euclidean gap between two closed axis-aligned boxes.
// A zero gap covers both contact and overlap.
export function aabbGap(a, b) {
  const sep = [0, 1, 2].map((i) =>
    Math.max(b[0][i] - a[1][i], a[0][i] - b[1][i]),
  );
  const positive = sep.filter((s) => s > 0);
  if (positive.length) {
    const distance = Math.hypot(...positive);
    const qa = [],
      qb = [];
    [0, 1, 2].forEach((i) => {
      if (sep[i] > 0) {
        if (b[0][i] > a[1][i]) {
          qa[i] = a[1][i];
          qb[i] = b[0][i];
        } else {
          qa[i] = a[0][i];
          qb[i] = b[1][i];
        }
      } else {
        // Non-separating axes: share the midpoint of the overlap interval so
        // both witness points lie on their respective boxes.
        const lo = Math.max(a[0][i], b[0][i]),
          hi = Math.min(a[1][i], b[1][i]);
        qa[i] = (lo + hi) / 2;
        qb[i] = qa[i];
      }
    });
    return { distance, witness: [qa, qb], overlapping: false };
  }
  return { distance: 0, witness: null, overlapping: true };
}
