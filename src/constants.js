// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Shared constants for the isometric transform feature.
// Mirrors icograms.com/designer: four absolute isometric states at 26.56505°
// (the 2:1 isometric ratio, atan(0.5)), applied about the shape center.

/** Style key holding the isometric transform state (absent = none). */
export const STYLE_KEY = 'isoTransform';

/**
 * SVG transform body for each state (pivot applied by the renderer).
 * Copied from icograms' `transformsSVG`:
 *   LV/RV = vertical shear (left/right walls),
 *   LH/RH = horizontal top-face projection (2:1 diamond).
 */
export const TRANSFORMS = {
  LV: 'skewY(26.56505)',
  RV: 'skewY(-26.56505)',
  LH: 'scale(1.4142, 0.7071) rotate(45)',
  RH: 'scale(1.4142, 0.7071) rotate(-45)',
};

/** Menu command → transform key. `none` clears the shear. */
export const DIRECTIONS = {
  left: 'LV',
  right: 'RV',
  cw: 'LH',
  ccw: 'RH',
  none: null,
};
