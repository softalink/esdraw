# Design: 2.5D Isometric Shear for draw.io

**Date:** 2026-07-03
**Status:** Implemented (v1 design; superseded in movement by the icograms-alignment revision).

## 1. Goal

Add a 2.5D isometric capability to draw.io:

1. Right-click any cell to get four commands: **Shear Left**, **Shear Right**, **Shear Clockwise**, **Shear Counterclockwise**.
2. Applying a shear turns the flat cell into a 2.5D isometric (parallelogram) shape.
3. Once a cell is sheared, **moving it follows the shear axes**, not the cartesian x/y axes.

## 2. Integration approach

Ship as a **draw.io plugin** (client-side JS loaded via `Draw.loadPlugin`). The plugin:

- adds the four right-click menu actions,
- renders the shear as an SVG skew transform on the cell's shape (shape-agnostic — works for any cell),
- overrides the move handler so drag deltas map onto the sheared axes.

**Why not fork drawio:** vendoring the full drawio + mxGraph source produces a large, hard-to-maintain repo. A plugin is small, upstream-friendly, and literally "adds capability to draw.io."

**Testability problem & resolution:** a drawio plugin needs the drawio app to run, which we do not want to vendor. So the *logic* is split out:

- **`src/iso/geometry.js`** — pure, framework-free functions (shear state on a style string, shear matrix, unit axis vectors, delta remap). This is where the real logic and unit-test coverage live.
- **draw.io plugin adapter** (`src/isometric-plugin.js`, bundled to `dist/esdraw-isometric.js`) — thin wiring to drawio's `EditorUi` APIs, reusing the core.
- **mxGraph demo harness** (`dev/index.html`) — wires the same core onto a raw [mxGraph] page (the library drawio is built on) so the feature is runnable and E2E-testable without vendoring the whole drawio app.

## 3. Shear model (geometry)

State is stored on the cell **style string** as two keys (degrees):

- `isoSkewX` — horizontal shear angle, adjusted by **Shear Left / Shear Right**
- `isoSkewY` — vertical shear angle, adjusted by **Shear Clockwise / Counterclockwise**

Constants: `STEP = 30°` (isometric), `CLAMP = ±60°`. A cell is "sheared" iff either value ≠ 0.

Operations (each press steps by `STEP`, clamped; signs chosen so the visual matches the label and pinned by unit tests):

| Menu command          | Effect                    |
|-----------------------|---------------------------|
| Shear Left            | `isoSkewX -= STEP`        |
| Shear Right           | `isoSkewX += STEP`        |
| Shear Clockwise       | `isoSkewY += STEP`        |
| Shear Counterclockwise| `isoSkewY -= STEP`        |

Opposite commands cancel; this makes the operations reversible and composable (e.g. Left+CW gives a corner/"box-face" isometric look).

**Shear matrix** (SVG coords, y-down), `sx=tan(isoSkewX)`, `sy=tan(isoSkewY)`:

```
M = | 1   sx |
    | sy  1  |
```

**Rendering:** apply `translate(bx,by) matrix(1, sy, sx, 1, 0, 0) translate(-bx,-by)` to the shape's SVG group, where `(bx,by)` is the cell bounds' top-left. Shape-agnostic; the axis-aligned selection box is a known v1 limitation (documented).

## 4. Movement along shear axes

The two sheared edge directions (unit vectors) are:

```
û = normalize( (1,  sy) )   // sheared "width" axis  (from local +x)
v̂ = normalize( (sx, 1 ) )   // sheared "height" axis (from local +y)
```

When a sheared cell is dragged, the pointer delta `(dx, dy)` is remapped:

```
remap(dx, dy) = dx·û + dy·v̂
```

So a horizontal drag slides the cell along its sheared width edge, and a vertical drag slides it along its sheared height edge — i.e. **movement follows the shear axes, not x/y**. Non-sheared cells are unaffected. Mixed selections (sheared + not, or differing shears) fall back to cartesian movement in v1.

Wiring: hook `mxGraphHandler` so both the live drag preview and the committed `moveCells` use the same remapped delta (kept consistent).

## 5. Repo structure

```
esdraw/
├── README.md                # what it is, install into draw.io, run the demo
├── LICENSE                  # MIT
├── package.json             # scripts: test, build, dev; devDeps: esbuild, mxgraph, @playwright/test
├── .gitignore
├── src/
│   ├── isometric-plugin.js  # Draw.loadPlugin adapter (bundled to dist/)
│   ├── constants.js         # STEP, CLAMP, STYLE_KEYS
│   └── iso/
│       ├── geometry.js      # pure: style get/set, matrix, axes, remapDelta  (unit tested)
│       ├── shear.js         # applyShear(style, direction) → new style
│       ├── rendering.js     # SVG skew transform helper (shape-agnostic)
│       ├── movement.js      # mxGraphHandler remap wiring
│       └── menu.js          # menu items + actions
├── dev/
│   ├── index.html           # mxGraph demo harness loading the core
│   └── README.md            # how to run locally
├── test/
│   ├── geometry.test.js     # node --test
│   ├── shear.test.js
│   └── movement.test.js
├── e2e/
│   └── isometric.spec.js    # Playwright: menu → shear → move-along-axes
└── docs/design/2026-07-03-drawio-isometric-shear-design.md
```

## 6. Testing

- **Unit** (`node --test`): geometry (matrix, axes, remap, clamping), shear state transitions, style parse/serialize. Target ≥80% of core logic.
- **Integration**: rendering transform string for representative shears; movement remap end-to-end through the shear helpers.
- **E2E** (Playwright, best-effort in this env): load `dev/index.html`, right-click → Shear Right, assert the shape gets a skew transform, drag and assert motion follows the sheared axis. If mxGraph assets can't load headless, the E2E is documented as run-locally.

## 7. Non-goals (v1, YAGNI)

- Skewing the selection outline / resize handles to match the visual (bounding box stays axis-aligned).
- True isometric projection (skew + 0.866 vertical scale + rotation). We honor the literal "shear" request; projection can be layered later.
- Auto-snapping to an isometric grid. Movement follows the shear axes but is continuous.

## 8. Key assumptions (revisit with user)

1. Integration = draw.io plugin (not a fork). 
2. Left/Right ↔ X shear, CW/CCW ↔ Y shear, `STEP=30°`, presses accumulate & opposites cancel.
3. "Move along shear axes" = remap drag delta through the `(û, v̂)` basis (horizontal drag → width axis, vertical drag → height axis).
