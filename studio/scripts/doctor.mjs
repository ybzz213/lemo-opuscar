#!/usr/bin/env node
// npm run doctor            vérifie chaque outil réellement (versions, encodeurs, navigateur, Python, clés, réseau)
// npm run doctor -- --fix   installe ce qui manque côté projet (npm ci, .venv Python)
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { STUDIO, hasKey } from './lib/env.mjs';
import { parseArgs } from './lib/args.mjs';
import { run, which, PY, hasPy } from './lib/proc.mjs';
import { findBrowser } from './lib/browser.mjs';

const args = parseArgs();
const rows = [];
const row = (s, name, detail) => rows.push([s, name, detail]);
const ver = (cmd, a = ['--version']) => { try { return run(cmd, a).stdout.split('\n')[0].trim(); } catch { return null; } };

const major = Number(process.versions.node.split('.')[0]);
row(major >= 20 ? 'OK' : 'FAIL', 'Node.js', `${process.versions.node} (≥ 20 requis, LTS conseillée)`);
row(which('git') ? 'OK' : 'FAIL', 'Git', ver('git') ?? 'absent');
for (const t of ['ffmpeg', 'ffprobe']) row(which(t) ? 'OK' : 'FAIL', t, ver(t, ['-version'])?.replace(/ Copyright.*/, '') ?? 'absent — installez FFmpeg ≥ 6');
if (which('ffmpeg')) {
  const enc = run('ffmpeg', ['-hide_banner', '-encoders']).stdout;
  const need = ['libx264', 'aac'];
  const miss = need.filter((e) => !new RegExp(`\\s${e}\\s`).test(enc));
  row(miss.length ? 'FAIL' : 'OK', 'encodeurs', miss.length ? `manquants : ${miss.join(', ')}` : `libx264, aac${/libx265/.test(enc) ? ', libx265' : ''}${/libvpx-vp9/.test(enc) ? ', vp9' : ''}`);
  const flt = run('ffmpeg', ['-hide_banner', '-filters']).stdout;
  row(['ebur128', 'blackdetect', 'freezedetect'].every((f) => flt.includes(f)) ? 'OK' : 'WARN', 'filtres QC', 'ebur128, blackdetect, freezedetect');
}

const pkg = JSON.parse(readFileSync(path.join(STUDIO, 'package.json'), 'utf8'));
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
const missing = [];
for (const [name, want] of Object.entries(deps)) {
  const f = path.join(STUDIO, 'node_modules', name, 'package.json');
  const got = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).version : null;
  if (!got) missing.push(name);
  if (['remotion', 'gsap', 'react', 'typescript'].includes(name)) row(got === want ? 'OK' : got ? 'WARN' : 'FAIL', name, got ? `${got}${got !== want ? ` (attendu ${want})` : ''}` : 'non installé');
}
const remVers = Object.keys(deps).filter((d) => d === 'remotion' || d.startsWith('@remotion/')).map((d) => deps[d]);
row(new Set(remVers).size === 1 ? 'OK' : 'FAIL', 'versions Remotion', new Set(remVers).size === 1 ? `toutes alignées (${remVers[0]})` : 'paquets @remotion/* désalignés');
if (missing.length) row('FAIL', 'node_modules', `manquants : ${missing.join(', ')} → npm run doctor -- --fix`);

const br = findBrowser();
row(br ? 'OK' : 'WARN', 'navigateur rendu', br ?? 'aucun chrome-headless-shell local : Remotion le téléchargera au 1er rendu (réseau requis)');

if (hasPy()) {
  const r = run(PY, ['-c', 'import importlib.metadata as m,json;print(json.dumps({p:(m.version(p) if p in {d.metadata["Name"].lower() for d in m.distributions()} else None) for p in ["librosa","numpy","faster-whisper","openai","whisperx"]}))']);
  const v = JSON.parse(r.stdout || '{}');
  row(v.librosa ? 'OK' : 'FAIL', 'librosa (rythme)', v.librosa ?? 'absent');
  row(v['faster-whisper'] ? 'OK' : 'WARN', 'faster-whisper', v['faster-whisper'] ? `${v['faster-whisper']} (modèle téléchargé depuis huggingface.co au 1er usage)` : 'absent');
  row(v.openai ? 'OK' : 'WARN', 'SDK openai (Python)', v.openai ?? 'absent');
  row(v.whisperx ? 'OK' : 'INFO', 'WhisperX', v.whisperx ?? 'non installé (facultatif, voir skill audio-analysis)');
} else row('FAIL', 'Python .venv', 'absent → npm run doctor -- --fix');

row(hasKey('OPENAI_API_KEY') ? 'OK' : 'INFO', 'OPENAI_API_KEY', hasKey('OPENAI_API_KEY') ? 'présente (valeur non affichée)' : 'absente : transcription locale et images placeholder');
row(existsSync(path.join(STUDIO, '.env')) ? 'OK' : 'INFO', '.env', existsSync(path.join(STUDIO, '.env')) ? 'présent (ignoré par git)' : 'absent : cp .env.example .env');
const ignored = run('git', ['check-ignore', '-q', path.join(STUDIO, '.env')], { cwd: STUDIO }).status === 0;
row(ignored ? 'OK' : 'FAIL', '.env ignoré par git', ignored ? 'oui' : 'NON : risque de publier une clé');

if (!args.offline) {
  for (const [host, why] of [['api.openai.com', 'transcription / images OpenAI'], ['huggingface.co', 'modèles Whisper locaux'], ['registry.npmjs.org', 'paquets npm']]) {
    const r = run('curl', ['-s', '-o', '/dev/null', '-m', '6', '-w', '%{http_code}', `https://${host}`]);
    const ok = r.stdout !== '000';
    row(ok ? 'OK' : 'WARN', `réseau ${host}`, ok ? `joignable (${why})` : `injoignable : ${why} indisponible`);
  }
}

if (args.fix) {
  if (missing.length || !existsSync(path.join(STUDIO, 'node_modules'))) run('npm', ['ci'], { cwd: STUDIO, stdio: 'inherit' });
  if (!hasPy()) {
    run('python3', ['-m', 'venv', path.join(STUDIO, '.venv')], { stdio: 'inherit' });
    run(PY, ['-m', 'pip', 'install', '-r', path.join(STUDIO, 'requirements.txt')], { stdio: 'inherit' });
  }
  console.log('→ relancez npm run doctor');
}

const icon = { OK: '✓', WARN: '!', FAIL: '✗', INFO: '·' };
for (const [s, n, d] of rows) console.log(`${icon[s]} ${n.padEnd(22)} ${d}`);
const fails = rows.filter((r) => r[0] === 'FAIL').length;
console.log(fails ? `\n✗ ${fails} problème(s) bloquant(s)` : '\n✓ environnement prêt');
process.exit(fails ? 1 : 0);
