#!/usr/bin/env node
/*
 Contrôle qualité d'une vidéo rendue. Appelé automatiquement par `npm run render`.
   npm run qc -- --project clip84 [--file out/clip84/clip84.mp4] [--partial]
 Sortie : out/<projet>/qc-report.json ; code 1 si un contrôle ÉCHOUE.
*/
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { parseArgs, die } from './lib/args.mjs';
import { projectName, projectDir, outDir, writeJson } from './lib/project.mjs';
import { buildProps } from './lib/props.mjs';
import { ffprobeJson, run } from './lib/proc.mjs';
import { validateCaptions } from './lib/validate.mjs';

const args = parseArgs();
const name = projectName(args);
const dir = projectDir(name);
const props = buildProps(dir);
const file = path.resolve(args.file || path.join(outDir(name), `${name}.mp4`));
if (!existsSync(file)) die(`vidéo introuvable : ${file}`);
const partial = Boolean(args.partial);
const results = [];
const check = (id, status, detail) => results.push({ id, status, detail });
const frame = 1 / props.fps;

// 1. intégrité : décodage complet
const dec = run('ffmpeg', ['-v', 'error', '-i', file, '-f', 'null', '-']);
const decErr = dec.stderr.trim();
check('décodage', decErr ? 'FAIL' : 'OK', decErr ? decErr.split('\n').slice(0, 3).join(' | ') : 'aucune erreur de décodage');

// 2. flux vidéo
const info = ffprobeJson(file);
const vs = info.streams.find((s) => s.codec_type === 'video');
const as = info.streams.find((s) => s.codec_type === 'audio');
if (!vs) { check('vidéo', 'FAIL', 'aucune piste vidéo'); finish(); }
const [n, d] = vs.r_frame_rate.split('/').map(Number);
const fps = n / d;
const dimsOk = partial ? Math.abs(vs.width / vs.height - props.width / props.height) < 0.01 : vs.width === props.width && vs.height === props.height;
check('dimensions', dimsOk ? 'OK' : 'FAIL', `${vs.width}×${vs.height} (attendu ${props.width}×${props.height}${partial ? ', ratio seul en partiel' : ''})`);
check('cadence', Math.abs(fps - props.fps) < 0.01 ? 'OK' : 'FAIL', `${fps.toFixed(3)} i/s (attendu ${props.fps})`);
check('codec', vs.codec_name === 'h264' && vs.pix_fmt === 'yuv420p' && vs.color_range !== 'pc' ? 'OK' : 'FAIL', `${vs.codec_name} ${vs.profile ?? ''} ${vs.pix_fmt} ${vs.color_space ?? ''} (attendu h264 yuv420p bt709 plage TV, lisible partout)`);
const vDur = Number(vs.duration ?? info.format.duration);
if (!partial) check('durée', Math.abs(vDur - props.duration) <= frame + 0.05 ? 'OK' : 'FAIL', `${vDur.toFixed(3)} s (attendu ${props.duration.toFixed(3)} s)`);
const vbr = Number(vs.bit_rate || info.format.bit_rate) / 1e6;
// le 2D en aplats se compresse très bien : ~1,5 Mb/s en CRF 18 est normal à 1080p
const minBr = (props.width * props.height) / (1920 * 1080) * 1;
if (!partial) check('débit vidéo', vbr >= minBr ? 'OK' : 'WARN', `${vbr.toFixed(1)} Mb/s (seuil ${minBr.toFixed(1)} Mb/s)`);

