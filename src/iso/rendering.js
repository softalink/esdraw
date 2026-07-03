// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Build the SVG transform that visually shears a cell's shape, matching
// icograms.com/designer: the state's transform applied about the cell center.

import { TRANSFORMS } from '../constants.js';
import { getTransform } from './geometry.js';

// Trim floating point noise for stable transform strings.
const fmt = (n) => {
  const r = Math.round(n * 1e6) / 1e6;
  return Object.is(r, -0) ? 0 : r;
};

/**
 * SVG transform for a given state key, pivoted at the cell center, or null.
 *
 * @param {'LV'|'RV'|'LH'|'RH'|null} key
 * @param {{x:number,y:number,width:number,height:number}} bounds
 * @returns {string|null}
 */
export function shearTransformFromKey(key, bounds) {
  return shearTransformAboutCenter(key, bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
}

/**
 * SVG transform for a state key pivoted about an explicit center, or null.
 * Used to shear a cell about an ancestor's center (so container children shear
 * as one unit with the container).
 *
 * @param {'LV'|'RV'|'LH'|'RH'|null} key
 * @param {number} cx
 * @param {number} cy
 * @returns {string|null}
 */
export function shearTransformAboutCenter(key, cx, cy) {
  const body = key != null ? TRANSFORMS[key] : null;
  if (!body) return null;
  return `translate(${fmt(cx)},${fmt(cy)}) ${body} translate(${fmt(-cx)},${fmt(-cy)})`;
}

/**
 * SVG transform from a cell's style string, or null when unsheared.
 *
 * @param {string} style
 * @param {{x:number,y:number,width:number,height:number}} bounds
 * @returns {string|null}
 */
export function shearTransform(style, bounds) {
  return shearTransformFromKey(getTransform(style), bounds);
}
