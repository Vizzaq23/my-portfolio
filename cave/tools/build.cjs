// Bundle the isolated full-screen world separately from the Next.js pages.
const fs = require('node:fs');
const path = require('node:path');
const { buildSync } = require('esbuild');
const root = path.resolve(__dirname, '..');
const out = path.resolve(root, '../public/cave');
const options = {
  absWorkingDir: root,
  bundle: true,
  target: 'es2020',
  loader: { '.webp': 'dataurl', '.gz': 'binary' },
  minify: true,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'eof',
};
for (const [entry, output] of [['client.tsx', 'app.js'], ['world.ts', 'world.js']]) {
  buildSync({ ...options, entryPoints: ['src/' + entry], outfile: path.join(out, output), format: 'iife' });
}

const renderer = path.join(__dirname, 'render.cjs');
try {
  buildSync({ ...options, entryPoints: ['src/shell.tsx'], outfile: renderer, platform: 'node', format: 'cjs' });
  const { page } = require(renderer);
  ['index', 'pinball', 'experience', 'contact'].forEach((name, i) => {
    fs.writeFileSync(path.join(out, name + '.html'), page(i));
  });
} finally {
  fs.rmSync(renderer, { force: true });
}
