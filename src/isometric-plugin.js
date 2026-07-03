// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// draw.io plugin entry point.
//
// Bundled to `dist/esdraw-isometric.js` and loaded via draw.io's plugin
// mechanism (Extras > Edit Diagram... > Plugins, the `?p=` URL param, or a
// self-hosted deployment's PreConfig). At runtime draw.io provides `Draw` and
// the mx* classes as globals; our own logic is bundled in from ./iso/*.

import { installRendering } from './iso/install-rendering.js';
import { installCrosshair } from './iso/install-crosshair.js';
import { shearSelection } from './iso/actions.js';
import { SHEAR_MENU_ITEMS } from './iso/menu-items.js';

/* global Draw, mxShape, mxText, mxCellRenderer, mxVertexHandler, mxEvent */

Draw.loadPlugin(function (ui) {
  const graph = ui.editor.graph;

  // The rendering patch operates on draw.io's global mx classes. Movement is
  // left untouched: like icograms, sheared cells move in normal cartesian x/y.
  installRendering({ mxShape, mxText, mxCellRenderer, mxVertexHandler });
  // icograms-style crosshair (align) lines when a sheared cell is selected.
  installCrosshair({ mxEvent }, graph);

  // One action per shear command; labels come from the shared descriptor.
  SHEAR_MENU_ITEMS.forEach(function (item) {
    const action = ui.actions.addAction(item.id, function () {
      shearSelection(graph, item.direction);
    });
    action.label = item.label;
  });

  // Append the shear commands to the cell right-click (popup) menu.
  // `addMenuItems` is draw.io's idiomatic helper: a leading '-' is a separator,
  // the rest are action ids (the separator lives on the menu, not on Menus).
  const uiCreatePopupMenu = ui.menus.createPopupMenu;
  const menuKeys = ['-'].concat(SHEAR_MENU_ITEMS.map((item) => item.id));
  ui.menus.createPopupMenu = function (menu, cell, evt) {
    uiCreatePopupMenu.apply(this, arguments);

    if (graph.getSelectionCount() > 0) {
      this.addMenuItems(menu, menuKeys, null, evt);
    }
  };
});
