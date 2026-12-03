// Build: type-check the TypeScript sources, then write the plain JavaScript the site serves (js/*.js).
// Usage: node tools/build.mjs   (needs typescript and esbuild: npm install)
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
