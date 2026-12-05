# Static deployment

The Pages workflow in [jorgescu.github.io](https://github.com/jorgescu/jorgescu.github.io) pins a checkout of this project. After the portfolio identity and other project transformations, stage.py copies plain public ES modules, fixtures, HTML, CSS and LICENSE and checks the separately maintained scenario worker. It skips the private cache. No existing release artifact is replaced. Relative imports resolve below /work/geometry-lab/.

A modern browser needs WebAssembly, module workers, Canvas 2D, Web Crypto, a secure origin and CORS access to raw.githubusercontent.com. The site is anonymous. The browser verifies the kernel and Drum downloads before use. A manually supplied Forma file must pass the same check. On loopback, prepare.py fills the local cache in web first. The server should serve .mjs with a JavaScript MIME type. Opening index.html via file:// is unsupported.

CI archives the checked source, per-file digests, browser observations, the normalized cavity record and SHA256SUMS. Only the designated 1.0.0 commit on main can auto-publish that version after the prerequisite jobs. The release is source-only. Source tags and Pages deployments have separate evidence.
