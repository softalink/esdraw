// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { transformEdgePoints } from '../src/iso/edge-shear.js';
import { shearPoint } from '../src/iso/geometry.js';

const P = (x, y) => ({ x, y });

test('returns the points unchanged when no shear applies', () => {
  const pts = [P(0, 0), P(100, 0)];
  assert.deepEqual(transformEdgePoints(pts, {}), pts);
});

test("an explicitly sheared edge (ownKey) shears ALL points about the edge center", () => {
  const pts = [P(0, 100), P(200, 100)];
  const spec = { ownKey: 'LV', edgeCenter: { x: 100, y: 100 } };
  const out = transformEdgePoints(pts, spec);
  assert.deepEqual(out[0], shearPoint(0, 100, 'LV', 100, 100));
  assert.deepEqual(out[1], shearPoint(200, 100, 'LV', 100, 100));
  // LV (skewY) tilts a horizontal line: the two ends move in y.
  assert.notEqual(out[0].y, out[1].y);
});

test('each endpoint follows its own terminal shear about that terminal center', () => {
  const pts = [P(60, 100), P(240, 100)];
  const spec = {
    sourceKey: 'LV',
    sourceCenter: { x: 40, y: 100 },
    targetKey: 'RV',
    targetCenter: { x: 300, y: 100 },
    edgeCenter: { x: 150, y: 100 },
  };
  const out = transformEdgePoints(pts, spec);
  assert.deepEqual(out[0], shearPoint(60, 100, 'LV', 40, 100)); // source end via source
  assert.deepEqual(out[2 - 1], shearPoint(240, 100, 'RV', 300, 100)); // target end via target
});

test('an unsheared terminal leaves its endpoint in place', () => {
  const pts = [P(60, 100), P(240, 100)];
  const spec = {
    sourceKey: 'LV',
    sourceCenter: { x: 40, y: 100 },
    // no targetKey
    edgeCenter: { x: 150, y: 100 },
  };
  const out = transformEdgePoints(pts, spec);
  assert.deepEqual(out[0], shearPoint(60, 100, 'LV', 40, 100));
  assert.deepEqual(out[1], P(240, 100)); // target untouched
});

test('waypoints follow a shared terminal shear about the edge center', () => {
  const pts = [P(0, 0), P(100, 0), P(200, 0)]; // one middle waypoint
  const spec = {
    sourceKey: 'LV',
    sourceCenter: { x: 0, y: 0 },
    targetKey: 'LV',
    targetCenter: { x: 200, y: 0 },
    edgeCenter: { x: 100, y: 0 },
  };
  const out = transformEdgePoints(pts, spec);
  assert.deepEqual(out[1], shearPoint(100, 0, 'LV', 100, 0)); // middle via edge center
});

test('does not mutate the input points', () => {
  const pts = [P(0, 100), P(200, 100)];
  transformEdgePoints(pts, { ownKey: 'LV', edgeCenter: { x: 100, y: 100 } });
  assert.deepEqual(pts, [P(0, 100), P(200, 100)]);
});
