// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { shearSelection } from '../src/iso/actions.js';
import { getTransform } from '../src/iso/geometry.js';

// Minimal fake mxGraph model + graph capturing the behavior shearSelection needs.
function fakeGraph(cells) {
  const styles = new Map(cells.map((c) => [c, c.style]));
  const events = [];
  const model = {
    beginUpdate() {
      events.push('begin');
    },
    endUpdate() {
      events.push('end');
    },
    getStyle: (c) => styles.get(c),
    setStyle(c, s) {
      styles.set(c, s);
      c.style = s;
    },
  };
  return {
    model,
    events,
    getModel: () => model,
    getSelectionCells: () => cells.filter((c) => c.selected),
  };
}

test('shearSelection applies the state to every selected cell', () => {
  const a = { style: 'html=1;', selected: true };
  const b = { style: 'rounded=0;', selected: true };
  const graph = fakeGraph([a, b]);

  shearSelection(graph, 'right');

  assert.equal(getTransform(a.style), 'RV');
  assert.equal(getTransform(b.style), 'RV');
});

test('shearSelection skips unselected cells', () => {
  const a = { style: 'html=1;', selected: true };
  const b = { style: 'html=1;', selected: false };
  const graph = fakeGraph([a, b]);

  shearSelection(graph, 'cw');

  assert.equal(getTransform(a.style), 'LH');
  assert.equal(getTransform(b.style), null);
});

test('shearSelection with none clears the state on selected cells', () => {
  const a = { style: 'isoTransform=LV;html=1;', selected: true };
  const graph = fakeGraph([a]);

  shearSelection(graph, 'none');

  assert.equal(getTransform(a.style), null);
});

test('shearSelection wraps changes in a single begin/end update transaction', () => {
  const a = { style: 'html=1;', selected: true };
  const graph = fakeGraph([a]);

  shearSelection(graph, 'left');

  assert.deepEqual(graph.events, ['begin', 'end']);
});

test('shearSelection is a no-op with nothing selected', () => {
  const a = { style: 'html=1;', selected: false };
  const graph = fakeGraph([a]);

  shearSelection(graph, 'left');

  assert.equal(a.style, 'html=1;');
  assert.deepEqual(graph.events, []);
});
