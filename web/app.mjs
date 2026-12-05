import { modes, defaults, validate, limits } from "./model.mjs";
import { diff } from "./compute.mjs";
import { sha } from "./forma.mjs";
import { render, poses } from "./view.mjs";
import {
  scenario,
  reedCheck,
  faults,
  signals,
  sample,
  drumBase,
} from "./runtime.mjs";

const $ = (id) => document.getElementById(id);
const say = (id, v) => ($(id).textContent = v);
const json = (v) => JSON.stringify(v, null, 2);
const num = (n) =>
  Math.abs(n) < 1e-9
    ? "0.00"
    : Math.abs(n) < 0.001
      ? n.toPrecision(4)
      : Number(n.toFixed(6)).toFixed(Number.isInteger(n * 100) ? 2 : 6);
function el(target, name, text = "") {
  const e = document.createElement(name);
  e.textContent = text;
  target.append(e);
  return e;
}
function option(e, key, label) {
  const n = el(e, "option", label);
  n.value = key;
}
function act(root, name, f, pressed) {
  const b = el(root, "button", name);
  b.onclick = f;
  if (pressed !== undefined) b.setAttribute("aria-pressed", pressed);
  return b;
}
function link(e, name, url) {
  el(e, "a", name).href = url;
}
const clear = (id) => $(id).replaceChildren();
const tabs = ["Assembly", "Section", "Compare"];
const levels = [
  "Overview",
  "Components",
  "Relationships",
  "Operations",
  "Computation",
  "Evidence",
];
const hints = {
  drum: "What happens to the output requests when the door opens during heating?",
  reed: "Follow a retired instruction from its operands to the resulting machine state.",
  field: "Which section of this box was accepted by the cavity experiment?",
  agent: "Can a plausible change pass an independent fit check?",
  boundary: "How close can two surfaces get before the engines disagree?",
};
const hint = (kind) =>
  hints[kind] ??
  "What breaks first if the frame is 5 mm narrower? Compare the new clearance with the original.";
let nodes = [],
  idx = 0,
  baseline = 0,
  track = "Build",
  tick = 0,
  build = 0,
  depth = 0;
let selectId,
  hidden = new Set(),
  pose = poses.ISO,
  tab = "Assembly",
  explode = false,
  xray = false;
let runtime,
  trial,
  record,
  worker,
  raw,
  serial = 0,
  generation = 0,
  working = false,
  timer,
  pick,
  cutId = 0;
let externalPair;
let exports = [],
  rejections = [];
