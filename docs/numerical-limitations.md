# Read the margins

For each wall independently, the expected gap is (w − span)/2 ± x. The measured value comes from opposing X extrema of exported vertices. This gap is signed in the chosen direction. A negative value does not estimate minimum translation depth. The oracle applies to these aligned support faces and the reservoir extrema only.

[decision](../web/compute.mjs) checks finite values and agreement to 1.01×10⁻⁶ mm for two six-decimal OBJ coordinates. Within ε of contact or the requirement, the result is inconclusive. Outside those bands the four-decimal clearance text must agree to 5.2×10⁻⁵ mm and intersection classification must agree with the sign. Disagreement gives numerical failure. Overall precedence is numerical failure, invalid, inconclusive, unsupported, valid. Unknown templates and malformed input reject the request. Inconclusive has no permission to commit.

Forma uses a scale-dependent contact epsilon capped at 10⁻⁵ model units. At width 48.00002, the nominal gap falls slightly below 10⁻⁵ in binary64. Runout reports a separated pair with no penetration. It also has a separate flush-contact convenience threshold. See [raw measurements](../web/runout.json). No equivalence of predicates follows from equal printed distances.

[mesh.mjs](../web/mesh.mjs) derives oriented incidence, vertex-connected components, face area normals, bounding box and signed tetrahedral volume. A double-area norm below 10⁻¹⁰ flags a degenerate face. A closed edge count cannot exclude self-intersection, pinched vertices or overlapping solids. Volumes are per part and cannot be summed as a union. CSG can fail or repair ambiguous input. Errors reject the calculation.

For an inscribed regular n-gon of radius r, maximum radial chord error is r(1 − cos(π/n)). At r = 13 and n = 32 this is about 0.0626 mm. Bore tests use polygonal area, not πr². An exact comparison on a faceted surface cannot remove this discrepancy.

Section contours are half-open intersections of displayed OBJ edges with a fixed horizontal plane, separate from Forma's query on that plane. Vertex hits and faces with multiple crossings flag ambiguity for the selected part. Dashed reference lines use the reference snapshot and its own Z. Numerical summaries are upstream loop/area outputs. There is no arbitrary-plane mesh surgery, material-deviation field, global mesh repair or manufacturing guarantee.
