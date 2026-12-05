import os from "node:os";
import { k, bytes } from "./local.mjs";
import { compute, engine, query } from "../web/compute.mjs";
import { defaults } from "../web/model.mjs";
import { kernel } from "../web/forma.mjs";
const cases = {};
async function measure(name, fn, info = {}) {
  const ms = [];
  for (let i = -5; i < 40; i++) {
    const t = performance.now();
    await fn();
    if (i >= 0) ms.push(performance.now() - t);
  }
  const a = [...ms].sort((a, b) => a - b);
  cases[name] = {
    ...info,
    ms,
    median: (a[19] + a[20]) / 2,
    p95: a[37],
    wasmBytes: k.memory(),
    rssBytes: process.memoryUsage().rss,
  };
}
await measure("verify and instantiate", () => kernel(bytes));
for (const kind of ["boundary", "mount", "vent"]) {
  const p = defaults(kind),
    a = await compute(k, p);
  const parts = a.parts.length,
    faces = a.parts.reduce((a, m) => a + m.f.length, 0);
  await measure(
    kind + " generation",
    () => k.session((s) => s.eval(a.parts.map((m) => m.code).join("\n"))),
    { parts, faces },
  );
  await measure(
    kind + " replay",
    async () => {
      if ((await compute(k, p)).hash !== a.hash) throw Error("Replay drift");
    },
    { parts, faces },
  );
  await measure(kind + " serialization", () => JSON.stringify(a), {
    parts,
    faces,
  });
}
// Time just the target call in a fresh scene. Exclude setup; include ABI copies.
for (const [name, fn] of Object.entries({
  difference: (s) => s.eval("cutbase=a | cut(cyl(2,10))"),
  clearance: (s) => query(s, "clearance(a,b)"),
  checkpoint: (s) => s.tx("checkpoint", "here"),
})) {
  const ms = [];
  for (let i = -5; i < 40; i++)
    k.session((s) => {
      s.eval("a=box(8,8,6)\nb=box(8,8,6) | move(12,0,0)");
      const t = performance.now();
      fn(s);
      if (i >= 0) ms.push(performance.now() - t);
    });
  const a = [...ms].sort((a, b) => a - b);
  cases[name] = {
    initialBoxes: 2,
    ms,
    median: (a[19] + a[20]) / 2,
    p95: a[37],
  };
}
console.log(
  JSON.stringify(
    {
      engine,
      os: os.platform() + " " + os.release(),
      arch: os.arch(),
      cpu: os.cpus()[0].model,
      node: process.version,
      warmup: 5,
      samples: 40,
      cases,
    },
    null,
    2,
  ),
);
