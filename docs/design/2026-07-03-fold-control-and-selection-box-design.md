# Design: shear the fold control and the selection bounding box

**Date:** 2026-07-03
**Status:** Implemented.

## Problem

For a sheared List/Container, the **collapse/expand (fold) control** stayed at
the original top-left corner instead of on the sheared header, and the
**selection outline + resize handles** stayed an axis-aligned rectangle. Both are
drawn from the cell's original (un-sheared) bounds in mxGraph overlay layers, so
the shape's node transform never reached them.

## Fix

Both are extra patches in `installRendering`, reusing `resolveEffectiveShear`
(nearest sheared ancestor about that ancestor's center) via `transformForState`:

- **Fold control** — patch `mxCellRenderer.prototype.redrawControl`: after the
  original positions `state.control`, apply the cell's effective shear to
  `state.control.node`, so the fold icon shears and sits on the sheared header.
- **Selection box + handles** — patch `mxVertexHandler.prototype.redraw`: after
  the original lays out the handles, apply the effective shear to the handler's
  `selectionBorder`, each of its `sizers`, and the `rotationShape`. The outline
  becomes a parallelogram matching the shape and the handles sit on its corners.

A shared `setNodeShear(node, transform)` sets/clears the transform (and the
`data-iso-shear` marker) without clobbering a transform we never added. The extra
classes (`mxCellRenderer`, `mxVertexHandler`) are passed to `installRendering`
from both the plugin (globals) and the demo (factory namespace).

### Resize along the sheared axes
mxGraph feeds the (rotation-corrected) pointer delta to
`mxVertexHandler.union(bounds, dx, dy, ...)` to compute the new bounds. Patch
`union` to map that delta back through the **inverse shear** (`unshearDelta`,
which is exact since our matrices have det 1) before the original runs, so a
sheared shape resizes along its sheared axes. This mirrors how mxGraph already
un-rotates the delta for rotated shapes. Unsheared cells pass through unchanged.

Verified in the mxGraph demo: dragging the SE handle of an `LV` cell by screen
(60, 20) changes the geometry by exactly (dW 60, dH −10) = `unshearDelta(60,20)`,
versus (60, 20) cartesian for an unsheared cell.

**Resize in place (LH/RH feel).** Shearing about the (moving) center means a
resize translates the whole sheared shape by `(I−M)·Δcenter`, so the corner the
resize keeps fixed appears to drift/slide — large for the `LH`/`RH` scale+rotate
states. After `union` computes the new bounds, add `centerShiftCompensation` =
`(M−I)·Δcenter` to the geometry position, which cancels that uniform drift so the
shape resizes in place (the fixed corner stays put, the dragged corner tracks the
pointer). Verified: dragging an `LH` diamond's right corner right by 80 keeps its
left edge fixed and extends the right by 80.

Also, the handler shear is applied in `redrawHandles` (not just `redraw`), since
mxGraph refreshes the handles via `redrawHandles` after a resize — so the
selection stays a sheared diamond/parallelogram after resizing.

## Verified

Real draw.io: the fold `[-]` sits on the sheared header, and selecting a sheared
container shows a sheared parallelogram outline with handles on its corners. The
mxGraph demo shears the selection border of a selected sheared cell with no
errors.
