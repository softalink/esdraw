// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  shearTransform,
  shearTransformFromKey,
  shearTransformAboutCenter,
} from '../src/iso/rendering.js';

const bounds = { x: 100, y: 200, width: 120, height: 80 };
// center = (160, 240)

test('shearTransform returns null for an unsheared cell', () => {
  assert.equal(shearTransform('html=1;', bounds), null);
});

test('Shear Left renders skewY(26.56505) pivoted at the cell center', () => {
  assert.equal(
    shearTransform('isoTransform=LV;', bounds),
    'translate(160,240) skewY(26.56505) translate(-160,-240)'
  );
});

test('Shear Right renders skewY(-26.56505) about the center', () => {
  assert.equal(
    shearTransform('isoTransform=RV;', bounds),
    'translate(160,240) skewY(-26.56505) translate(-160,-240)'
  );
});

test('Shear Clockwise renders the icograms horizontal projection', () => {
  assert.equal(
    shearTransform('isoTransform=LH;', bounds),
    'translate(160,240) scale(1.4142, 0.7071) rotate(45) translate(-160,-240)'
  );
});

test('Shear Counterclockwise renders rotate(-45)', () => {
  assert.equal(
    shearTransform('isoTransform=RH;', bounds),
    'translate(160,240) scale(1.4142, 0.7071) rotate(-45) translate(-160,-240)'
  );
});

test('shearTransformFromKey matches the style-based helper', () => {
  assert.equal(
    shearTransformFromKey('LV', bounds),
    shearTransform('isoTransform=LV;', bounds)
  );
});

test('shearTransformFromKey returns null for no/unknown state', () => {
  assert.equal(shearTransformFromKey(null, bounds), null);
  assert.equal(shearTransformFromKey('ZZ', bounds), null);
});

test('shearTransformAboutCenter pivots about an explicit (ancestor) center', () => {
  assert.equal(
    shearTransformAboutCenter('LV', 200, 300),
    'translate(200,300) skewY(26.56505) translate(-200,-300)'
  );
  // equals the bounds-based helper for the same center
  assert.equal(shearTransformAboutCenter('LV', 160, 240), shearTransform('isoTransform=LV;', bounds));
  assert.equal(shearTransformAboutCenter(null, 1, 2), null);
});
