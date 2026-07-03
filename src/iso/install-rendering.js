// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Monkeypatch mxGraph so sheared cells render isometrically:
//  - vertices and their labels get an SVG skew about the cell center;
//  - edges have their POINTS transformed so their ends stay attached to the
//    sheared cells they connect (and a directly-sheared line shears in place).
// Works with whatever mxGraph namespace it is handed (drawio globals or the
// mxgraph npm factory output), so both adapters share this code.

import { shearTransformAboutCenter } from './rendering.js';
import { transformEdgePoints } from './edge-shear.js';
import { getTransform, unshearDelta, centerShiftCompensation } from './geometry.js';
import { STYLE_KEY } from '../constants.js';

const ISO_FLAG = 'data-iso-shear';

const styleKeyOf = (styleMap) => (styleMap != null ? styleMap[STYLE_KEY] || null : null);

const boundsCenter = (b) =>
  b != null ? { key: null, cx: b.x + b.width / 2, cy: b.y + b.height / 2 } : null;

/**
 * The shear a vertex/label node should render with: the nearest sheared cell in
 * its ancestry (itself, or a container/list parent), plus that ancestor's
 * center. This makes a container's children shear as one unit with the
 * container. Returns null when nothing in the ancestry is sheared.
 *
 * @param {object} shape mxShape (vertex or label)
 * @returns {{key:string, cx:number, cy:number}|null}
 */
export function resolveEffectiveShear(shape) {
  const state = shape.state;
  // No full state/view: fall back to the shape's own style + bounds center.
  if (state == null || state.view == null || state.cell == null) {
    const key = styleKeyOf(shape.style);
    if (!key) return null;
    const c = boundsCenter(shape.bounds);
    return c != null ? { key, cx: c.cx, cy: c.cy } : null;
  }

  const view = state.view;
  const model = view.graph.getModel();
  let cell = state.cell;
  while (cell != null) {
    const key = getTransform(model.getStyle(cell) || '');
    if (key) {
      const cs = cell === state.cell ? state : view.getState(cell);
      if (cs == null) return null;
      return { key, cx: cs.getCenterX(), cy: cs.getCenterY() };
    }
    cell = model.getParent(cell);
  }
  return null;
}

// Set or clear our shear transform on a node, without clobbering a transform we
// never added.
function setNodeShear(node, transform) {
  if (node == null || node.setAttribute == null) return;
  if (transform != null) {
    node.setAttribute('transform', transform);
    node.setAttribute(ISO_FLAG, '1');
  } else if (node.getAttribute(ISO_FLAG) === '1') {
    node.removeAttribute('transform');
    node.removeAttribute(ISO_FLAG);
  }
}

// The effective shear transform string for a cell state (nearest sheared
// ancestor about that ancestor's center), or null.
function transformForState(state) {
  const eff = state != null ? resolveEffectiveShear({ state }) : null;
  return eff != null ? shearTransformAboutCenter(eff.key, eff.cx, eff.cy) : null;
}

// The effective shear state key for a cell state, or null.
function keyForState(state) {
  const eff = state != null ? resolveEffectiveShear({ state }) : null;
  return eff != null ? eff.key : null;
}

function applyNodeShear(shape) {
  const node = shape.node;
  if (node == null || node.setAttribute == null) return;
  const state = shape.state;
  if (state != null && state.cell != null && state.cell.edge) return; // edges via points

  const eff = resolveEffectiveShear(shape);
  setNodeShear(node, eff != null ? shearTransformAboutCenter(eff.key, eff.cx, eff.cy) : null);
}

const centerOf = (state) => ({ x: state.getCenterX(), y: state.getCenterY() });

/**
 * The shear spec for an edge (own key + per-terminal keys/centers), or null when
 * the edge has no shear to apply.
 */
export function buildEdgeSpec(shape) {
  const state = shape.state;
  if (state == null || state.cell == null || !state.cell.edge) return null;

  const ownKey = styleKeyOf(state.style);
  const src = state.getVisibleTerminalState ? state.getVisibleTerminalState(true) : null;
  const trg = state.getVisibleTerminalState ? state.getVisibleTerminalState(false) : null;
  const sourceKey = src != null ? styleKeyOf(src.style) : null;
  const targetKey = trg != null ? styleKeyOf(trg.style) : null;
  if (!ownKey && !sourceKey && !targetKey) return null;

  return {
    ownKey,
    sourceKey,
    sourceCenter: src != null ? centerOf(src) : undefined,
    targetKey,
    targetCenter: trg != null ? centerOf(trg) : undefined,
    edgeCenter: centerOf(state),
  };
}

