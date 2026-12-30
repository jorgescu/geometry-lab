# Verification

## Analytic box workbench

Run `node --test tests/analytic.test.mjs` from the repository root. These seven tests need no downloaded kernel. They cover the default gaps, transform round trips, bounds at 1,444 combinations of displacement and rotation, closest points, invalid inputs and the 2 mm decision for both signs of displacement. The threshold check covers all 369,453 combinations of width, offset and perturbation on the slider grid, including 777 exact boundary cases. A separate check exercises off-grid inputs.

Serve the local web directory with `python -m http.server 8000 --bind 127.0.0.1 --directory web` and open [the analytic workbench](http://127.0.0.1:8000/analytic.html). With rotation at zero, change lateral displacement from 0 to 3 mm. The gaps should change from 4 and 4 mm to 7 and 1 mm. Verify that the 2 mm guarantee fails. Rotate to 45 degrees and check that the distance is labelled as a lower bound. Reset with the keyboard and repeat at 320 px.

## Full workbench

Run from this checkout after `python scripts/prepare.py`.

```sh
node --test tests/core.mjs
node scripts/fixtures.mjs
node scripts/pairs.mjs > evidence/pairs.json
git diff --exit-code -- evidence
python -m pip install numpy==2.3.5 scipy==1.17.0 playwright==1.62.0
git clone https://github.com/Axial-Compute/runout ../runout
git -C ../runout checkout bc1fa5e0d919429add1164e8ed535d0f01096407
PYTHONPATH=../runout/src python scripts/compare.py evidence/pairs.json
python -m playwright install chromium
python tests/browser.py
node scripts/replay.mjs out/report.json
```

The core entry point runs all 17 tests, including the seven analytic checks above. The other ten tests include 30 analytic rigid-transform cases, three CSG volumes, rollback, mesh defects, hole volume, template replay, snapshot differences, agent denials, injected failure and the numerical guard. Cross-engine fixtures are checked independently on CPU. The browser suite downloads actual artifacts and replays four reports. Width checks run at 320, 390, 768, 912 and 1360 px. Set CHROME to use an installed binary. Set PUBLIC_URL for a deployed build. A narrow Chromium viewport does not establish iOS compatibility.

See the [workflow](../.github/workflows/geometry.yml) for native Rust clearance and units tests, JS CLI/MCP smoke tests, license metadata and the Debian Meep lane. See [the first cavity run](https://github.com/jorgescu/jorgescu.github.io/actions/runs/47495226751) for the exact recorded field. Its coupled.json digest is 55efa4fe53d0989ea3c7c215925bed72cb2ed21acc5fd38ce9005e641ac5d599. Later runs have different metadata.

- [Drum checks](https://github.com/jorgescu/drum-interlock-lab/actions/runs/47495906135) cover schema-v1 scenarios and replay. [Mechanical evidence](https://github.com/jorgescu/drum-interlock-lab/actions/runs/47495906026) remains separate.
- [Machine Room checks](https://github.com/jorgescu/machine-room/actions/runs/47496183074) include both the original workbench and the spatial view. A wider-font overflow in the cache selector was corrected without removing the width assertion.
- [Agent Trace checks](https://github.com/jorgescu/agent-trace-lab/actions/runs/47495904721) cover the existing runtime plus the proposal audit.

No test here uses physical hardware, Zephyr, GPUs, CST or a live LLM. No claim of exhaustive kernel testing or bitwise reproducibility across all browsers.
