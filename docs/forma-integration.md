# Upstream audit

[wrong-nebula/forma, revision 5cecae8](https://github.com/wrong-nebula/forma/tree/5cecae80d791c63d0e9524996b51a3183d6f472c) declares workspace and JS package version 0.4.5. The tracked WASM is 1,286,891 bytes. [forma.mjs](../web/forma.mjs) checks its SHA-256 before instantiation. We consume this exact artifact without a registry dependency. Native rebuilds are tested separately and byte equivalence to the tracked WASM has not been established.

| Upstream location | Finding and usage |
|---|---|
| crates/forma-core/src/mesh.rs, scene.rs | PolyMesh stores vertices, indexed polygon faces, material/lineage information and computed adjacency. The scene maintains names and transactions. Our IDs are recipe labels, independent of transient face indices. |
| crates/forma-lang/src/pipeline.rs | Forma-Pipe binds expressions to names and chains operations. The workbench uses boxes, cylinders, pipes, rotation, move and repeated cuts. Evaluation selects Pipe, strict manifold mode and explicit mm. The default unit would be metres. |
| crates/forma-core/src/boolean.rs | Normalization, localized triangle BVHs, fragment classification and repair/retry. A plane epsilon of 1e−7 appears in normalized processing. Tests use independent volumes for add, intersect and cut. Degenerate and near-coplanar inputs remain risky. |
| crates/forma-core/src/spatial.rs | clearance reports intersection or a surface distance and rounded witnesses. section reports XY loops and area at Z. Advisory scene lint can flag intentional contacts. |
| crates/forma-core/src/import.rs, export.rs, units.rs | OBJ, GLB and STL import exist upstream. GLB has axis/unit conversion. This UI exports only mm-by-contract OBJ and dimensioned SVG. STEP uses planar faceted faces. Sampled curves, including NURBS-based inputs, do not establish an analytic solid B-rep or exact curved STEP surfaces. |
| crates/forma-wasm/src/lib.rs | Rust cdylib with raw memory and session ABI. Buffers are copied before the next call, allocations freed in finally and sessions closed at scope exit. Native WASM checkpoint and rollback are exercised in tests. History in the UI is independently regenerated. |
| bin/forma.mjs, bin/forma-mcp.mjs, crates/forma-mcp | Upstream JS CLI and MCP smoke tests run from source. MCP exposes eval, inspect, tx and export. Application tools do not expose these unbounded calls. No browser MCP endpoint, HTTP server or Blender dependency. |

Cargo.lock records dependency versions and checksums. See [declared crate licenses](../evidence/forma-licenses.json). No claims about availability of the optional forma-3d package on a public registry are needed. The upstream smoke suite runs the checked-out package. See [verification](verification.md).
