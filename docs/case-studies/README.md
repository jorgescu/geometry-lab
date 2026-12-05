# Four investigations

## A · The shape that fails

[Open Motor mount](https://jorgescu.github.io/work/geometry-lab/?case=mount). Press Narrow 5 mm. Moving the walls from ±28 to ±25.5 reduces both gaps from 4 to 1.5 mm. The pair is still separated. Both sides violate the 2 mm requirement. Compare overlays the old parts in mint. Only the plate and walls change. Visit #0 and move the insert to create a sibling branch. See the [recipe](../../web/model.mjs), [pair measurements](../../web/runout.json) and [invariant tests](../../tests/core.mjs).

## B · Geometry meets runtime

[Open Drum](https://jorgescu.github.io/work/geometry-lab/?case=drum). Press Inject OPEN_DOOR. The C model reruns a seeded scenario with the fault triggered during heating. Compare ticks 4 and 5. HEATING requests mask 2. The next sample reports door 0, FAULT, DOOR_OPEN and mask 0. The measured sample temperature rises despite the new request being off. Select Heater, Door and Controller to see each signal, the preceding sample and the [early return](https://github.com/jorgescu/drum-interlock-lab/blob/decae3249d2edd6b475e0a29500820ad909d7a15/core/controller.c#L50). The [golden record](https://github.com/jorgescu/drum-interlock-lab/blob/decae3249d2edd6b475e0a29500820ad909d7a15/fixtures/open_door.json) agrees with the worker. Geometry has no influence on the transition.

## C · The agent was wrong

[Open Agent](https://jorgescu.github.io/work/geometry-lab/?case=agent). A deterministic proposer moves the carriage 3 mm right. Its 1 mm gap fails. The visible rejected state is never installed in the accepted slot. Revision uses measured right gap minus minimum, 1 − 2 = −1 mm, producing left/right gaps of 3 and 5. Select Revision and replay. Inspect the [eight receipts](../../evidence/ledger.json) and [authority checks](../../web/agent.mjs). This does not measure a language model.

## D · The numerical boundary

[Open Boundary](https://jorgescu.github.io/work/geometry-lab/?case=boundary). The frame width of 48.00002 produces a nominal 0.00001 mm gap. At ε = 0.0001 the decision is inconclusive. Change ε to 0.000001. The independent positive separation disagrees with the intersection report outside the requested guard band. The result becomes numerical failure. Changing the tolerance changes the digest. The matching Runout record belongs only to the baseline. Use 48, 46 and 56 to compare exact contact, penetration and separation. See [the adapter](../../scripts/compare.py), [input OBJ files](../../evidence/pairs.json) and [the predicate](../../web/compute.mjs).
