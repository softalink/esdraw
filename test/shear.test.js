// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { applyShear } from '../src/iso/shear.js';
import { getTransform } from '../src/iso/geometry.js';

test('Shear Left sets the LV (left vertical) state', () => {
  assert.equal(getTransform(applyShear('html=1;', 'left')), 'LV');
});

test('Shear Right sets the RV (right vertical) state', () => {
  assert.equal(getTransform(applyShear('html=1;', 'right')), 'RV');
});

test('Shear Clockwise sets the LH (horizontal top-face) state', () => {
  assert.equal(getTransform(applyShear('html=1;', 'cw')), 'LH');
});

test('Shear Counterclockwise sets the RH state', () => {
  assert.equal(getTransform(applyShear('html=1;', 'ccw')), 'RH');
});

test('states are absolute: Left then Right yields Right (no cancellation)', () => {
  const left = applyShear('html=1;', 'left');
  const right = applyShear(left, 'right');
  assert.equal(getTransform(right), 'RV');
});

test('No Shear clears the state', () => {
  const sheared = applyShear('html=1;', 'cw');
  const cleared = applyShear(sheared, 'none');
  assert.equal(getTransform(cleared), null);
});

test('applyShear does not mutate the input style', () => {
  const input = 'html=1;';
  applyShear(input, 'left');
  assert.equal(input, 'html=1;');
});

test('applyShear throws on an unknown direction', () => {
  assert.throws(() => applyShear('html=1;', 'sideways'), /unknown shear direction/i);
});