const calls = new Map();
const state = () => nodes[idx]?.s;
const part = () => state().parts.find((a) => a.id === selectId);
const frame = () => runtime?.frames[tick];
function abort(message = "Cancelled") {
  worker?.terminate();
  worker = null;
  for (const f of calls.values()) f({ error: message });
  calls.clear();
}
function rpc(params) {
  if (!worker) {
    worker = new Worker(new URL("./worker.mjs", import.meta.url), {
      type: "module",
    });
    worker.onerror = () => abort("Kernel worker failed");
    worker.onmessage = ({ data }) => calls.get(data.id)?.(data);
    if (raw) params.bytes = raw;
  }
  return new Promise((resolve, reject) => {
    const id = ++serial,
      t = setTimeout(() => abort("Execution timed out"), 30000);
    calls.set(id, ({ error, result }) => {
      clearTimeout(t);
      calls.delete(id);
      if (error) reject(Error(error));
      else resolve(result);
    });
    worker.postMessage({ id, ...params });
  });
}
function pause() {
  clearInterval(timer);
  timer = null;
  say("play", "Play");
}
function begin() {
  pause();
  generation++;
  if (working) abort();
  working = true;
  say("status", "");
  say("report", "");
  say("live", "COMPUTING…");
  return generation;
}
function reject(e, g, request) {
  if (g !== generation) return;
  abort();
  working = false;
  if (rejections.length < 32)
    rejections.push({
      type: "transaction.rejected",
      parent: state()?.hash,
      request,
      reason: e.message,
    });
  say(
    "status",
    "Request rejected · " +
      e.message +
      (state() ? " · previous result retained." : ""),
  );
  if (state()) $("experiment").value = state().p.kind;
  $("recovery").hidden = false;
  say("live", "REJECTED");
}
function node(s, parent, label = "") {
  return { s, parent, label };
}
async function payload(name) {
  const res = await fetch("./" + name + ".json");
  if (!res.ok) throw Error(name + " HTTP " + res.status);
  return res.json();
}
async function loadCase(kind, shared = {}) {
  const g = begin();
  try {
    const p = validate(shared.p ?? defaults(kind));
    if (p.kind !== kind) throw Error("Case mismatch");
    const [s, extra, pairs] = await Promise.all([
      rpc(kind === "agent" ? { op: "agent" } : { p: defaults(kind) }),
      kind === "drum"
        ? scenario(shared.scenario ?? "NORMAL")
        : ["boundary", "reed", "field"].includes(kind)
          ? payload(kind === "boundary" ? "runout" : kind)
          : null,
      ["drum", "mount"].includes(kind) ? payload("runout") : null,
    ]);
    if (g !== generation) return;
    const additional =
      kind !== "agent" && json(p) !== json(defaults(kind))
        ? await rpc({ p })
        : null;
    if (g !== generation) return;
    runtime =
      kind === "drum" ? extra : kind === "reed" ? reedCheck(extra) : null;
    record = extra;
    externalPair = kind === "boundary" ? extra : pairs;
    trial = kind === "agent" ? s : null;
    nodes = trial
      ? s.candidates.map(({ trial }, i) =>
          node(
            trial,
            i === 0 ? null : 0,
            ["Baseline", "Rejected", "Revision"][i],
          ),
        )
      : [node(s, null, "Baseline")];
    if (additional) nodes.push(node(additional, 0));
    baseline = 0;
    hidden.clear();
    exports = [];
    rejections = [];
    xray = false;
    explode = false;
    tick = Math.max(
      0,
      Math.min(
        runtime ? runtime.frames.length - 1 : 0,
        Number.isInteger(shared.tick) ? shared.tick : kind === "drum" ? 4 : 3,
      ),
    );
    pose =
      kind === "reed"
        ? [0.12, 1.04]
        : kind === "drum"
          ? [0.41, 0.38]
          : poses.ISO;
    tab = tabs.includes(shared.tab) ? shared.tab : "Assembly";
    depth = kind === "boundary" ? 2 : 0;
    track = runtime ? "Runtime" : trial ? "States" : "Build";
    selectId =
      shared.selected ??
      {
        drum: "Door",
        reed: "ALU",
        agent: "Carriage",
        boundary: "Carriage",
        field: "Domain",
        bearing: "Race",
        bracket: "Upright",
        pcb: "PCB",
        vent: "Lid",
        case: "Lid",
      }[kind] ??
      "Motor";
    working = false;
    visit(
      trial
        ? [0, 1, 2].includes(shared.index)
          ? shared.index
          : 1
        : nodes.length - 1,
    );
  } catch (e) {
    reject(e, g, kind);
  }
}
async function submit(changes) {
  if (!state() || trial) return;
  const g = begin(),
    parent = idx,
    p = { ...state().p, ...changes };
  try {
    if (nodes.length >= 32)
      throw Error("32-state limit. Export evidence and restart the case");
    const s = await rpc({ p: validate(p) });
    if (g !== generation) return;
    baseline = parent;
    nodes.push(node(s, parent));
    working = false;
    visit(nodes.length - 1);
  } catch (e) {
    reject(e, g, p);
  }
}
function visit(n) {
  idx = n;
  const s = state();
  if (!s.parts.some((a) => a.id === selectId)) selectId = s.parts[0].id;
  $("experiment").value = s.p.kind;
  $("recovery").hidden = true;
  build = s.parts.length - 1;
  say("live", "● FORMA / WASM");
  say("prompt", hint(s.p.kind));
  for (const id of ["states", "compare"]) {
    clear(id);
    nodes.forEach(({ label, parent, s }, i) =>
      option(
        $(id),
        i,
        "#" + i + " " + (label || "← " + parent) + " · " + s.hash.slice(0, 6),
      ),
    );
    $(id).value = id === "states" ? idx : baseline;
  }
  clear("piece");
  const groups = new Map();
  for (const { id, group } of s.parts) {
    if (!groups.has(group)) {
      const e = el($("piece"), "optgroup");
      e.label = group;
      groups.set(group, e);
    }
    option(groups.get(group), id, id);
  }
  clear("track");
  for (const name of [...(runtime ? ["Runtime"] : []), "Build", "States"])
    option($("track"), name, name);
  $("track").value = track;
  controls();
  refresh();
}
function controls() {
  const p = state().p,
    k = p.kind;
  const board = ["pcb", "vent", "case"].includes(k);
  const cols =
    k === "field" || k === "reed"
      ? ["w", "t"]
      : k === "drum" || k === "boundary"
        ? ["w", "x", "t", "eps"]
        : ["w", "x", "t", "r", ...(board ? ["turn"] : []), "eps"];
  if (!trial && cols.includes("r")) cols.push("hole");
  const labels = {
    hole: "Base hole Ø",
    w:
      k === "reed"
        ? "Layout width"
        : k === "field"
          ? "Side length"
          : "Frame width",
    x: "Offset X",
    r: board ? "Chip side" : "Radius",
    t: "Thickness",
    turn: "Board rotation",
    eps: "Tolerance ±",
    z: "Section Z",
  };
  clear("fields");
  for (const key of [...cols, "z"]) {
    const label = el($("fields"), "label", labels[key]);
    const input = el(label, key === "turn" ? "select" : "input");
    if (key === "turn") {
      option(input, 0, "0°");
      option(input, 1, "90°");
    } else {
      input.type = "number";
      input.required = true;
      input.step = "any";
      [input.min, input.max] = limits[key] ?? [2, 7];
    }
    input.name = key;
    input.id = key;
    input.value = p[key] ?? 4.6;
  }
  $("params").hidden = !!trial;
  clear("quick");
  const button = (label, f) => act($("quick"), label, f);
  if (trial) {
    for (let i = 0; i < 3; i++)
      button(nodes[i].label, () => {
        if (!working) visit(i);
      });
    button("Run agent again", () => loadCase(k));
  } else if (k === "drum") {
    button("Inject OPEN_DOOR", () => inject("OPEN_DOOR"));
    const dropdown = el($("quick"), "select");
    dropdown.setAttribute("aria-label", "Disturbance");
    for (const name of faults) option(dropdown, name, name);
    dropdown.value = runtime.scenario.disturbance;
    dropdown.onchange = () => inject(dropdown.value);
  } else if (k === "reed") {
    const input = el(
      el($("quick"), "label", "Load exported Machine Room frames"),
      "input",
    );
    input.type = "file";
    input.accept = ".json";
    input.onchange = async () => {
      const g = generation,
        file = input.files[0];
      try {
        if (file.size > 1024 * 1024) throw Error("Record exceeds 1 MiB");
        const r = reedCheck(JSON.parse(await file.text()));
        if (g !== generation || working) return;
        pause();
        runtime = r;
        runtime.imported = true;
        tick =
          Number.isInteger(r.index) && r.index >= 0 && r.index < r.frames.length
            ? r.index
            : 0;
        track = "Runtime";
        visit(idx);
      } catch (e) {
        say("status", e.message);
      }
    };
  } else if (k === "boundary") {
    for (const w of [46, 48, 48.00002, 51, 56])
      button(w + " mm", () => submit({ ...defaults(k), w }));
  } else if (k === "field") {
    button("Export solver input", () =>
      download(
        "domain.json",
        json({
          state: state().hash,
          hash: part().hash,
          obj: part().obj,
          unit: "mm",
          plane: "z=0",
        }),
      ),
    );
  } else {
    button("Narrow 5 mm", () => {
      tab = "Compare";
      depth = 2;
      submit({ w: p.w - 5 });
    });
    button(board ? "Rotate PCB" : "Shift left 12 mm", () =>
      submit(board ? { turn: 1 - p.turn } : { x: p.x - 12 }),
    );
  }
}
async function inject(name) {
  const g = begin();
  try {
    const result = await scenario(name);
    if (g !== generation) return;
    working = false;
    runtime = result;
    tick = name === "NORMAL" ? 4 : runtime.frames.length - 1;
    track = "Runtime";
    selectId = "Door";
    depth = 2;
    tab = "Assembly";
    visit(idx);
  } catch (e) {
    reject(e, g, name);
  }
}
function redraw() {
  if (!state()) return;
  pick = render($("view"), state(), {
    build,
    tab,
    selected: selectId,
    ref: nodes[baseline].s,
    frame: frame(),
    hidden,
    pose,
    explode,
    xray,
  });
}
const timeline = () =>
  track === "Runtime"
    ? [tick, runtime.frames.length - 1]
    : track === "States"
      ? [idx, nodes.length - 1]
      : [build, state().parts.length - 1];
