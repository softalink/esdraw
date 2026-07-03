# Design: shearing labels, standalone lines, and connectors

**Date:** 2026-07-03
**Status:** Implemented (revised after manual testing in real draw.io v30.2.7).

## Problems found in the real draw.io app

1. **Labels didn't shear.** `mxText` overrides `redraw`, so patching only
   `mxShape.prototype.redraw` never touched labels.
2. **A standalone (horizontal) line couldn't be sheared.** The edge code only
   inherited a shear from its endpoints and ignored the edge's own state.
3. **Connector ends were far off the cells' connection points.** An edge was
   sheared as one node about its own center; two cells are each sheared about
   *their own* centers, so the edge ends could never line up (proven: a single
   pivot can match at most one endpoint).

## Fixes

### Labels (vertices)
`installRendering` now also patches `mxText.prototype.redraw`, applying the same
node shear (about the **cell center**, via `resolveNodeKey` reading the cell
state's style). Vertex and label get the identical transform, so text shears
with the cell and keeps its position.

### Edges — transform points, not the node
Edges no longer get a node transform. Instead their **points** are transformed
before drawing (`transformEdgePoints`, pure/tested), reading `state.absolutePoints`:

- **Each endpoint follows the shear of the cell it connects to**, about that
  cell's center (`shearPoint`). Because a cell's visible sheared perimeter is
  `shear(perimeter about cell center)`, the endpoint lands exactly on it — the
  ends stay attached (fixes #3), and this works even when the two ends have
  different shears.
- **An edge with its own `isoTransform`** (a directly-sheared/standalone line)
  shears **all** its points about the edge center (fixes #2).
- Interior waypoints follow a shared endpoint shear about the edge center.
- No shear → points restored to `state.absolutePoints` (clean un-shear).

Because a pure terminal *style* change doesn't re-render connected edges,
`shearSelection` still force-redraws them.

### Container / List children
A cell renders with the shear of the **nearest sheared cell in its ancestry**
(itself, or a container/list parent), pivoted about **that ancestor's center**
(`resolveEffectiveShear` walks the model parent chain). So a container's children
shear as one unit with the container (all share the container's pivot). A child's
own shear takes precedence over an ancestor's. Because a parent style change does
not re-render its children, `shearSelection` force-redraws the whole subtree
(alongside connected edges).

### Shear matrices
`geometry.js` exposes `transformMatrix(key)` and `shearPoint(x,y,key,cx,cy)`
matching the render transforms: LV/RV = `skewY(±26.565°)` (`tan=0.5`), LH/RH =
`scale(1.4142,0.7071) rotate(±45°)`.

## Verified

In real draw.io and the mxGraph demo: labels shear with their cell (label
transform == vertex transform); a standalone line shears; connector endpoints
attach to the sheared perimeters and return exactly on un-shear.
