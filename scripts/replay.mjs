import { readFileSync, statSync } from "node:fs";
import assert from "node:assert/strict";
import { k } from "./local.mjs";
import { compute, diff, engine } from "../web/compute.mjs";
import { agent } from "../web/agent.mjs";
import { sample } from "../web/runtime.mjs";
import { simulate } from "../web/scenarios.mjs";
const path = process.argv[2];
assert.ok(statSync(path).size <= 16 * 1024 * 1024);
const doc = JSON.parse(readFileSync(path));
assert.equal(doc.schema, "spatial-report/1");
assert.deepEqual(doc.engine, engine);
assert.ok(
  Array.isArray(doc.states) && doc.states.length > 0 && doc.states.length <= 32,
);
const clean = (events) => events.map(({ ms, ...e }) => e);
const states = [];
for (const [i, node] of doc.states.entries()) {
  assert.ok(
    i === 0
      ? node.parent === null
      : Number.isInteger(node.parent) && node.parent >= 0 && node.parent < i,
  );
  assert.equal(node.p.kind, doc.states[0].p.kind);
  const s = await compute(k, node.p);
  assert.equal(node.hash, s.hash);
  assert.deepEqual(clean(node.events), clean(s.events));
  assert.equal(node.status, s.status);
  states.push(s);
}
const current = states[doc.display.snapshot];
assert.deepEqual(
  current.parts.map(({ id, obj, hash }) => ({ id, obj, hash })),
  doc.calculated,
);
assert.deepEqual(diff(states[doc.display.compare], current), doc.comparison);
if (current.p.kind === "agent")
  assert.deepEqual((await agent(k)).ledger, doc.agent);
if (current.p.kind === "drum") {
  const run = await simulate(
    readFileSync("web/local/model.wasm"),
    readFileSync("web/local/catalog.json"),
  );
  assert.deepEqual(doc.runtime, run(doc.runtime.scenario.disturbance));
  assert.deepEqual(doc.runtimeChecks, doc.runtime.frames.map(sample));
}
console.log(
  "Verified computed geometry for",
  states.length,
  "states. Metadata, ancestry intent, timings, display, imported Reed data and export receipts are unauthenticated.",
);
