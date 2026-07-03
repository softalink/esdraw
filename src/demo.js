// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// mxGraph demo harness for the isometric shear feature.
//
// draw.io is built on mxGraph; this wires the exact same core logic
// (rendering / actions) onto a raw mxGraph editor so the feature is
// runnable and E2E-testable without vendoring the whole draw.io app.
// Bundled by scripts/build.js to dev/vendor/demo.js.

import mxgraphFactory from 'mxgraph';

import { installRendering } from './iso/install-rendering.js';
import { installCrosshair } from './iso/install-crosshair.js';
import { shearSelection } from './iso/actions.js';
import { SHEAR_MENU_ITEMS } from './iso/menu-items.js';
import { getTransform } from './iso/geometry.js';

const mx = mxgraphFactory({
  mxBasePath: 'vendor',
  mxImageBasePath: 'vendor/images',
  mxLoadResources: false,
  mxLoadStylesheets: false,
});

// The factory namespace (mx) already carries mxShape, which is what
// installRendering expects. Movement is left as-is (cartesian), like icograms.
const { mxGraph, mxRubberband, mxEvent } = mx;

export function initDemo(container) {
  const graph = new mxGraph(container);
  graph.setPanning(true);
  graph.setCellsResizable(true);
  graph.setConnectable(false);
  graph.setAllowDanglingEdges(false);
  graph.gridSize = 10;
  new mxRubberband(graph);

  // Shared isometric rendering. No movement patch — sheared cells move in
  // normal cartesian x/y, matching icograms.
  installRendering(mx);
  // Crosshair (align) lines when a sheared cell is selected.
  installCrosshair(mx, graph);

  // Right-click menu with the shear commands (four shears + No Shear).
  graph.popupMenuHandler.factoryMethod = function (menu, cell, evt) {
    if (graph.getSelectionCount() === 0) return;
    SHEAR_MENU_ITEMS.forEach((item) => {
      menu.addItem(item.label, null, () => shearSelection(graph, item.direction));
    });
  };

  // A couple of sample cells to play with.
  const parent = graph.getDefaultParent();
  graph.getModel().beginUpdate();
  try {
    const a = graph.insertVertex(parent, 'a', 'Shear me', 120, 120, 120, 80, 'whiteSpace=wrap;html=1;');
    const b = graph.insertVertex(parent, 'b', 'And me', 380, 140, 120, 80, 'whiteSpace=wrap;html=1;rounded=1;');
    // An edge between them: its ends follow the shear of the cells they connect.
    graph.insertEdge(parent, 'e1', '', a, b, 'endArrow=classic;');
    // A container with a child: shearing the container shears the child too.
    const p = graph.insertVertex(parent, 'p', 'Group', 120, 300, 200, 120, 'whiteSpace=wrap;html=1;verticalAlign=top;');
    graph.insertVertex(p, 'c', 'child', 40, 40, 100, 50, 'whiteSpace=wrap;html=1;rounded=1;');
  } finally {
    graph.getModel().endUpdate();
  }

  // Expose a small surface for E2E assertions.
  window.__isoDemo = {
    graph,
    mx,
    getTransform,
    shear: (id, dir) => {
      graph.setSelectionCell(graph.getModel().getCell(id));
      shearSelection(graph, dir);
    },
    styleOf: (id) => graph.getModel().getStyle(graph.getModel().getCell(id)),
    transformOf: (id) => {
      const state = graph.view.getState(graph.getModel().getCell(id));
      const node = state && state.shape && state.shape.node;
      return node ? node.getAttribute('transform') : null;
    },
    edgePointsOf: (id) => {
      const state = graph.view.getState(graph.getModel().getCell(id));
      const pts = state && state.shape && state.shape.points;
      return pts ? pts.map((p) => ({ x: p.x, y: p.y })) : null;
    },
  };

  return graph;
}

// Auto-init when a #graph container is present.
if (typeof document !== 'undefined') {
  const boot = () => {
    const el = document.getElementById('graph');
    if (el) {
      mxEvent.disableContextMenu(el);
      initDemo(el);
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
}
