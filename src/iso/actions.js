// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Apply a shear command to the graph's current selection.
// Uses only the mxGraph model API (getModel, get/setStyle, begin/endUpdate)
// so it works identically under drawio and a raw mxGraph demo.

import { applyShear } from './shear.js';

function redrawState(state) {
  if (state == null) return;
  if (state.shape != null && state.shape.redraw != null) state.shape.redraw();
  if (state.text != null && state.text.redraw != null) state.text.redraw();
}

// A pure style change on a vertex does not re-render its connected edges (their
// points are unchanged), so force each connected edge's shape to redraw — its
// shear is derived from its endpoints and must refresh.
function refreshConnectedEdges(graph, model, cells) {
  const view = graph.getView && graph.getView();
  if (view == null || model.getEdgeCount == null) return;
  const seen = new Set();
  for (const cell of cells) {
    const count = model.getEdgeCount(cell);
    for (let i = 0; i < count; i++) {
      const edge = model.getEdgeAt(cell, i);
      if (seen.has(edge)) continue;
      seen.add(edge);
      redrawState(view.getState(edge));
    }
  }
}

// Likewise, a container's children are not re-rendered when the container's
// style changes, so force the whole subtree to redraw — descendants inherit the
// container's shear about the container center.
function refreshDescendants(graph, model, cells) {
  const view = graph.getView && graph.getView();
  if (view == null || model.getChildCount == null) return;
  const walk = (cell) => {
    const count = model.getChildCount(cell);
    for (let i = 0; i < count; i++) {
      const child = model.getChildAt(cell, i);
      redrawState(view.getState(child));
      walk(child);
    }
  };
  cells.forEach(walk);
}

/**
 * Shear every selected cell by one step in the given direction, inside a
 * single undoable transaction. No-op when the selection is empty.
 *
 * @param {object} graph mxGraph instance
 * @param {'left'|'right'|'cw'|'ccw'|'none'} direction
 */
export function shearSelection(graph, direction) {
  const cells = graph.getSelectionCells();
  if (!cells || cells.length === 0) return;

  const model = graph.getModel();
  model.beginUpdate();
  try {
    for (const cell of cells) {
      const style = model.getStyle(cell) || '';
      model.setStyle(cell, applyShear(style, direction));
    }
  } finally {
    model.endUpdate();
  }
  // After the styles are committed, refresh connected edges and descendants so
  // they pick up (or drop) the shear.
  refreshConnectedEdges(graph, model, cells);
  refreshDescendants(graph, model, cells);
}
