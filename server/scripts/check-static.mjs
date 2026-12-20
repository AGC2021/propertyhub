// Static checks that need no database and no npm install:
// 1. every server .js/.mjs file parses (node --check)
// 2. enums in client/src/constants.js match the server models
// Run: npm run check (from the repo root)
import { readdirSync, readFileSync, statSync } from 'fs';
import { join, dirname, relative } from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';

const SERVER = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = join(SERVER, '..');
let fail = 0;

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  if (f === 'node_modules') return [];
  return statSync(p).isDirectory() ? walk(p) : /\.(m?js)$/.test(f) ? [p] : [];
});

const files = [...walk(join(SERVER, 'src')), ...walk(join(SERVER, 'scripts'))];
for (const f of files) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { fail++; console.log(`FAIL  syntax ${relative(ROOT, f)}\n${e.stderr}`); }
}
console.log(`Parsed ${files.length} server files`);

// Pull "export const NAME = [ ... ];" string arrays out of a file without importing it
const arrays = (file) => Object.fromEntries([...readFileSync(file, 'utf8').matchAll(/export const (\w+) = (\[[^\]]*\]);/g)]
  .map(([, name, list]) => [name, [...list.matchAll(/'([^']*)'/g)].map((m) => m[1])]));

const client = arrays(join(ROOT, 'client/src/constants.js'));
const server = {
  ...arrays(join(SERVER, 'src/models/Property.js')),
  ...arrays(join(SERVER, 'src/models/Lead.js')),
};
for (const name of Object.keys(server)) {
  if (!(name in client)) continue;
  const a = JSON.stringify(server[name]), b = JSON.stringify(client[name]);
  if (a !== b) { fail++; console.log(`FAIL  enum ${name} differs\n  server: ${a}\n  client: ${b}`); }
  else console.log(`PASS  enum ${name}`);
}
const missing = Object.keys(server).filter((n) => !(n in client));
if (missing.length) console.log(`Note: server enums not mirrored in the client: ${missing.join(', ')}`);

console.log(fail ? `\n${fail} problem(s)` : '\nAll static checks passed');
process.exit(fail ? 1 : 0);
