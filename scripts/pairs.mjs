import { compute } from "../web/compute.mjs";
import { defaults } from "../web/model.mjs";
import { k } from "./local.mjs";
let pairs = [];
for (const [kind, w] of [
  ...[56, 51, 46, 48, 48.00002].map((w) => ["boundary", w]),
  ["mount", 51],
  ["mount", 56],
  ["drum", 56],
  ["drum", 40],
]) {
  const a = await compute(k, { ...defaults(kind), w });
  const parts = [a.checks[1].subject, "Right"].map((name) => {
    const { obj, hash, stats } = a.parts.find((p) => p.id === name);
    return { name, obj, hash, bounds: stats.bounds };
  });
  pairs.push({
    kind,
    w,
    hash: a.hash,
    engine: a.engine,
    check: a.checks[1],
    parts,
  });
}
console.log(JSON.stringify(pairs, null, 2));
