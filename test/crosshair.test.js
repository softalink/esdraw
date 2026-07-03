// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  crosshairLines,
  crosshairAxesFor,
  CROSSHAIR_COLORS,
} from '../src/iso/crosshair.js';

test('crosshairLines returns the three icograms axes through the center', () => {
  const lines = crosshairLines(100, 50, 1000);
  assert.deepEqual(
    lines.map((l) => l.axis),
    ['V', 'LW', 'RW']
  );
});

test('the vertical line runs straight up and down through the center', () => {
  const [v] = crosshairLines(100, 50, 1000);
  assert.deepEqual(v, { axis: 'V', x1: 100, y1: -950, x2: 100, y2: 1050 });
});

test('LW has slope -0.5 (matches icograms -26.565deg)', () => {
  const lw = crosshairLines(100, 50, 1000).find((l) => l.axis === 'LW');
  assert.deepEqual(lw, { axis: 'LW', x1: -900, y1: 550, x2: 1100, y2: -450 });
  assert.equal((lw.y2 - lw.y1) / (lw.x2 - lw.x1), -0.5);
});

test('RW has slope +0.5 (matches icograms +26.565deg)', () => {
  const rw = crosshairLines(100, 50, 1000).find((l) => l.axis === 'RW');
  assert.deepEqual(rw, { axis: 'RW', x1: -900, y1: -450, x2: 1100, y2: 550 });
  assert.equal((rw.y2 - rw.y1) / (rw.x2 - rw.x1), 0.5);
});

test('crosshairAxesFor lists V/LW/RW for a sheared cell', () => {
  assert.deepEqual(crosshairAxesFor('isoTransform=LV;'), ['V', 'LW', 'RW']);
  assert.deepEqual(crosshairAxesFor('isoTransform=LH;html=1;'), ['V', 'LW', 'RW']);
});

test('crosshairAxesFor returns null for an unsheared cell', () => {
  assert.equal(crosshairAxesFor('html=1;'), null);
});

test('colors match icograms: cyan vertical, magenta diagonals', () => {
  assert.equal(CROSSHAIR_COLORS.V, '#33ffff');
  assert.equal(CROSSHAIR_COLORS.LW, '#ff33ff');
  assert.equal(CROSSHAIR_COLORS.RW, '#ff33ff');
});
