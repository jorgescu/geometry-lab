import { routes } from "./model.mjs";
export const drumBase =
  "https://github.com/jorgescu/drum-interlock-lab/blob/decae3249d2edd6b475e0a29500820ad909d7a15/";
export const signals = {
  Door: ["door", "reason", "commands"],
  Drum: ["rpm", "plant_level"],
  Reservoir: ["plant_level", "level"],
  Motor: ["rpm", "commands"],
  Heater: ["commands", "temp_dc"],
  Level: ["level", "plant_level"],
  Probe: ["temp_ok", "temp_dc"],
  Pump: ["commands", "plant_level"],
  Inlet: ["commands", "plant_level"],
  Controller: ["state", "reason", "door", "commands", "state_age"],
};
export function sample(f) {
  const enabled = ["inlet", "heater", "agitate", "pump", "spin"].filter(
    (_, i) => f.commands & (1 << i),
  );
  const invariant = (f.state !== "FAULT" && f.door === 1) || f.commands === 0;
  const heatGuard =
    !(f.commands & 2) ||
    (f.door === 1 &&
      f.temp_ok === 1 &&
      f.level >= 40 &&
      f.temp_dc < 300 &&
      f.state === "HEATING");
  return { enabled, invariant, heatGuard };
}
export const faults = [
  "NORMAL",
  "OPEN_DOOR",
  "STUCK_LEVEL",
  "OVER_TEMP",
  "MOTOR_STALL",
  "OPEN_PROBE",
  "OVERFLOW",
  "BLOCKED_DRAIN",
  "WATER_LEAK",
  "COLD_HEATER",
];
export function scenario(name) {
  if (!faults.includes(name)) throw Error("Unsupported scenario");
  const w = new Worker(new URL("./scenarios.mjs", import.meta.url), {
    type: "module",
  });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => end({ error: "Drum download timed out" }),
      30000,
    );
    const end = (record) => {
      clearTimeout(timer);
      w.terminate();
      record.error ? reject(Error(record.error)) : resolve(record);
    };
    w.onerror = () => end({ error: "Drum worker failed" });
    w.onmessage = ({ data }) => end(data);
    w.postMessage(name);
  });
}
export function reedCheck(data) {
  const bytes = (a, n) =>
    Array.isArray(a) &&
    a.length === n &&
    a.every((v) => Number.isInteger(v) && v >= 0 && v < 256);
  const str = (x) => typeof x === "string" && x.length <= 4096;
  if (
    !Array.isArray(data?.program?.text) ||
    !data.program.text.every(str) ||
    !Array.isArray(data.frames) ||
    !data.frames.length ||
    data.frames.length > 514
  )
    throw Error("Invalid Reed-8 record");
  for (const { event: e, state: s } of data.frames) {
    if (
      !bytes(s?.registers, 4) ||
      !bytes(s?.ram, 64) ||
      !Number.isInteger(s.pc) ||
      !(
        e === null ||
        (str(e?.description) &&
          Number.isInteger(e?.pc) &&
          str(e?.op) &&
          Array.isArray(e.route) &&
          e.route.length < 20 &&
          e.route.every((r) => str(r) && Object.hasOwn(routes, r)))
      )
    )
      throw Error("Invalid ISA frame");
  }
  return data;
}
