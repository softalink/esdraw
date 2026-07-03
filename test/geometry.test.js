// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  parseStyle,
  formatStyle,
  getTransform,
  setTransform,
  isSheared,
  transformMatrix,
  shearPoint,
  unshearDelta,
  centerShiftCompensation,
} from '../src/iso/geometry.js';

const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

test('parseStyle splits a drawio style string into key/value pairs and flags', () => {
  assert.deepEqual(parseStyle('rounded=0;whiteSpace=wrap;html=1;'), {
    rounded: '0',
    whiteSpace: 'wrap',
    html: '1',
  });
});

test('parseStyle keeps a leading bare shape name under the empty key', () => {
  const parsed = parseStyle('ellipse;whiteSpace=wrap;');
  assert.equal(parsed[''], 'ellipse');
  assert.equal(parsed.whiteSpace, 'wrap');
});

test('formatStyle round-trips a parsed style, preserving a bare shape name first', () => {
  const style = 'ellipse;whiteSpace=wrap;html=1;';
  assert.equal(formatStyle(parseStyle(style)), style);
});

test('getTransform returns null when no isometric state is present', () => {
  assert.equal(getTransform('rounded=0;html=1;'), null);
});

test('getTransform reads the isoTransform key', () => {
  assert.equal(getTransform('isoTransform=LV;html=1;'), 'LV');
  assert.equal(getTransform('isoTransform=RH;'), 'RH');
});

test('setTransform writes the state immutably without mutating input', () => {
  const original = 'html=1;';
  const next = setTransform(original, 'LH');
  assert.equal(original, 'html=1;');
  assert.equal(getTransform(next), 'LH');
});

test('setTransform replaces an existing state (states are absolute, not additive)', () => {
  const lv = setTransform('html=1;', 'LV');
  const rv = setTransform(lv, 'RV');
  assert.equal(getTransform(rv), 'RV');
  assert.equal((rv.match(/isoTransform/g) || []).length, 1);
});

test('setTransform with null clears the state', () => {
  const cleared = setTransform('isoTransform=LV;html=1;', null);
  assert.equal(getTransform(cleared), null);
  assert.ok(!cleared.includes('isoTransform'));
  assert.ok(cleared.includes('html=1'));
});

test('setTransform throws on an unknown state key', () => {
  assert.throws(() => setTransform('html=1;', 'ZZ'), /unknown isometric transform/i);
});

test('isSheared reflects whether a state is set', () => {
  assert.equal(isSheared('html=1;'), false);
  assert.equal(isSheared('isoTransform=LV;'), true);
  assert.equal(isSheared('isoTransform=RH;html=1;'), true);
});

test('transformMatrix returns the icograms matrix for each state, else null', () => {
  assert.deepEqual(transformMatrix('LV'), { a: 1, b: 0.5, c: 0, d: 1 });
  assert.deepEqual(transformMatrix('RV'), { a: 1, b: -0.5, c: 0, d: 1 });
  assert.deepEqual(transformMatrix('LH'), { a: 1, b: 0.5, c: -1, d: 0.5 });
  assert.deepEqual(transformMatrix('RH'), { a: 1, b: -0.5, c: 1, d: 0.5 });
  assert.equal(transformMatrix(null), null);
  assert.equal(transformMatrix('ZZ'), null);
});

test('shearPoint leaves a point unchanged for no/unknown state', () => {
  assert.deepEqual(shearPoint(10, 20, null, 0, 0), { x: 10, y: 20 });
});

test('shearPoint applies a skewY (LV) about the pivot', () => {
  // LV: y' = 0.5*(x-cx) + y. Point (2,0) about origin -> (2, 1).
  const p = shearPoint(2, 0, 'LV', 0, 0);
  assert.ok(close(p.x, 2));
  assert.ok(close(p.y, 1));
});

test('shearPoint keeps the pivot fixed', () => {
  assert.deepEqual(shearPoint(50, 50, 'LH', 50, 50), { x: 50, y: 50 });
});

test('unshearDelta is identity for no/unknown state', () => {
  assert.deepEqual(unshearDelta(10, 5, null), { dx: 10, dy: 5 });
});

test('unshearDelta inverts the shear (round-trips with the shear vector)', () => {
  // shearPoint about origin is the linear shear of a vector.
  for (const key of ['LV', 'RV', 'LH', 'RH']) {
    const v = shearPoint(12, -7, key, 0, 0); // sheared delta
    const back = unshearDelta(v.x, v.y, key); // un-sheared
    assert.ok(close(back.dx, 12), `${key} dx`);
    assert.ok(close(back.dy, -7), `${key} dy`);
  }
});

test('unshearDelta(LV) of a horizontal drag has the expected components', () => {
  // M^-1 for LV = [[1,0],[-0.5,1]]; (10,0) -> (10,-5)
  const out = unshearDelta(10, 0, 'LV');
  assert.ok(close(out.dx, 10));
  assert.ok(close(out.dy, -5));
});

test('centerShiftCompensation cancels the resize drift (anchor stays fixed)', () => {
  // For any corner A and any center shift, compensating the resulting geometry
  // keeps A's sheared position fixed.
  for (const key of ['LV', 'RV', 'LH', 'RH']) {
    const c0 = { x: 100, y: 100 };
    const c1 = { x: 120, y: 140 }; // center moved during a resize
    const A = { x: 60, y: 200 }; // an (unsheared) corner kept fixed by the resize
    const P0 = shearPoint(A.x, A.y, key, c0.x, c0.y);
    const P1 = shearPoint(A.x, A.y, key, c1.x, c1.y);
    const t = centerShiftCompensation(c1.x - c0.x, c1.y - c0.y, key);
    assert.ok(close(P1.x + t.x, P0.x), `${key} x`);
    assert.ok(close(P1.y + t.y, P0.y), `${key} y`);
  }
});

test('centerShiftCompensation is zero for no shear', () => {
  assert.deepEqual(centerShiftCompensation(20, 30, null), { x: 0, y: 0 });
});
