// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SHEAR_MENU_ITEMS } from '../src/iso/menu-items.js';

test('exposes the four shear commands plus a reset, matching icograms', () => {
  const labels = SHEAR_MENU_ITEMS.map((i) => i.label);
  assert.deepEqual(labels, [
    'Shear Left',
    'Shear Right',
    'Shear Clockwise',
    'Shear Counterclockwise',
    'No Shear',
  ]);
});

test('each item maps to the matching shear direction', () => {
  assert.deepEqual(
    SHEAR_MENU_ITEMS.map((i) => i.direction),
    ['left', 'right', 'cw', 'ccw', 'none']
  );
});

test('each item has a stable unique action id', () => {
  const ids = SHEAR_MENU_ITEMS.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  ids.forEach((id) => assert.match(id, /^isoShear|^isoNoShear/));
});
