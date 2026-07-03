// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Pure geometry for the crosshair (align) lines drawn through a selected
// sheared cell, matching icograms.com/designer.

import { isSheared } from './geometry.js';

/** Stroke colors, matching icograms (cyan vertical, magenta iso diagonals). */
export const CROSSHAIR_COLORS = {
  V: '#33ffff',
  LW: '#ff33ff',
  RW: '#ff33ff',
};

/** Thinnest hairline stroke width (px). Paired with a non-scaling stroke so it
 * stays this thin at any zoom. */
export const CROSSHAIR_STROKE_WIDTH = 0.5;

/**
 * The three crosshair lines through (cx, cy), each `halfLen` long in both
 * directions. Geometry matches icograms' align lines:
 *   V  = vertical, LW = slope -0.5 (-26.565deg), RW = slope +0.5 (+26.565deg).
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} halfLen
 * @returns {{axis:string, x1:number, y1:number, x2:number, y2:number}[]}
 */
export function crosshairLines(cx, cy, halfLen) {
  const n = halfLen;
  return [
    { axis: 'V', x1: cx, y1: cy - n, x2: cx, y2: cy + n },
    { axis: 'LW', x1: cx - n, y1: cy + n / 2, x2: cx + n, y2: cy - n / 2 },
    { axis: 'RW', x1: cx - n, y1: cy - n / 2, x2: cx + n, y2: cy + n / 2 },
  ];
}

/**
 * Which crosshair axes to show for a cell style: the isometric triad for a
 * sheared cell, or null when the cell is not sheared (no crosshair).
 *
 * @param {string} style
 * @returns {string[]|null}
 */
export function crosshairAxesFor(style) {
  return isSheared(style) ? ['V', 'LW', 'RW'] : null;
}
