# Which observation explains a decision?

```mermaid
flowchart TD
  Input["Validated template"] --> Kernel["Forma worker"]
  Kernel --> Parts["Named OBJ meshes"]
  Parts --> Tests["Topology and fit"]
  Input --> Tests
  Tests --> State["Hashed snapshot"]
  State --> View["Spatial inspector"]
  Frames["Independent runtime frames"] --> View
  State --> Report["Replayable evidence"]
  Frames --> Report
```

In [web](../web), model.mjs builds finite recipes, forma.mjs owns WASM calls, mesh.mjs computes indexed invariants and section segments, and compute.mjs owns the observations, correlation hashes and comparisons. agent.mjs evaluates candidates through the same verifier. worker.mjs runs these in a separate thread. There is no user-script input.

app.mjs owns the session tree and observation cursor. runtime.mjs consumes independent frames. view.mjs uses an orthographic software depth buffer with face normals, component picking and edges. It triangulates polygon fans for drawing. X-ray shows neighboring wires. Build reveals prefixes of already calculated operations. Frame selection never changes commanded outputs or fit. Six tabs expose overview, components, pairs, operations, numerical methods and evidence independently of the camera.

Main requests carry a generation number. Superseding a pending calculation terminates its worker. Section responses are discarded on cursor changes. A 30 s timeout handles stalls. A separate Drum worker returns scenario JSON, with late responses ignored. Workbench history stays in memory for one template, up to 32 snapshots. Browser memory and GC pauses depend on screen size and history.
