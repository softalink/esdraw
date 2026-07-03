import { test, expect } from '@playwright/test';

// End-to-end verification inside a real mxGraph editor (the library draw.io is
// built on). Mirrors icograms.com/designer: four absolute isometric states at
// 26.565deg applied about the cell center, and cartesian movement.

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => !!window.__isoDemo);
  await page.evaluate(() => window.__isoDemo.graph.setGridEnabled(false));
});

test('the four shears apply the icograms transforms about the cell center', async ({ page }) => {
  const transforms = await page.evaluate(() => {
    const d = window.__isoDemo;
    const t = {};
    for (const dir of ['left', 'right', 'cw', 'ccw']) {
      d.shear('a', dir);
      t[dir] = d.transformOf('a');
    }
    return t;
  });
  // cell 'a' is 120x80 at (120,120) => center (180,160).
  expect(transforms.left).toBe('translate(180,160) skewY(26.56505) translate(-180,-160)');
  expect(transforms.right).toBe('translate(180,160) skewY(-26.56505) translate(-180,-160)');
  expect(transforms.cw).toBe('translate(180,160) scale(1.4142, 0.7071) rotate(45) translate(-180,-160)');
  expect(transforms.ccw).toBe('translate(180,160) scale(1.4142, 0.7071) rotate(-45) translate(-180,-160)');
});

test('resizing a sheared cell works along its sheared axes', async ({ page }) => {
  const se = await page.evaluate(() => {
    const d = window.__isoDemo;
    const g = d.graph;
    const m = g.getModel();
    d.shear('a', 'left'); // LV
    const cell = m.getCell('a');
    g.setSelectionCell(cell);
    const geo = m.getGeometry(cell);
    window.__geoBefore = { w: geo.width, h: geo.height };
    const handler = g.selectionCellsHandler.getHandler(cell);
    let best = null;
    (handler.sizers || []).forEach((s) => {
      if (!s || !s.node) return;
      const b = s.node.getBoundingClientRect();
      const c = { cx: b.x + b.width / 2, cy: b.y + b.height / 2 };
      if (!best || c.cx + c.cy > best.cx + best.cy) best = c; // bottom-right handle
    });
    return best;
  });

  // Drag the SE handle by a screen delta of (60, 20).
  await page.mouse.move(se.cx, se.cy);
  await page.mouse.down();
  await page.mouse.move(se.cx + 30, se.cy + 10, { steps: 4 });
  await page.mouse.move(se.cx + 60, se.cy + 20, { steps: 4 });
  await page.mouse.up();

  const res = await page.evaluate(() => {
    const g = window.__isoDemo.graph.getModel().getGeometry(window.__isoDemo.graph.getModel().getCell('a'));
    return { dW: g.width - window.__geoBefore.w, dH: g.height - window.__geoBefore.h };
  });
  // Un-shear of (60,20) under LV is (60,-10): width grows ~60 and height goes
  // DOWN (a cartesian resize would give +20). That's resizing along the axes.
  expect(res.dW).toBeGreaterThan(45);
  expect(res.dH).toBeLessThan(0);
});

test('resizing an LH (diamond) cell keeps the opposite corner anchored', async ({ page }) => {
  const setup = await page.evaluate(() => {
    const d = window.__isoDemo, g = d.graph, m = g.getModel();
    d.shear('a', 'none');
    const cell = m.getCell('a');
    const geo = m.getGeometry(cell).clone();
    geo.width = 120;
    geo.height = 120;
    m.setGeometry(cell, geo);
    d.shear('a', 'cw'); // LH diamond
    g.setSelectionCell(cell);
    const st = g.view.getState(cell);
    const bb = st.shape.node.getBoundingClientRect();
    const h = g.selectionCellsHandler.getHandler(cell);
    let e = null;
    (h.sizers || []).forEach((s) => {
      if (!s || !s.node) return;
      const b = s.node.getBoundingClientRect();
      const c = { cx: b.x + b.width / 2, cy: b.y + b.height / 2 };
      if (!e || c.cx > e.cx) e = c; // rightmost handle
    });
    return { e, left: Math.round(bb.left), right: Math.round(bb.right) };
  });

  // Drag the diamond's right corner right by 80.
  await page.mouse.move(setup.e.cx, setup.e.cy);
  await page.mouse.down();
  await page.mouse.move(setup.e.cx + 40, setup.e.cy, { steps: 5 });
  await page.mouse.move(setup.e.cx + 80, setup.e.cy, { steps: 5 });
  await page.mouse.up();

  const after = await page.evaluate(() => {
    const g = window.__isoDemo.graph;
    const bb = g.view.getState(g.getModel().getCell('a')).shape.node.getBoundingClientRect();
    return { left: Math.round(bb.left), right: Math.round(bb.right) };
  });
  // Left (anchor) edge stays put; right edge extends toward the drag.
  expect(Math.abs(after.left - setup.left)).toBeLessThan(6);
  expect(after.right - setup.right).toBeGreaterThan(60);
});

test('a container child shears as one unit with its parent', async ({ page }) => {
  const transforms = await page.evaluate(() => {
    const d = window.__isoDemo;
    d.shear('p', 'left'); // shear the container
    d.graph.clearSelection();
    return { parent: d.transformOf('p'), child: d.transformOf('c') };
  });
  // The child gets the SAME transform as the parent (sheared about the parent
  // center), so the group shears as one unit.
  expect(transforms.parent).toContain('skewY(26.56505)');
  expect(transforms.child).toBe(transforms.parent);
});

