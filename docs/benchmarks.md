# Local measurements

AMD EPYC 9V45 96-Core Processor, x64, linux 6.18.64, Node v24.22.3. [Raw samples](../evidence/benchmark.json) and [script](../scripts/bench.mjs). Run `node scripts/bench.mjs` after preparation. Each case has five warm-ups and 40 measured operations. Values below use milliseconds and nearest-rank p95.

| Operation | Parts / output faces | Median | p95 |
|---|---|---:|---:|
| verify and instantiate | — | 3.1090 | 16.9742 |
| boundary generation | 3 / 18 | 0.1136 | 0.1459 |
| boundary replay | 3 / 18 | 0.8318 | 1.7963 |
| boundary serialization | 3 / 18 | 0.0132 | 0.0182 |
| mount generation | 14 / 1216 | 6.3300 | 7.5543 |
| mount replay | 14 / 1216 | 16.5430 | 26.6460 |
| mount serialization | 14 / 1216 | 0.3904 | 0.4134 |
| vent generation | 15 / 444 | 4.5859 | 5.0198 |
| vent replay | 15 / 444 | 7.8217 | 8.9061 |
| vent serialization | 15 / 444 | 0.0919 | 0.1065 |
| difference | 2 initial boxes | 1.5803 | 1.7167 |
| clearance | 2 initial boxes | 0.0234 | 0.0255 |
| checkpoint | 2 initial boxes | 0.0024 | 0.0028 |

Generation submits one script. Replay also exports each part, measures topology, runs queries and lint, and hashes results. Difference cuts a 32-sided cylinder. Linear WASM memory of the persistent engine and whole-process RSS are sampled after runs, without forced collection. These are neither per-call allocations nor peak figures. Instantiation includes integrity checking in a warm process, excluding download.

[Browser measurements](../evidence/render.json), recorded during tests/browser.py on this host, use 30 samples after five warm-ups. Median 29.70 ms and p95 56.00 ms per synchronous mount redraw including DOM, excluding compositing. Headless Chromium 158, 1360 × 980 CSS pixels, DPR 1. No refresh rate, mobile performance or network latency is implied.
