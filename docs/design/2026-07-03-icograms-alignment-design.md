# Design: Align the isometric shear plugin with icograms.com/designer

**Date:** 2026-07-03
**Status:** Implemented. Revises the v1 design after inspecting the live icograms designer.

## 1. What icograms actually does (verified from its live code + UI)

Inspected `icograms.com/designer` directly: read the global transform functions
and drove the transform buttons on a placed figure.

### The four commands → transform keys

The toolbar buttons (`#properties-btn-transform-*`) map exactly:

| Menu label (button title) | Key | Applied to the element's transform |
|---|---|---|
| **Shear Left** | `LV` | `skewY(+26.56505)` |
| **Shear Right** | `RV` | `skewY(-26.56505)` |
| **Shear Clockwise** | `LH` | `scale(1.4142, 0.7071) rotate(+45)` |
| **Shear Counterclockwise** | `RH` | `scale(1.4142, 0.7071) rotate(-45)` |
| **No Shear** | `normal` | (removes the shear component) |

Verified by clicking each button on a placed figure `<g>` and reading the result:

```
none      -> translate(352,296) rotate(0)
Left  LV  -> translate(352,296) skewY(+26.56505) rotate(0)
Right RV  -> translate(352,296) skewY(-26.56505) rotate(0)
CW    LH  -> translate(352,296) scale(1.4142, 0.7071) rotate(+45) rotate(0)
CCW   RH  -> translate(352,296) scale(1.4142, 0.7071) rotate(-45) rotate(0)
```

Key facts:

1. **Angle is 26.56505°** (`atan(0.5)`, `tan = 0.5`) — the 2:1 isometric ratio,
   **not** 30°.
2. **The four are absolute, mutually-exclusive states**, not accumulating steps.
   Clicking Right after Left yields Right (not "cancel back to 0"). A separate
   **No Shear** resets to identity.
3. Left/Right (`LV`/`RV`) are pure vertical shears (`skewY`) — the left/right
   isometric walls.
4. Clockwise/Counterclockwise (`LH`/`RH`) are `scale(√2, 1/√2) rotate(±45)` —
   the horizontal top-face projection (a flat square becomes a 2:1 diamond).
5. The shear composes with the element's own `rotate` (they are independent).

Icograms' `transformsSVG` template pivots at the shape **center**
(`translate({cw},{ch}) … translate(-{cw},-{ch})`, `cw = w/2`, `ch = h/2`).

### Movement of a sheared shape

Verified by dragging a `skewY`-sheared figure horizontally by 120px with grid
off: its `translate` went `(352,296) → (472,296)` — **dx=120, dy=0**.

**Icograms moves a sheared shape in plain world x/y, exactly like an unsheared
shape.** The "isometric movement" feel comes from an optional *global* isometric
**snap grid** (Grid 8/4/2 docking), not from each shape's own shear axes.

## 2. Revised plugin model

### Shear state

Replace the v1 accumulating `isoSkewX` / `isoSkewY` (30°) with a single discrete
style key `isoTransform` ∈ `{LV, RV, LH, RH}` (absent = none).

Commands (map menu direction → key), each **sets** the state absolutely:

- Shear Left → `LV`, Shear Right → `RV`, Shear Clockwise → `LH`,
  Shear Counterclockwise → `RH`, plus **No Shear** → clears it.

### Rendering

Apply the icograms matrix for the state, pivoted at the cell **center** (keeps
the cell in place and matches icograms' center template). The 2×2 matrices,
derived from the icograms primitives (`tan 26.56505° = 0.5`):

| Key | a | b | c | d |
|-----|---|---|---|---|
| LV  | 1 | 0.5  | 0  | 1   |
| RV  | 1 | -0.5 | 0  | 1   |
| LH  | 1 | 0.5  | -1 | 0.5 |
| RH  | 1 | -0.5 | 1  | 0.5 |

(SVG `matrix(a,b,c,d,e,f)`: `x' = a·x + c·y + e`, `y' = b·x + d·y + f`.)
`LH`/`RH` are computed as `Scale(1.4142,0.7071) · Rotate(±45°)` and unit-tested to
equal the table above.

### Movement — matches icograms

Sheared cells move in **normal cartesian x/y**, like any cell. The v1 per-shape
"move along shear axes" remap is **removed** (`movement.js`, `install-movement.js`
and their `mxGraphHandler.getDelta` patch). Git history retains the v1 behavior
if it is ever wanted back. We do **not** build a global isometric snap-grid in
this pass (out of scope; draw.io already provides its own grid).

## 3. Non-goals (unchanged)

Axis-aligned selection handles; per-shape axis movement; true 3D. The scale in
`LH`/`RH` deliberately resizes the shape into the 2:1 diamond, matching icograms.