// 3. audio et synchronisation
if (!props.audio) {
  check('audio', 'WARN', 'projet sans audio : vidéo muette (prévisualisation)');
} else if (!as) {
  check('audio', 'FAIL', 'le projet a une musique mais la vidéo n\'a pas de piste audio');
} else {
  check('audio', as.codec_name === 'aac' && Number(as.sample_rate) >= 44100 && as.channels === 2 ? 'OK' : 'WARN', `${as.codec_name} ${as.sample_rate} Hz ${as.channels} canaux ${Math.round(as.bit_rate / 1000)} kb/s`);
  const aDur = Number(as.duration);
  check('durée A/V', Math.abs(aDur - vDur) <= 0.05 ? 'OK' : 'FAIL', `audio ${aDur.toFixed(3)} s / vidéo ${vDur.toFixed(3)} s (écart ${((aDur - vDur) * 1000).toFixed(0)} ms, tolérance 50 ms)`);
  const st = Math.abs(Number(as.start_time) - Number(vs.start_time));
  check('départ A/V', st <= 0.01 ? 'OK' : 'FAIL', `écart des points de départ ${(st * 1000).toFixed(1)} ms`);
  if (!partial) {
    const off = audioOffsetMs(path.join(dir, props.audio), file);
    check('synchro musique', off === null ? 'WARN' : Math.abs(off) <= 20 ? 'OK' : 'FAIL',
      off === null ? 'mesure impossible (passage trop silencieux)' : `décalage mesuré ${off} ms entre la musique source et la vidéo (tolérance 20 ms)`);
    const lr = run('ffmpeg', ['-nostats', '-i', file, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
    const I = Number(lr.match(/I:\s+(-?[\d.]+) LUFS/g)?.at(-1)?.match(/-?[\d.]+/)[0]);
    const TP = Number(lr.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.at(-1)?.match(/-?[\d.]+/)[0]);
    check('volume', TP <= -0.5 ? 'OK' : 'WARN', `${I} LUFS intégré, crête vraie ${TP} dBTP (plateformes : ≈ −14 LUFS, crête ≤ −1 dBTP)`);
  }
}

// 4. image : noirs et gels
const bd = run('ffmpeg', ['-v', 'info', '-nostats', '-i', file, '-vf', 'blackdetect=d=1:pix_th=0.05,freezedetect=n=-60dB:d=3', '-an', '-f', 'null', '-']).stderr;
const blacks = [...bd.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => `${(+m[1]).toFixed(1)}–${(+m[2]).toFixed(1)} s`);
const freezes = [...bd.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => `${(+m[1]).toFixed(1)} s`);
check('écrans noirs', blacks.length ? 'WARN' : 'OK', blacks.length ? `noir ≥ 1 s à ${blacks.join(', ')}` : 'aucun');
check('images figées', freezes.length ? 'WARN' : 'OK', freezes.length ? `image figée ≥ 3 s à partir de ${freezes.join(', ')}` : 'aucune');

// 5. sous-titres
const vc = validateCaptions({ lines: props.captions }, { audioDuration: props.audio ? props.duration : null });
check('sous-titres', vc.ok ? (vc.warnings.length ? 'WARN' : 'OK') : 'FAIL', [...vc.errors, ...vc.warnings].slice(0, 4).join(' ; ') || `${props.captions.length} lignes cohérentes`);
check('timings paroles', props.captionSource === 'estimate' ? 'WARN' : 'OK', props.captionSource === 'estimate' ? 'estimés (pas alignés sur la voix)' : `alignés (${props.captionSource})`);

finish();

function finish() {
  const icon = { OK: '✓', WARN: '!', FAIL: '✗' };
  console.log(`\nContrôle qualité — ${path.basename(file)} (${(statSync(file).size / 1e6).toFixed(1)} Mo)`);
  for (const r of results) console.log(`  ${icon[r.status]} ${r.id.padEnd(16)} ${r.detail}`);
  const fails = results.filter((r) => r.status === 'FAIL').length;
  const report = path.join(outDir(name), 'qc-report.json');
  writeJson(report, { file, date: new Date().toISOString(), partial, pass: fails === 0, results });
  console.log(fails ? `✗ ${fails} contrôle(s) en échec — rapport : ${report}` : `✓ vidéo conforme — rapport : ${report}`);
  process.exit(fails ? 1 : 0);
}

/** Décalage (ms) entre la musique source et la piste de la vidéo, par corrélation des enveloppes (30 premières s). */
function audioOffsetMs(src, vid) {
  const env = (f) => {
    const r = run('ffmpeg', ['-v', 'error', '-i', f, '-t', '30', '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { encoding: 'buffer' });
    const s = new Int16Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 2));
    const e = new Float32Array(Math.floor(s.length / 8));
    for (let i = 0; i < e.length; i++) { let a = 0; for (let k = 0; k < 8; k++) a += Math.abs(s[i * 8 + k]); e[i] = a; }
    // dérivée positive : marque les attaques, insensible au niveau
    for (let i = e.length - 1; i > 0; i--) e[i] = Math.max(0, e[i] - e[i - 1]);
    return e;
  };
  const a = env(src), b = env(vid);
  const n = Math.min(a.length, b.length), L = 300;
  if (n < 2000) return null;
  let best = 0, bestLag = 0, base = 0;
  for (let lag = -L; lag <= L; lag++) {
    let s = 0;
    for (let i = L; i < n - L; i++) s += a[i] * b[i + lag];
    if (lag === 0) base = s;
    if (s > best) { best = s; bestLag = lag; }
  }
  return best > 0 ? bestLag : null; // 1 échantillon d'enveloppe = 1 ms
}
