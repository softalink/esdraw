// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Pure transform of an edge's points so it stays attached to sheared cells.
//
// Endpoints follow the shear of the cell they connect to (about that cell's
// center) so they land on the visible, sheared connection point. An edge with
// its OWN shear (a standalone/explicitly sheared line) shears every point about
// the edge center. Framework-free and unit-tested.

import { shearPoint } from './geometry.js';

/**
 * @param {{x:number,y:number}[]} points  the edge's absolute points
 * @param {{
 *   ownKey?: string|null,
 *   sourceKey?: string|null, sourceCenter?: {x:number,y:number},
 *   targetKey?: string|null, targetCenter?: {x:number,y:number},
 *   edgeCenter?: {x:number,y:number}
 * }} spec
 * @returns {{x:number,y:number}[]} a new array of transformed points
 */
export function transformEdgePoints(points, spec) {
  if (!points || points.length === 0) return points;
  const { ownKey, sourceKey, sourceCenter, targetKey, targetCenter, edgeCenter } = spec || {};

  // Explicitly sheared edge: shear the whole line about its center.
  if (ownKey) {
    const c = edgeCenter || { x: 0, y: 0 };
    return points.map((p) => shearPoint(p.x, p.y, ownKey, c.x, c.y));
  }

  const last = points.length - 1;
  const shareMiddle = sourceKey != null && sourceKey === targetKey;
  return points.map((p, i) => {
    if (i === 0 && sourceKey && sourceCenter) {
      return shearPoint(p.x, p.y, sourceKey, sourceCenter.x, sourceCenter.y);
    }
    if (i === last && targetKey && targetCenter) {
      return shearPoint(p.x, p.y, targetKey, targetCenter.x, targetCenter.y);
    }
    if (i > 0 && i < last && shareMiddle && edgeCenter) {
      return shearPoint(p.x, p.y, sourceKey, edgeCenter.x, edgeCenter.y);
    }
    return { x: p.x, y: p.y };
  });
}