function seek(n) {
  if (!state() || working) return;
  n = Math.max(0, Math.min(timeline()[1], n));
  if (track === "States") {
    visit(n);
    return;
  }
  if (track === "Runtime") tick = n;
  else {
    build = n;
    selectId = state().parts[n].id;
  }
  refresh();
}
function refresh() {
  $("slice").hidden = !!trial;
  const s = state(),
    p = part();
  $("piece").value = selectId;
  const mechanical = [
    "mount",
    "pcb",
    "case",
    "vent",
    "bracket",
    "bearing",
  ].includes(s.p.kind);
  $("omit").hidden =
    !mechanical ||
    (!s.p.omit &&
      ["Left", "Right", "Base", s.checks[0]?.subject].includes(selectId));
  say("omit", s.p.omit ? "Restore " + s.p.omit : "Omit & branch");
  say("hide", hidden.has(selectId) ? "Reveal" : "Hide");
  const [i, max] = timeline();
  $("time").max = max;
  $("time").value = i;
  $("play").disabled = max === 0;
  say("count", track === "Build" ? i + 1 + " / " + (max + 1) : i + " / " + max);
  say(
    "mark",
    "S" +
      String(idx).padStart(2, "0") +
      "   /   " +
      s.hash.slice(0, 8) +
      "   ·   mm",
  );
  say(
    "plane",
    tab === "Section"
      ? "XY / Z = " + s.p.z
      : tab === "Compare"
        ? "MINT / #" + baseline
        : explode
          ? "POSE / EXPLODED"
          : "DRAG TO ORBIT",
  );
  for (const id of ["explode", "xray"]) {
    $(id).disabled = tab === "Section";
    $(id).setAttribute("aria-pressed", id === "explode" ? explode : xray);
  }
  for (const b of $("tabs").children)
    b.setAttribute("aria-pressed", b.textContent === tab);
  for (const b of $("poses").children) {
    b.disabled = tab === "Section";
    b.setAttribute("aria-pressed", poses[b.textContent] === pose);
  }
  for (const [i, b] of [...$("levels").children].entries())
    b.setAttribute("aria-pressed", i === depth);
  const measured = s.checks.length > 0;
  say("rule", measured ? "Full fit + mesh" : "Full mesh checks");
  say("verdict", s.status);
  $("verdict").dataset.v = s.status;
  say(
    "measure",
    measured
      ? num(Math.min(...s.checks.map((c) => c.measured))) + " mm"
      : s.parts.length + " part" + (s.parts.length === 1 ? "" : "s"),
  );
  say(
    "explain",
    measured
      ? "Minimum signed X gap · " +
          s.checks[0].subject +
          " ↔ walls. Required > " +
          s.checks[0].minimum +
          " mm. All lengths in mm."
      : "Edge incidence, connectivity and positive volume. Layout in mm.",
  );
  say("trace", p.code);
  context();
  const id = ++cutId;
  if (tab === "Section") {
    say("trace", "Evaluating horizontal section…");
    rpc({ op: "detail", part: p, z: s.p.z })
      .then((d) => {
        if (id === cutId)
          say(
            "trace",
            d.reply +
              (d.ambiguous ? " · Inconclusive contour at vertex" : "") +
              " · OBJ segments in original pose" +
              (nodes[baseline].s.p.z === s.p.z
                ? ""
                : " · dashed mint = selected part in reference Z " +
                  nodes[baseline].s.p.z),
          );
      })
      .catch((e) => {
        if (id === cutId) say("trace", "No section · " + e.message);
      });
  }
  inspect();
  redraw();
}
function context() {
  const s = state(),
    f = frame(),
    root = $("context");
  root.replaceChildren();
  const line = (x) => el(root, "p", x);
  if (s.p.omit)
    line(s.p.omit + " omitted · only fit and remaining meshes checked");
  if (build < s.parts.length - 1)
    line("Partial construction shown. Fit refers to the complete snapshot.");
  if (s.p.kind === "drum") {
    const a = sample(f);
    const desc =
      "Tick " +
      tick +
      " · " +
      f.state +
      " · " +
      f.reason +
      " · mask " +
      f.commands;
    line(desc);
    line(
      "Requests: " +
        (a.enabled.join(" + ") || "none") +
        " · " +
        f.rpm +
        " rpm · water " +
        f.plant_level +
        "% · " +
        (f.temp_ok ? f.temp_dc / 10 + " °C" : "invalid probe"),
    );
    const meter = el(root, "meter");
    meter.min = 0;
    meter.max = 100;
    meter.value = f.plant_level;
    meter.setAttribute("aria-label", "Simulated water level");
    line(
      "Level sensor " +
        f.level +
        "% · probe " +
        (f.temp_ok ? "valid" : "invalid"),
    );
    line(
      "C/WASM scenario · door " +
        (f.door ? "closed" : "open") +
        " · output guards " +
        (a.invariant && a.heatGuard ? "satisfied" : "VIOLATED"),
    );
    if (track === "Runtime")
      say("trace", desc + "  /  amber = request or fault · illustrative pose");
  } else if (s.p.kind === "reed") {
    const title = f.event
      ? (runtime.program.text[f.event.pc] ?? f.event.op)
      : "Initial state";
    line(
      (runtime.imported
        ? "Imported · unverified"
        : "Recorded simulator replay") +
        " · " +
        title,
    );
    line(f.event?.description ?? "Ready to fetch");
    if (track === "Runtime")
      say(
        "trace",
        (f.event?.route.join(" → ") || "No transfers") +
          " · amber = active route",
      );
  } else if (trial) {
    const row = trial.ledger[trial.candidates[idx].index];
    line("Deterministic tool call " + (row.index + 1) + " · " + row.event);
    line(
      "Displayed offset " +
        s.p.x +
        " mm. Accepted state after this call: " +
        row.after.slice(0, 12),
    );
    line(
      "Only X is writable. The revision uses the rejected right gap minus its threshold.",
    );
  } else if (s.p.kind === "boundary") {
    const row = record.results.find((c) => c.state === s.hash);
    line(
      row
        ? "Runout CPU record · " +
            num(row.distance_mm) +
            " mm · " +
            (row.penetrating ? "penetration" : "no penetration") +
            " (right wall)."
        : "No Runout record matches this snapshot.",
    );
    line(s.checks[1].reply.split(" closest")[0]);
  } else if (s.p.kind === "field") {
    if (record.geometry.state === s.hash) {
      line("Recorded Meep 1.25 · square Ez(1,1) · normalized frequency");
      for (const r of record.runs)
        line(
          "N " +
            r.n +
            " · " +
            r.frequency.toFixed(7) +
            " · error " +
            (100 * r.relative).toFixed(5) +
            "%",
        );
      link(
        root,
        "View solver run ↗",
        "https://github.com/jorgescu/jorgescu.github.io/actions/runs/47495226751",
      );
    } else line("Geometry only. No solver run matches this snapshot.");
  } else if (tab === "Compare") {
    const d = diff(nodes[baseline].s, s);
    line(
      d.affected.length +
        " changed parts · " +
        d.introduced.length +
        " new violations · " +
        d.resolved.length +
        " resolved",
    );
  } else
    line(
      "Left " +
        num(s.checks[0].measured) +
        "   /   Right " +
        num(s.checks[1].measured),
    );
}
function inspect() {
  const root = $("inspector"),
    p = part(),
    s = state(),
    k = s.p.kind,
    f = frame();
  root.replaceChildren();
  const detail = (label, data) => {
    const d = el(root, "details");
    el(d, "summary", label);
    d.ontoggle = () => {
      if (d.open && d.children.length === 1)
        el(d, "pre", typeof data === "string" ? data : json(data));
    };
  };
  const line = (x) => el(root, "p", x);
  el(root, "h3", levels[depth] + "   /   " + modes[k] + "   /   " + p.id);
  if (k === "drum") {
    const sig = signals[p.id] ?? [];
    const before = runtime.frames[Math.max(0, tick - 1)];
    line(
      sig.length
        ? sig
            .map((key) => key + " " + before[key] + " → " + f[key])
            .join("   ·   ")
        : "Passive frame · no direct runtime signal.",
    );
    line(
      "Open door or FAULT ⇒ mask = 0  ·  " +
        (sample(f).invariant ? "holds" : "violated") +
        " at tick " +
        tick +
        ". Amber represents requests or the faulted controller.",
    );
    link(
      root,
      "Controller guard and reset ↗",
      drumBase + "core/controller.c#L50",
    );
    root.append("   /   ");
    link(root, "Plant ↗", drumBase + "simulator/plant.c");
    detail("Scenario, previous and current samples", {
      scenario: runtime.scenario,
      before,
      current: f,
      checks: sample(f),
    });
    detail(
      "Changes in associated signals",
      runtime.frames.filter(
        (v, i, fs) => i && sig.some((key) => fs[i - 1][key] !== v[key]),
      ),
    );
  } else if (k === "reed") {
    const before = runtime.frames[Math.max(0, tick - 1)];
    line(
      "PC " +
        before.state.pc +
        " → " +
        f.state.pc +
        "  ·  R0–R3 [" +
        before.state.registers +
        "] → [" +
        f.state.registers +
        "]",
    );
    line("Logical transfers only. Cache belongs to a separate experiment.");
    detail("Operands, flags, memory and frames", { before, current: f });
  } else if (trial)
    detail("Eight proposals and transaction receipts", trial.ledger);
  else if (k === "field" && record.geometry.state === s.hash)
    detail("Recorded Meep data and normalized domain", record);
  if (depth === 0) {
    line(
      s.parts.length +
        " parts generated · " +
        s.ms.toFixed(1) +
        " ms worker calculation · " +
        s.hash.slice(0, 16),
    );
    line(
      "Drag to orbit. Pick a component or scrub Build to see it appear. A verdict covers the complete geometry even if some parts are hidden.",
    );
  } else if (depth === 1) {
    line(
      p.group +
        " · " +
        p.stats.size.map(num).join(" × ") +
        " mm · signed volume " +
        num(p.stats.volume) +
        " mm³",
    );
    for (const a of s.parts) act(root, a.id, () => select(a.id), p.id === a.id);
    detail("Topology and bounds", p.stats);
    detail("Vertices, faces and area normals", {
      vertices: p.v,
      faces: p.f,
      normals: p.normals,
    });
  } else if (depth === 2) {
    if (!s.checks.some((c) => c.subject === p.id || c.side === p.id))
      line(p.id + " has no direct pair constraint.");
    for (const c of s.checks) {
      el(
        root,
        "pre",
        c.side +
          " ↔ " +
          c.subject +
          " / " +
          c.status +
          "\nAnalytic " +
          num(c.expected) +
          " · measured " +
          num(c.measured) +
          " · threshold " +
          c.minimum +
          " ± " +
          c.eps +
          " mm\n" +
          c.reply,
      );
      act(root, "Inspect " + c.side, () => select(c.side));
    }
    const r = externalPair?.results.find((row) => row.state === s.hash);
    if (r) detail("Matching Runout CPU record · right pair", r);
    if (k === "drum")
      link(
        root,
        "Separate MP-29 mechanical assembly ↗",
        "https://github.com/jorgescu/drum-interlock-lab/tree/main/mechanical",
      );
    if (k === "boundary") detail("Recorded Runout comparisons", record);
    detail("Assembly lint (advisory)", s.lint);
  } else if (depth === 3) {
    el(
      root,
      "pre",
      s.parts
        .slice(0, build + 1)
        .map((x) => x.operation + 1 + ". " + x.code)
        .join("\n"),
    );
    detail("Selected operation", s.events[1 + p.operation]);
  } else if (depth === 4) {
    line(
      "Signed tetrahedral volume and edge incidence from six-decimal OBJ. X gap = (frame − insert) / 2 ± offset. The guard band covers both contact and the fit threshold.",
    );
    el(root, "pre", p.observation + "\n" + p.code);
    detail("Measured properties", p.stats);
    detail("Actual OBJ bytes as text", p.obj);
    detail("Kernel identity", s.engine);
  } else {
    el(
      root,
      "pre",
      "State SHA-256   " + s.hash + "\nOBJ   SHA-256   " + p.hash,
    );
    detail("Trace with causal parents", s.events);
    detail("Export receipts and rejected requests", { exports, rejections });
  }
  if (tab === "Compare" || idx !== baseline) {
    const d = diff(nodes[baseline].s, s);
    line(
      "Snapshot #" +
        baseline +
        " → #" +
        idx +
        "  ·  " +
        (d.changes
          .map((x) => x.key + " " + x.from + " → " + x.to)
          .join("   /   ") || "same inputs"),
    );
    detail("Fit changes, bounds and volume deltas", d);
  }
}
function select(id) {
  selectId = id;
  build = Math.max(build, part().operation);
  refresh();
}
function display() {
  return {
    snapshot: idx,
    compare: baseline,
    track,
    tick,
    build,
    selected: selectId,
    hidden: [...hidden],
    pose,
    explode,
    xray,
    tab,
    depth,
  };
}
function evidence() {
  return {
    schema: "spatial-report/1",
    engine: state().engine,
    display: display(),
    runtime: runtime ?? null,
    source: runtime?.scenario
      ? { worker: "drum-interlock-lab/53e2d66", controller: drumBase }
      : runtime?.imported
        ? "imported"
        : runtime
          ? "machine-room/b14c399"
          : null,
    runout: externalPair?.results.find((r) => r.state === state().hash),
    meep:
      state().p.kind === "field" && state().hash === record.geometry.state
        ? record
        : undefined,
    runtimeChecks:
      state().p.kind === "drum" ? runtime.frames.map(sample) : null,
    agent: trial?.ledger,
    comparison: diff(nodes[baseline].s, state()),
    exports,
    rejections,
    states: nodes.map(({ s, parent, label }) => ({
      hash: s.hash,
      p: s.p,
      parent,
      label,
      status: s.status,
      events: s.events,
      lint: s.lint,
      ms: s.ms,
    })),
    calculated: state().parts.map(({ id, obj, hash }) => ({ id, obj, hash })),
  };
}
async function download(name, text, parent = state().hash) {
  const artifact = await sha(text);
  const url = URL.createObjectURL(new Blob([text]));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  if (exports.length >= 64) exports.shift();
  exports.push({ type: "artifact.exported", parent, artifact, name });
  say("report", name + " · SHA-256 " + artifact);
  inspect();
}
async function verify() {
  const g = begin(),
    chain = [];
  for (let i = idx; i !== null; i = nodes[i].parent) chain.unshift(nodes[i].s);
  try {
    for (const { p, hash } of chain) {
      const copy = await rpc({ p });
      if (g !== generation) return;
      if (hash !== copy.hash) throw Error("Geometry replay hash mismatch");
    }
    if (
      trial &&
      json((await rpc({ op: "agent" })).ledger) !== json(trial.ledger)
    )
      throw Error("Agent ledger mismatch");
    if (
      runtime?.scenario &&
      json(await scenario(runtime.scenario.disturbance)) !== json(runtime)
    )
      throw Error("Simulation mismatch");
    if (g !== generation) return;
    say(
      "report",
      "Verified " +
        chain.length +
        " geometry hash(es)" +
        (trial
          ? " + agent ledger"
          : runtime?.scenario
            ? " + all C/WASM frames"
            : "") +
        ".",
    );
    working = false;
    say("live", "● FORMA / WASM");
  } catch (e) {
    reject(e, g, "replay");
  }
}
function bind(id, f) {
  $(id).onclick = () => {
    if (state() && !working) f();
  };
}
for (const [key, label] of Object.entries(modes))
  option($("experiment"), key, label);
