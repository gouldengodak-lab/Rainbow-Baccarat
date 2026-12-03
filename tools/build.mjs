// Build: type-check the TypeScript sources, then write the plain JavaScript the site serves (js/*.js).
// Usage: node tools/build.mjs   (needs: npm install --no-save typescript esbuild three @types/three).
// There is deliberately no package.json at the top of the repo: Cloudflare would then try to install packages on every deploy.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const tsc = require.resolve('typescript/bin/tsc');
const esbuild = require('esbuild');
execFileSync(process.execPath, [tsc, '-p', '.'], { stdio: 'inherit' });   // stops the build on any type error
for (const name of ['game', 'menu']) {
  const src = readFileSync(`src/${name}.ts`, 'utf8');
  const out = esbuild.transformSync(src, { loader: 'ts', target: 'es2020', legalComments: 'none' });
  writeFileSync(`js/${name}.js`, '// Built from src/' + name + '.ts by tools/build.mjs — edit the .ts file, not this one.\n' + out.code);
  console.log(`js/${name}.js`, out.code.length, 'bytes');
}
// the 3D table: three.js bundled in (only the parts used), as one script that sets window.RB3D
esbuild.buildSync({ entryPoints: ['src/table3d.ts'], bundle: true, format: 'iife', target: 'es2020', minify: true, legalComments: 'none', outfile: 'js/table3d.js' });
console.log('js/table3d.js', readFileSync('js/table3d.js').length, 'bytes');
execFileSync('python3', ['tools/inline.py', 'index.html'], { stdio: 'inherit' });   // the live page is one self-contained file (separate files crash iPhones)
