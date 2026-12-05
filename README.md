# Geometry Lab — Inspectable Geometric Computation

[Open the workbench](https://jorgescu.github.io/work/geometry-lab/) · [Inject a door fault](https://jorgescu.github.io/work/geometry-lab/?case=drum) · [CI](https://github.com/jorgescu/geometry-lab/actions/workflows/geometry.yml)

A 48 mm carriage sits between two walls. Narrow the frame by 5 mm. It still fits, yet both clearances fall below the requirement. Which part moved? Select **Compare**, open **Relationships** and check the model, exported mesh, Forma reply and matching Runout measurement. **Replay & verify** regenerates the branch.

![Motor mount from the running workbench](https://jorgescu.github.io/work/geometry-lab/preview.png)

Eleven bounded templates run the pinned Rust Forma kernel in a browser worker. Drill a different bore, rotate a PCB, omit a component, cut a horizontal section or inspect a rejected proposal. Export one part as OBJ or SVG, or the session as evidence JSON. All geometry and simulation computation stays on the device. Runout and Meep results are recorded measurements, shown against a matching state digest. The Reed-8 example replays an actual instruction trace.

## Run locally

With Node 24.22.3, Python 3.12 and a modern browser, from this checkout:

```sh
python scripts/prepare.py
node --test tests/core.mjs
python -m http.server 8000 -d web
```

Open [localhost](http://localhost:8000/). Preparation downloads pinned public dependencies once. No npm, database, GPU, model key or account is required. Check an exported report with `node scripts/replay.mjs geometry.json`.

- [Four investigations](docs/case-studies/README.md)
- [Architecture](docs/architecture.md) · [Model](docs/geometry-model.md) · [Trace](docs/trace-model.md)
- [Forma audit](docs/forma-integration.md) · [Numerical limits](docs/numerical-limitations.md)
- [Cross-project evidence](docs/interoperability.md) · [Tests](docs/verification.md) · [Timings](docs/benchmarks.md)
- [Deployment](docs/deployment.md) · [Licensing](docs/licensing.md)

The fit verdict covers two pairs and basic mesh invariants. The simulation has no hardware connection. Neither the verdict nor a blueprint certifies an assembly.

Copyright © 2026 Jorge. Original Geometry Lab software is offered under [GPL-3.0-or-later](LICENSE) without warranty. Other repositories keep their own terms.
