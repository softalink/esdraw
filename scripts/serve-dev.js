// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Minimal static file server for the dev harness. `npm run dev`.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const devRoot = resolve(repoRoot, 'dev');
const port = Number(process.env.PORT) || 8130;

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.gif': 'image/gif',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(req.url.split('?')[0]);
    // `/docs/...` maps to the repo's docs folder (brand assets, manifest); the
    // rest is served from dev/. Both are guarded against path traversal.
    const fromDocs = urlPath.startsWith('/docs/');
    const base = fromDocs ? repoRoot : devRoot;
    const rel = normalize(fromDocs ? urlPath : urlPath === '/' ? '/index.html' : urlPath).replace(
      /^(\.\.[/\\])+/,
      ''
    );
    const file = join(base, rel);
    if (!file.startsWith(base)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, () => console.log(`dev server: http://localhost:${port}/`));
