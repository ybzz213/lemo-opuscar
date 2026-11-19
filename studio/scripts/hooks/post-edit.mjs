#!/usr/bin/env node
// Vérification après modification d'un fichier du studio.
// Usage manuel :   node scripts/hooks/post-edit.mjs <fichier>
// Usage en hook Claude Code (PostToolUse sur Edit|Write) : lit le JSON de l'outil sur stdin.
// Code 2 = erreur à corriger (renvoyée à Claude quand c'est un hook).
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let file = process.argv[2] ?? '';
if (!file) {
  let input = '';
  for await (const c of process.stdin) input += c;
  try { file = JSON.parse(input).tool_input?.file_path ?? ''; } catch { file = ''; }
}
const rel = path.relative(STUDIO, path.resolve(file));
if (!file || rel.startsWith('..')) process.exit(0);

const fail = (what, out) => { process.stderr.write(`${what} a échoué après la modification de ${rel} :\n${out.slice(0, 3000)}\n`); process.exit(2); };
const sh = (cmd, args) => spawnSync(cmd, args, { cwd: STUDIO, encoding: 'utf8' });

if (/^src\/.*\.tsx?$/.test(rel) || rel === 'remotion.config.ts') {
  const r = sh(path.join(STUDIO, 'node_modules/.bin/tsc'), ['--noEmit', '--pretty', 'false']);
  if (r.status !== 0) fail('tsc', r.stdout + r.stderr);
} else if (/^(scripts|tests)\/.*\.mjs$/.test(rel)) {
  const c = sh(process.execPath, ['--check', path.resolve(file)]);
  if (c.status !== 0) fail('node --check', c.stderr);
  if (/^(scripts\/lib|tests)\//.test(rel)) {
    const t = sh(process.execPath, ['--test', 'tests/**/*.test.mjs']);
    if (t.status !== 0) fail('npm test', t.stdout.split('\n').filter((l) => /not ok|Error|expected|actual/.test(l)).join('\n'));
  }
} else if (/^scripts\/py\/.*\.py$/.test(rel)) {
  const c = sh(path.join(STUDIO, '.venv/bin/python'), ['-m', 'py_compile', path.resolve(file)]);
  if (c.status !== 0) fail('py_compile', c.stderr);
}
process.exit(0);