function applyEdgeShear(shape) {
  const state = shape.state;
  if (state == null || state.cell == null || !state.cell.edge) return;
  const pts = state.absolutePoints;
  if (pts == null || pts.length === 0) return;

  const spec = buildEdgeSpec(shape);
  if (spec == null) {
    shape.points = pts; // restore canonical points (e.g. after un-shear)
    return;
  }
  const moved = transformEdgePoints(pts.map((p) => ({ x: p.x, y: p.y })), spec);
  shape.points = moved.map((p, i) => {
    const c = pts[i].clone();
    c.x = p.x;
    c.y = p.y;
    return c;
  });
}

/**
 * Install the rendering hooks. Idempotent.
 * @param {object} mx mxGraph namespace (must expose mxShape; ideally mxText too)
 */
export function installRendering(mx) {
  const shapeProto = mx.mxShape.prototype;
  if (!shapeProto.hasOwnProperty('__isoShapeRedraw')) {
    const originalRedraw = shapeProto.redraw;
    shapeProto.redraw = function () {
      applyEdgeShear(this); // edges: transform points BEFORE drawing
      originalRedraw.apply(this, arguments);
      applyNodeShear(this); // vertices: node transform AFTER (no-op for edges)
    };
    shapeProto.__isoShapeRedraw = true;
  }

  // mxText overrides redraw, so patch it too so labels shear with their cell.
  if (mx.mxText != null) {
    const textProto = mx.mxText.prototype;
    if (!textProto.hasOwnProperty('__isoTextRedraw')) {
      const originalTextRedraw = textProto.redraw;
      textProto.redraw = function () {
        originalTextRedraw.apply(this, arguments);
        applyNodeShear(this);
      };
      textProto.__isoTextRedraw = true;
    }
  }

  // Fold (collapse/expand) control: shear it with the cell so it stays on the
  // sheared header instead of the original corner.
  if (mx.mxCellRenderer != null) {
    const rendererProto = mx.mxCellRenderer.prototype;
    if (rendererProto.redrawControl != null && !rendererProto.hasOwnProperty('__isoControl')) {
      const originalRedrawControl = rendererProto.redrawControl;
      rendererProto.redrawControl = function (state) {
        originalRedrawControl.apply(this, arguments);
        if (state != null && state.control != null) {
          setNodeShear(state.control.node, transformForState(state));
        }
      };
      rendererProto.__isoControl = true;
    }
  }

  // Selection outline + resize handles: shear them so the bounding box matches
  // the sheared shape instead of staying an axis-aligned rectangle. Hook
  // redrawHandles (which redraw calls, and which also runs on its own after a
  // resize) so the shear is re-applied every time the handles move.
  if (mx.mxVertexHandler != null) {
    const handlerProto = mx.mxVertexHandler.prototype;
    if (handlerProto.redrawHandles != null && !handlerProto.hasOwnProperty('__isoHandler')) {
      const originalRedrawHandles = handlerProto.redrawHandles;
      handlerProto.redrawHandles = function () {
        originalRedrawHandles.apply(this, arguments);
        const transform = transformForState(this.state);
        const shapes = [this.selectionBorder].concat(this.sizers || []);
        if (this.rotationShape != null) shapes.push(this.rotationShape);
        for (const sh of shapes) {
          if (sh != null && sh.node != null) setNodeShear(sh.node, transform);
        }
      };
      handlerProto.__isoHandler = true;
    }

    // Resize math: mxGraph passes the (rotation-corrected) pointer delta to
    // union() to compute the new bounds. Map it back through the inverse shear
    // so a sheared shape resizes along its sheared axes, then compensate the
    // center shift so the shape resizes in place (the fixed corner stays put)
    // instead of sliding — most noticeable for the LH/RH scale+rotate states.
    if (handlerProto.union != null && !handlerProto.hasOwnProperty('__isoUnion')) {
      const originalUnion = handlerProto.union;
      handlerProto.union = function (bounds, dx, dy) {
        const key = keyForState(this.state);
        if (key == null) return originalUnion.apply(this, arguments);

        const u = unshearDelta(dx, dy, key);
        const args = Array.prototype.slice.call(arguments);
        args[1] = u.dx;
        args[2] = u.dy;
        const cx0 = bounds.x + bounds.width / 2;
        const cy0 = bounds.y + bounds.height / 2;
        const result = originalUnion.apply(this, args);
        const t = centerShiftCompensation(
          result.x + result.width / 2 - cx0,
          result.y + result.height / 2 - cy0,
          key
        );
        result.x += t.x;
        result.y += t.y;
        return result;
      };
      handlerProto.__isoUnion = true;
    }
  }
}
