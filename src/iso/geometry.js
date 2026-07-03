// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Pure, framework-free helpers for the isometric transform state.
// No mxGraph / drawio imports here so this stays unit-testable in plain Node.

import { STYLE_KEY, TRANSFORMS } from '../constants.js';

// 2x2 matrices matching the icograms render transforms (SVG matrix(a,b,c,d):
// x' = a*x + c*y, y' = b*x + d*y). tan(26.56505deg) = 0.5.
const MATRICES = {
  LV: { a: 1, b: 0.5, c: 0, d: 1 }, // skewY(+26.565)
  RV: { a: 1, b: -0.5, c: 0, d: 1 }, // skewY(-26.565)
  LH: { a: 1, b: 0.5, c: -1, d: 0.5 }, // scale(1.4142,0.7071) rotate(+45)
  RH: { a: 1, b: -0.5, c: 1, d: 0.5 }, // scale(1.4142,0.7071) rotate(-45)
};

/**
 * Parse a drawio style string (`key=value;flag;`) into a plain object.
 * A leading bare token (a shape name, e.g. `ellipse;`) is stored under the ''
 * key so it can be re-emitted first by formatStyle.
 */
export function parseStyle(style) {
  const out = {};
  if (!style) return out;
  for (const part of style.split(';')) {
    if (part === '') continue;
    const eq = part.indexOf('=');
    if (eq === -1) out[''] = part;
    else out[part.slice(0, eq)] = part.slice(eq + 1);
  }
  return out;
}

/** Serialize a parsed style object back to a drawio style string. */
export function formatStyle(obj) {
  let result = '';
  if (obj[''] != null) result += `${obj['']};`;
  for (const key of Object.keys(obj)) {
    if (key === '') continue;
    result += `${key}=${obj[key]};`;
  }
  return result;
}

/** Read the isometric transform state (LV/RV/LH/RH) or null when unset. */
export function getTransform(style) {
  const value = parseStyle(style)[STYLE_KEY];
  return value != null ? value : null;
}

/**
 * Return a new style string with the given isometric state (immutable).
 * Pass null to clear it. States are absolute — this replaces any prior state.
 *
 * @param {string} style
 * @param {'LV'|'RV'|'LH'|'RH'|null} key
 */
export function setTransform(style, key) {
  if (key != null && !TRANSFORMS[key]) {
    throw new Error(`unknown isometric transform: ${key}`);
  }
  const parsed = parseStyle(style);
  if (key != null) parsed[STYLE_KEY] = key;
  else delete parsed[STYLE_KEY];
  return formatStyle(parsed);
}

/** True when an isometric state is set. */
export function isSheared(style) {
  return getTransform(style) != null;
}

/** The 2x2 shear matrix {a,b,c,d} for a state key, or null. */
export function transformMatrix(key) {
  return MATRICES[key] || null;
}

/**
 * Apply a shear state to a point about a pivot (cx, cy). Returns the point
 * unchanged when the key is absent/unknown.
 *
 * @param {number} x
 * @param {number} y
 * @param {string|null} key
 * @param {number} cx pivot x
 * @param {number} cy pivot y
 * @returns {{x:number, y:number}}
 */
export function shearPoint(x, y, key, cx, cy) {
  const m = transformMatrix(key);
  if (m == null) return { x, y };
  const rx = x - cx;
  const ry = y - cy;
  return {
    x: cx + m.a * rx + m.c * ry,
    y: cy + m.b * rx + m.d * ry,
  };
}

/**
 * Map a delta from sheared (screen) space back into the shape's un-sheared
 * local frame by applying the inverse shear matrix. Used to make resize handles
 * drive width/height along the sheared axes. Returns the delta unchanged for
 * no/unknown state. (All our matrices have det 1, so the inverse is exact.)
 *
 * @param {number} dx
 * @param {number} dy
 * @param {string|null} key
 * @returns {{dx:number, dy:number}}
 */
export function unshearDelta(dx, dy, key) {
  const m = transformMatrix(key);
  if (m == null) return { dx, dy };
  const det = m.a * m.d - m.c * m.b;
  if (det === 0) return { dx, dy };
  // inverse of [[a,c],[b,d]] is (1/det) [[d,-c],[-b,a]]
  return {
    dx: (m.d * dx - m.c * dy) / det,
    dy: (-m.b * dx + m.a * dy) / det,
  };
}

/**
 * When a resize moves the shape's center by (dcx, dcy), shearing about the
 * (moved) center translates the whole sheared shape by (I-M)*Δcenter — so the
 * corner the resize keeps fixed appears to drift. This returns the translation
 * (M-I)*Δcenter to add back to the geometry so the shape resizes in place.
 *
 * @param {number} dcx center shift x
 * @param {number} dcy center shift y
 * @param {string|null} key
 * @returns {{x:number, y:number}}
 */
export function centerShiftCompensation(dcx, dcy, key) {
  const m = transformMatrix(key);
  if (m == null) return { x: 0, y: 0 };
  return {
    x: (m.a - 1) * dcx + m.c * dcy,
    y: m.b * dcx + (m.d - 1) * dcy,
  };
}
