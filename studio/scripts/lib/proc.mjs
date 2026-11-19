import { spawnSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { STUDIO } from './env.mjs';

export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
  if (r.error) throw r.error;
  return r;
}
export function which(cmd) {
  const r = spawnSync('sh', ['-c', `command -v ${cmd}`], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}
export function ffprobeJson(file) {
  const r = run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]);
  if (r.status !== 0) throw new Error(`ffprobe : ${r.stderr.trim()}`);
  return JSON.parse(r.stdout);
}
export function mediaDuration(file) {
  return Number(ffprobeJson(file).format.duration);
}
export const PY = path.join(STUDIO, '.venv/bin/python');
export const hasPy = () => existsSync(PY);
/** Lance un script Python du studio ; renvoie le JSON imprimé sur stdout. */
export function py(script, args, { inherit = false } = {}) {
  if (!hasPy()) throw new Error('environnement Python absent : lancez `npm run doctor -- --fix`');
  const r = run(PY, ['-I', path.join(STUDIO, 'scripts/py', script), ...args], {
    stdio: ['ignore', 'pipe', inherit ? 'inherit' : 'pipe'], env: process.env,
  });
  if (r.status !== 0) throw new Error(`${script} : ${(r.stderr || '').trim().split('\n').slice(-3).join(' | ')}`);
  return JSON.parse(r.stdout);
}
export function spawnP(cmd, args, opts = {}) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { stdio: 'inherit', ...opts });
    p.on('error', rej);
    p.on('close', (c) => (c === 0 ? res() : rej(new Error(`${cmd} a échoué (${c})`))));
  });
}