test('the label shears about the cell center, keeping its position in the cell', async ({ page }) => {
  // The vertex shape and its label must get the identical transform (pivoted at
  // the cell center) so the text does not drift relative to the cell.
  const transforms = await page.evaluate(() => {
    const d = window.__isoDemo;
    const results = {};
    for (const dir of ['left', 'cw']) {
      d.shear('a', dir);
      const state = d.graph.view.getState(d.graph.getModel().getCell('a'));
      results[dir] = {
        shape: state.shape.node.getAttribute('transform'),
        text: state.text.node.getAttribute('transform'),
      };
    }
    return results;
  });
  expect(transforms.left.text).toBe(transforms.left.shape);
  expect(transforms.cw.text).toBe(transforms.cw.shape);
  // And it is pivoted at the cell center (180,160), not the label's own center.
  expect(transforms.left.shape).toBe('translate(180,160) skewY(26.56505) translate(-180,-160)');
});

test('states are absolute and No Shear resets', async ({ page }) => {
  const result = await page.evaluate(() => {
    const d = window.__isoDemo;
    d.shear('a', 'left');
    const afterLeft = d.getTransform(d.styleOf('a'));
    d.shear('a', 'right');
    const afterRight = d.getTransform(d.styleOf('a'));
    d.shear('a', 'none');
    const afterNone = d.getTransform(d.styleOf('a'));
    return { afterLeft, afterRight, afterNone };
  });
  expect(result.afterLeft).toBe('LV');
  expect(result.afterRight).toBe('RV'); // absolute: replaces, does not cancel
  expect(result.afterNone).toBe(null);
});

test("an edge's endpoints follow its sheared cells and detach cleanly on un-shear", async ({ page }) => {
  const pts = () => page.evaluate(() => window.__isoDemo.edgePointsOf('e1'));

  const before = await pts();

  // Shear both endpoints -> the edge's endpoints move to the sheared perimeters.
  await page.evaluate(() => {
    const d = window.__isoDemo;
    d.shear('a', 'left');
    d.shear('b', 'left');
    d.graph.clearSelection();
  });
  const sheared = await pts();
  const moved = sheared.some((p, i) => Math.abs(p.y - before[i].y) > 5 || Math.abs(p.x - before[i].x) > 5);
  expect(moved).toBe(true);

  // Un-shear both -> endpoints return to their original (cartesian) positions.
  await page.evaluate(() => {
    const d = window.__isoDemo;
    d.shear('a', 'none');
    d.shear('b', 'none');
    d.graph.clearSelection();
  });
  const restored = await pts();
  restored.forEach((p, i) => {
    expect(Math.abs(p.x - before[i].x)).toBeLessThan(0.5);
    expect(Math.abs(p.y - before[i].y)).toBeLessThan(0.5);
  });
});

test('selecting a sheared cell shows the icograms crosshair; deselect hides it', async ({ page }) => {
  const lines = () =>
    page.evaluate(() => {
      const g = document.getElementById('esdraw-iso-crosshair');
      if (!g) return [];
      return [...g.querySelectorAll('line')].map((l) => {
        const dx = +l.getAttribute('x2') - +l.getAttribute('x1');
        const dy = +l.getAttribute('y2') - +l.getAttribute('y1');
        const dir = dx === 0 ? 'V' : (dy / dx).toFixed(1);
        return { stroke: l.getAttribute('stroke'), dir };
      });
    });

  // Sheared + selected -> three lines: cyan vertical, magenta -0.5 and +0.5.
  await page.evaluate(() => {
    const d = window.__isoDemo;
    d.shear('a', 'left');
    d.graph.setSelectionCell(d.graph.getModel().getCell('a'));
  });
  expect(await lines()).toEqual([
    { stroke: '#33ffff', dir: 'V' },
    { stroke: '#ff33ff', dir: '-0.5' },
    { stroke: '#ff33ff', dir: '0.5' },
  ]);

  // Deselect -> gone.
  await page.evaluate(() => window.__isoDemo.graph.clearSelection());
  expect(await lines()).toEqual([]);

  // Selecting an UNSHEARED cell -> no crosshair.
  await page.evaluate(() => {
    const d = window.__isoDemo;
    d.shear('b', 'none');
    d.graph.setSelectionCell(d.graph.getModel().getCell('b'));
  });
  expect(await lines()).toEqual([]);
});

test('a sheared cell moves in normal cartesian x/y (like icograms)', async ({ page }) => {
  await page.evaluate(() => {
    const d = window.__isoDemo;
    d.shear('a', 'left'); // skewY vertical shear
    d.graph.clearSelection();
  });
  const read = () =>
    page.evaluate(() => {
      const m = window.__isoDemo.graph.getModel();
      const g = m.getGeometry(m.getCell('a'));
      return { x: g.x, y: g.y };
    });
  const before = await read();

  // Horizontal drag over the cell's center (~180,257 on screen).
  await page.mouse.move(180, 257);
  await page.mouse.down();
  await page.mouse.move(230, 257, { steps: 5 });
  await page.mouse.move(280, 257, { steps: 5 });
  await page.mouse.up();

  const after = await read();
  expect(after.x - before.x).toBeGreaterThan(80); // moved horizontally
  expect(Math.abs(after.y - before.y)).toBeLessThan(2); // NOT redirected off-axis
});
