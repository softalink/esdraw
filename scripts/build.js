// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Build the draw.io plugin and the mxGraph demo bundle.
//   dist/esdraw-isometric.js  -> the draw.io plugin (load into draw.io)
//   dev/vendor/demo.js        -> the runnable/E2E demo (imports mxgraph)
//   dev/vendor/images/*       -> mxGraph handle images for the demo

import { build } from 'esbuild';
import { mkdirSync, cpSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const r = (p) => resolve(root, p);

// Copyright banner prepended to the built bundles.
const banner = {
  js: '/*! EsDraw — 2.5D Isometric Shear for draw.io | Copyright (c) 2026 Softalink LLC | SPDX-License-Identifier: MIT */',
};

mkdirSync(r('dist'), { recursive: true });
mkdirSync(r('dev/vendor'), { recursive: true });

// draw.io plugin: bundle our own iso/* modules; Draw and mx* stay runtime globals.
await build({
  entryPoints: [r('src/isometric-plugin.js')],
  outfile: r('dist/esdraw-isometric.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2017',
  legalComments: 'none',
  banner,
});

// Demo bundle: includes mxgraph so dev/index.html is self-contained.
await build({
  entryPoints: [r('src/demo.js')],
  outfile: r('dev/vendor/demo.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2017',
  legalComments: 'none',
  banner,
});

// mxGraph handle images for the demo.
const imagesSrc = r('node_modules/mxgraph/javascript/src/images');
if (existsSync(imagesSrc)) {
  cpSync(imagesSrc, r('dev/vendor/images'), { recursive: true });
}

console.log('build complete: dist/esdraw-isometric.js, dev/vendor/demo.js');
