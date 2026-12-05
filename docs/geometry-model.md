# Model and scope

All lengths are millimetres in a right-handed XYZ frame, Z up. [model.mjs](../web/model.mjs) is the complete recipe book. A named part is one assignment with an atomic chain of primitives, CSG and transforms. Pipe subexpressions have no independent snapshot. The independent session per edit also prevents stale named parts surviving a removal.

Mount, bracket, bearing, PCB, case and vent share a drilled plate and two walls. The inner faces are at ±w/2. Carriage width is 48. The PCB presents 48 or 32 depending on the quarter-turn. The drum reservoir presents 42. The required signed lateral gap is 2, or zero for the contact experiment. Depth and height overlap in these fixtures. The fit check says nothing about fasteners, retention, load paths, clearances elsewhere or the function of an omitted part. A shape can clear the walls and still be useless.

w ranges from 40 to 76, x from −12 to 12, t from 2 to 7 and r from 8 to 16. Hole diameter ranges from 2 to 7. The selector can omit one unprotected mechanical part per state. Restore it before omitting another. Hiding only affects the view. Drum and Reed dimensions are illustrative. Only the topological checks apply to Reed and field cases. Their physical boundaries or logic are assessed independently.

The door opening rotates the rendered ring 90 degrees around a schematic hinge. Fit checks, OBJ, blueprint and sections stay in the authored pose. The model contains no angular sensor, fluid dynamics, live device, latch mechanics or electrical circuit.
