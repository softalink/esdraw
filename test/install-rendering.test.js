// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  resolveEffectiveShear,
  buildEdgeSpec,
} from '../src/iso/install-rendering.js';

// A fake mxGraph state/view/model over a cell tree, for resolveEffectiveShear.
// `styles`/`parents`/`centers` are keyed by cell id (strings used as cells).
function shapeForCell(id, { styles = {}, parents = {}, centers = {} } = {}) {
  const model = { getStyle: (c) => styles[c] || '', getParent: (c) => parents[c] || null };
  const stateFor = (c) => ({
    cell: c,
    getCenterX: () => centers[c].x,
    getCenterY: () => centers[c].y,
  });
  const view = { graph: { getModel: () => model }, getState: (c) => stateFor(c) };
  const state = { ...stateFor(id), view };
  return { state };
}

// --- resolveEffectiveShear: nearest sheared ancestor + its center ---

test('resolveEffectiveShear uses a vertex\'s own shear about its own center', () => {
  const shape = shapeForCell('v', { styles: { v: 'isoTransform=LV;' }, centers: { v: { x: 180, y: 160 } } });
  assert.deepEqual(resolveEffectiveShear(shape), { key: 'LV', cx: 180, cy: 160 });
});

test('a container child inherits the container shear about the CONTAINER center', () => {
  const shape = shapeForCell('child', {
    styles: { child: 'text;', container: 'isoTransform=LV;', '1': '' },
    parents: { child: 'container', container: '1', '1': null },
    centers: { child: { x: 300, y: 400 }, container: { x: 250, y: 250 } },
  });
  assert.deepEqual(resolveEffectiveShear(shape), { key: 'LV', cx: 250, cy: 250 });
});

test('the child\'s own shear wins over an ancestor\'s', () => {
  const shape = shapeForCell('child', {
    styles: { child: 'isoTransform=RV;', container: 'isoTransform=LV;' },
    parents: { child: 'container', container: null },
    centers: { child: { x: 300, y: 400 }, container: { x: 250, y: 250 } },
  });
  assert.deepEqual(resolveEffectiveShear(shape), { key: 'RV', cx: 300, cy: 400 });
});

test('resolveEffectiveShear is null when nothing in the ancestry is sheared', () => {
  const shape = shapeForCell('child', {
    styles: { child: 'text;', container: 'rounded=0;' },
    parents: { child: 'container', container: null },
    centers: { child: { x: 1, y: 1 }, container: { x: 2, y: 2 } },
  });
  assert.equal(resolveEffectiveShear(shape), null);
});

test('resolveEffectiveShear falls back to the shape style + bounds when there is no state', () => {
  assert.deepEqual(
    resolveEffectiveShear({ style: { isoTransform: 'LH' }, bounds: { x: 0, y: 0, width: 100, height: 40 } }),
    { key: 'LH', cx: 50, cy: 20 }
  );
  assert.equal(resolveEffectiveShear({ style: {}, bounds: { x: 0, y: 0, width: 10, height: 10 } }), null);
});

// --- buildEdgeSpec: own key, and per-terminal keys/centers ---

const termState = (key, cx, cy) => ({ style: { isoTransform: key }, getCenterX: () => cx, getCenterY: () => cy });

function edgeShape({ ownKey = undefined, src = null, trg = null } = {}) {
  return {
    state: {
      cell: { edge: true },
      style: ownKey ? { isoTransform: ownKey } : {},
      getCenterX: () => 150,
      getCenterY: () => 100,
      getVisibleTerminalState: (source) => (source ? src : trg),
    },
  };
}

test('buildEdgeSpec is null for a non-edge or an unsheared edge', () => {
  assert.equal(buildEdgeSpec({ state: { cell: { edge: false } } }), null);
  assert.equal(buildEdgeSpec(edgeShape({ src: termState(null), trg: termState(null) })), null);
});

test('buildEdgeSpec captures the edge own key', () => {
  const spec = buildEdgeSpec(edgeShape({ ownKey: 'LV' }));
  assert.equal(spec.ownKey, 'LV');
  assert.deepEqual(spec.edgeCenter, { x: 150, y: 100 });
});

test('buildEdgeSpec captures per-terminal keys and centers', () => {
  const spec = buildEdgeSpec(edgeShape({ src: termState('LV', 40, 100), trg: termState('RV', 300, 100) }));
  assert.equal(spec.sourceKey, 'LV');
  assert.deepEqual(spec.sourceCenter, { x: 40, y: 100 });
  assert.equal(spec.targetKey, 'RV');
  assert.deepEqual(spec.targetCenter, { x: 300, y: 100 });
});
