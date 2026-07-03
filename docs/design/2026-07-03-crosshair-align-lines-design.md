# Design: crosshair (align) lines for a selected sheared cell

**Date:** 2026-07-03
**Status:** Implemented. Based on inspecting icograms' live
`workingArea2CreateAlignLinesRect` + `Figure2DHandler.getAlignLines` and the
rendered `<line>` elements.

## 1. What icograms draws (verified)

When "Display Align Lines" is on and an element is selected, icograms draws long
guide lines through the element **center**. The directions come from the
handler's `getAlignLines()`. For a generic 2D figure (`Figure2DHandler`, the
analog of an arbitrary drawn cell):

```js
getAlignLines(){ return figure.transform
  ? [{x:0,y:0, dirs:["V","LW","RW"]}]   // sheared → vertical + both iso diagonals
  : [{x:0,y:0, dirs:["V","H"]}]; }       // unsheared → vertical + horizontal
```

Line geometry (from `workingArea2CreateAlignLinesRect`, relative to center, half
length `n = max(canvasW, canvasH) * 4`):

| dir | from | to | slope | meaning |
|-----|------|----|-------|---------|
| `V`  | `(0, -n)`   | `(0, n)`    | vertical | vertical axis |
| `H`  | `(-n, 0)`   | `(n, 0)`    | 0        | horizontal axis |
| `LW` | `(-n, n/2)` | `(n, -n/2)` | **-0.5** (-26.565°) | left-wall iso axis |
| `RW` | `(-n, -n/2)`| `(n, n/2)`  | **+0.5** (+26.565°) | right-wall iso axis |

Styling (verified from the rendered lines + CSS):

- `V`/`H` (class `svg-align-line-VH`): stroke **cyan `rgb(51,255,255)`**
- `LW`/`RW` (class `svg-align-line`): stroke **magenta `rgb(255,51,255)`**
- both: `opacity: 0.8`, `stroke-width: 0.6px` (× zoom), `fill:none`,
  `pointer-events:none`, no dash.

## 2. Plugin behavior

**Goal scope:** the crosshair for a **sheared** cell. So when a selected cell has
an `isoTransform` state, draw three long lines through its center:
**V (cyan) + LW (magenta, slope -0.5) + RW (magenta, slope +0.5)**, matching
icograms. Non-sheared cells get no crosshair (icograms' `V`+`H` case is out of
scope for this goal).

## 3. Implementation

- **Core (pure, tested)** `src/iso/crosshair.js`:
  - `crosshairLines(cx, cy, halfLen)` → `[{axis,x1,y1,x2,y2}]` for V/LW/RW using
    the exact icograms formula above.
  - `crosshairAxesFor(style)` → `['V','LW','RW']` when sheared, else `null`.
  - `CROSSHAIR_COLORS` = `{ V:'#33ffff', LW:'#ff33ff', RW:'#ff33ff' }`.
- **Glue** `src/iso/install-crosshair.js` `installCrosshair(mx, graph)`:
  - Appends one `<g>` overlay to the root SVG (screen coords, untransformed).
  - Rebuilds it on selection change, view scale/translate, and model change so
    the lines follow the cell as it moves/zooms.
  - For each selected sheared cell: center = `state.getCenterX/Y()` (screen
    coords), `halfLen = max(container.w, container.h) * 4`, draw the 3 lines with
    the icograms colors, `opacity 0.8`, `pointer-events:none`.
- Wired into both `isometric-plugin.js` (drawio) and `demo.js` (mxGraph).

## 4. Non-goals

Unsheared `V`+`H` crosshair; snapping other cells to these lines (they are visual
guides only, matching the goal).
