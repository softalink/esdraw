// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Turn a shear command into a new cell style by setting an absolute isometric
// state (matching icograms: the four commands are mutually exclusive states,
// and "none" resets).

import { DIRECTIONS } from '../constants.js';
import { setTransform } from './geometry.js';

/**
 * Apply a shear command to a style string, returning a new style (immutable).
 *
 * @param {string} style
 * @param {'left'|'right'|'cw'|'ccw'|'none'} direction
 * @returns {string}
 */
export function applyShear(style, direction) {
  if (!(direction in DIRECTIONS)) {
    throw new Error(`unknown shear direction: ${direction}`);
  }
  return setTransform(style, DIRECTIONS[direction]);
}
