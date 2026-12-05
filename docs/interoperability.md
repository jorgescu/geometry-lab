# Integration boundaries

| Producer | Contract | Consumer |
|---|---|---|
| Drum Interlock | [Scenario worker](https://github.com/jorgescu/drum-interlock-lab/blob/53e2d66fb874676bb97002716068ceca3875f8e4/console/scenarios.mjs) · schema v1, simulation only | [runtime.mjs](../web/runtime.mjs) maps readings to component names and checks mask invariants. The worker verifies the original catalog and C module at decae32, seed 7 and target 30 °C. |
| Mechanical Observability | [Runout CPU](https://github.com/Axial-Compute/runout/tree/bc1fa5e0d919429add1164e8ed535d0f01096407) · millimetres, baked transforms | [pairs.mjs](../scripts/pairs.mjs) → [compare.py](../scripts/compare.py) → [records](../web/runout.json). Same upstream as Drum's mechanical project. The models, coordinate axes of the drums and evidence contracts differ. No mechanical replay is attributed to this model. |
| Machine Room | [Reed-8 Frame](https://github.com/jorgescu/machine-room/blob/b14c399d65ad74205b4846aff8f81a617ce05995/packages/machine-core/step.ts) and program | [reed.mjs](../scripts/reed.mjs) executes a seven-frame sample. Machine Room also embeds generated block vertices and highlights live events. The interactive 3D workbench accepts exported JSON up to 1 MiB. Imported frames are checked for display shape only and never executed. |
| Agent Trace | Plan envelope, default eight-call budget | [agent.mjs](../web/agent.mjs) generates proposals. The [audit sidecar](https://github.com/jorgescu/agent-trace-lab/blob/86920b2216df5e24a26f389a8a44f5ee65beb9ec/adapters/geometry/audit.py) validates receipts independently. Existing content-free ledger and privileged tool list remain unchanged. |
| Field and Paper Lab | Centered square, normalized side one, XY at Z=0 | [field.py](../scripts/field.py) checks the eight oriented box vertices and six faces and binds the OBJ digest to an actual MP-30 run. No SEP/1 claim is inferred or written. |

## Runout contract

[Fixtures](../evidence/pairs.json) preserve one OBJ per name, hash and bounds. The adapter uses unmodified from_obj, default 10⁻⁷ mm welding, no pose conversion, no automatic outward repair and the exact CPU path. Checks require watertight geometry and matching extrema. Quads become triangles. The curved example is a faceted pipe. Signed directional overlap and maximum penetration are different quantities. Compare unsigned distance to max(0, expected gap) and test penetration separately. The UI shows right-pair records only for an exact state hash.

## Electromagnetic experiment

The [Field Lab solver](https://github.com/jorgescu/field-lab/blob/c3b3e0d6fac96839f90e5df79dca32ad5af2a32a/field-lab/meep_square.py) is byte-identical to the MP-30 experiment used to generate [the displayed run](../web/field.json). The solver accepts the unit square only. The adapter verifies the exported geometry reduces to that domain and binds the length scale to the result. It never treats a 3D volume as a solved enclosure.

The default 56 mm side gives grid spacings 2.8 and 1.4 mm. The square aligns with the computational boundary so there is no lateral staircasing. Depth is discarded. The model uses vacuum, metallic walls, a centered Ez Gaussian pulse, Courant 0.5 and Harminv after the source. Compare the dominant peak in the declared window to √2/2. Two samples quantify frequency error only. Material assignment, excitation, solution and analysis belong to Meep. No analytic CAD transfer, CST invocation, antenna prediction, S parameters or hardware measurements are provided. The [CST skills](https://github.com/Neil2DP/cst-paper-sim-skills/tree/92fce47d702ff37a655ec3d165c8eaffa70fc363) document separate mesh and import checks. This interface is intentionally limited to the solver actually executed.

Chronos, Evaluation and Faultline retain their domain-specific traces. Runtime cursor, component identity, named pair, source revision and artifact hash suffice here without extending their contracts.
