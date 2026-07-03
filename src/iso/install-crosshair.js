// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Draw icograms-style crosshair (align) lines through a selected sheared cell.
// Lives on an mxGraph overlay pane and refreshes on selection / view / model
// changes so the lines follow the cell. Works with drawio globals or the
// mxgraph npm namespace.

import {
  crosshairLines,
  crosshairAxesFor,
  CROSSHAIR_COLORS,
  CROSSHAIR_STROKE_WIDTH,
} from './crosshair.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const GROUP_ID = 'esdraw-iso-crosshair';

function overlayGroup(graph) {
  // Overlay pane shares the cells' (scaled) coordinate space and is not cleared
  // per-cell, so our crosshair survives redraws.
  const pane = graph.view.getOverlayPane
    ? graph.view.getOverlayPane()
    : graph.view.getCanvas();
  if (pane == null) return null;
  let g = pane.querySelector ? pane.querySelector('#' + GROUP_ID) : null;
  if (g == null) {
    g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('id', GROUP_ID);
    g.setAttribute('pointer-events', 'none');
    pane.appendChild(g);
  }
  return g;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function drawLine(group, line) {
  const el = document.createElementNS(SVG_NS, 'line');
  el.setAttribute('x1', line.x1);
  el.setAttribute('y1', line.y1);
  el.setAttribute('x2', line.x2);
  el.setAttribute('y2', line.y2);
  el.setAttribute('stroke', CROSSHAIR_COLORS[line.axis]);
  // Thinnest hairline: a small non-scaling stroke stays this thin at any zoom.
  el.setAttribute('stroke-width', String(CROSSHAIR_STROKE_WIDTH));
  el.setAttribute('vector-effect', 'non-scaling-stroke');
  el.setAttribute('opacity', '0.8');
  el.setAttribute('pointer-events', 'none');
  el.setAttribute('class', 'esdraw-iso-crosshair-line');
  group.appendChild(el);
}

/**
 * Install the crosshair. Idempotent per graph.
 * @param {object} mx mxGraph namespace (must expose mxEvent)
 * @param {object} graph mxGraph instance
 */
export function installCrosshair(mx, graph) {
  if (graph.__isoCrosshairInstalled) return () => {};
  graph.__isoCrosshairInstalled = true;

  const refresh = () => {
    const group = overlayGroup(graph);
    if (group == null) return;
    clear(group);

    const container = graph.container || {};
    const halfLen = Math.max(container.clientWidth || 0, container.clientHeight || 0, 1000) * 8;
    const model = graph.getModel();

    for (const cell of graph.getSelectionCells() || []) {
      const axes = crosshairAxesFor(model.getStyle(cell) || '');
      if (axes == null) continue;
      const state = graph.view.getState(cell);
      if (state == null) continue;
      for (const line of crosshairLines(state.getCenterX(), state.getCenterY(), halfLen)) {
        if (axes.includes(line.axis)) drawLine(group, line);
      }
    }
  };

  graph.getSelectionModel().addListener(mx.mxEvent.CHANGE, refresh);
  graph.view.addListener(mx.mxEvent.SCALE, refresh);
  graph.view.addListener(mx.mxEvent.TRANSLATE, refresh);
  graph.view.addListener(mx.mxEvent.SCALE_AND_TRANSLATE, refresh);
  graph.getModel().addListener(mx.mxEvent.CHANGE, refresh);

  return refresh;
}