for (const t of tabs)
  act($("tabs"), t, () => {
    if (state()) {
      tab = t;
      refresh();
    }
  });
for (const [key, v] of Object.entries(poses))
  act($("poses"), key, () => {
    if (state()) {
      pose = v;
      refresh();
    }
  });
levels.forEach((l, i) =>
  act($("levels"), "0" + i + " " + l, () => {
    if (state()) {
      depth = i;
      refresh();
    }
  }),
);
$("params").onsubmit = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(
    [...new FormData(e.target)].map(([key, v]) => [key, Number(v)]),
  );
  if (state() && data.z !== state().p.z) tab = "Section";
  submit(data);
};
$("experiment").onchange = () => loadCase($("experiment").value);
$("states").onchange = () => {
  if (!working) {
    pause();
    visit(Number($("states").value));
  } else $("states").value = idx;
};
$("compare").onchange = () => {
  baseline = Number($("compare").value);
  tab = "Compare";
  refresh();
};
$("track").onchange = () => {
  pause();
  track = $("track").value;
  build = state().parts.length - 1;
  refresh();
};
$("time").oninput = () => {
  pause();
  seek(Number($("time").value));
};
$("piece").onchange = () => select($("piece").value);
bind("back", () => {
  pause();
  seek(timeline()[0] - 1);
});
bind("next", () => {
  pause();
  seek(timeline()[0] + 1);
});
bind("play", () => {
  if (timer) return pause();
  if (timeline()[0] === timeline()[1]) seek(0);
  say("play", "Pause");
  timer = setInterval(
    () => {
      seek(timeline()[0] + 1);
      if (timeline()[0] === timeline()[1]) pause();
    },
    track === "Runtime" && runtime.scenario ? 300 : 650,
  );
});
bind("reset", () => {
  pause();
  baseline = 0;
  visit(0);
});
bind("verify", verify);
bind("omit", () => {
  tab = "Compare";
  depth = 2;
  submit({ omit: state().p.omit ? "" : part().id });
});
bind("slice", () => {
  tab = "Section";
  submit({ z: part().stats.bounds[0][2] + part().stats.size[2] / 2 });
});
bind("hide", () => {
  hidden.has(selectId) ? hidden.delete(selectId) : hidden.add(selectId);
  refresh();
});
bind("show", () => {
  hidden.clear();
  build = state().parts.length - 1;
  refresh();
});
bind("explode", () => {
  explode = !explode;
  refresh();
});
bind("xray", () => {
  xray = !xray;
  refresh();
});
bind("obj", () => download(part().id + ".obj", part().obj));
bind("blueprint", async () => {
  const p = part(),
    hash = state().hash;
  try {
    await download(
      p.id + ".svg",
      await rpc({ op: "detail", part: p, format: "svg" }),
      hash,
    );
  } catch (e) {
    say("report", e.message);
  }
});
bind("evidence", () => download("geometry.json", json(evidence())));
bind("share", async () => {
  if (runtime?.imported)
    return say(
      "report",
      "Imported traces stay local. Export evidence to share them.",
    );
  const url = new URL(location.href);
  url.search = "?case=" + state().p.kind;
  url.hash = encodeURIComponent(
    JSON.stringify({
      p: state().p,
      tick,
      scenario: runtime?.scenario?.disturbance,
      selected: selectId,
      tab,
      index: idx,
    }),
  );
  history.replaceState(null, "", url);
  try {
    await navigator.clipboard.writeText(url.href);
    say("report", "Link copied · current inputs, part and runtime tick only.");
  } catch {
    say("report", "Copy the address bar to share inputs.");
  }
});
$("wasm").onchange = async () => {
  const f = $("wasm").files[0];
  if (f.size !== 1286891) return say("status", "Unexpected module size");
  abort();
  raw = await f.arrayBuffer();
  loadCase($("experiment").value);
};
const canvas = $("view");
let drag, queued;
canvas.onpointerdown = (e) => {
  if (tab === "Section" || !state()) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, pose };
};
canvas.onpointermove = (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) < 5) return;
  drag.moved = true;
  pose = [
    drag.pose[0] - dx / 115,
    Math.max(-1.55, Math.min(1.55, drag.pose[1] + dy / 115)),
  ];
  if (!queued)
    queued = requestAnimationFrame(() => {
      queued = null;
      redraw();
    });
};
canvas.onpointercancel = () => {
  drag = null;
};
canvas.onpointerup = (e) => {
  if (drag && !drag.moved) {
    const name = pick?.(e.offsetX, e.offsetY);
    if (name) {
      depth = 1;
      select(name);
    }
  } else if (drag) refresh();
  drag = null;
};
new ResizeObserver(redraw).observe(canvas);
const name = new URLSearchParams(location.search).get("case") ?? "mount";
try {
  if (location.hash.length > 3000) throw Error("Shared inputs too long");
  const shared =
    location.hash && location.hash !== "#notes"
      ? JSON.parse(decodeURIComponent(location.hash.slice(1)))
      : {};
  if (!Object.hasOwn(modes, name)) throw Error("Unsupported experiment");
  $("experiment").value = name;
  await loadCase(name, shared);
} catch (e) {
  say("status", e.message + " · Choose an experiment to restart.");
}
