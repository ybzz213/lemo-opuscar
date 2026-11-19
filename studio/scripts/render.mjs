#!/usr/bin/env node
/*
 npm run render -- --project clip84                 rendu final 1080p H.264 + AAC, puis contrôle qualité
   --draft                 540p, rapide, pour relire le montage
   --from 12 --to 20       ne rend que ce passage (secondes) -> out/<projet>/<projet>_12-20.mp4
   --still 15.2            une image PNG à cet instant
   --no-qc                 sans contrôle qualité
*/
import path from 'node:path';
import os from 'node:os';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { STUDIO, env } from './lib/env.mjs';
import { parseArgs, die } from './lib/args.mjs';
import { projectName, projectDir, outDir } from './lib/project.mjs';
import { buildProps } from './lib/props.mjs';
import { findBrowser } from './lib/browser.mjs';
import { validateCaptions } from './lib/validate.mjs';
import { spawnP } from './lib/proc.mjs';

const args = parseArgs();
const name = projectName(args);
const dir = projectDir(name);
const props = buildProps(dir);
const v = validateCaptions({ lines: props.captions }, { audioDuration: props.audio ? props.duration : null });
if (!v.ok) { v.errors.forEach((e) => console.error(`✗ ${e}`)); die('corrigez captions.json avant le rendu'); }
if (!props.audio) console.warn('! pas d\'audio : rendu muet de prévisualisation (timings estimés)');
if (props.captionSource === 'estimate' && props.audio) console.warn('! timings des paroles estimés, pas alignés sur la voix');

const browserExecutable = findBrowser();
const t0 = Date.now();
console.log('• bundle …');
const serveUrl = await bundle({ entryPoint: path.join(STUDIO, 'src/index.ts'), publicDir: dir, onProgress: () => {} });
const composition = await selectComposition({ serveUrl, id: 'LyricVideo', inputProps: props, browserExecutable, logLevel: 'error' });
const out = outDir(name);
const fps = composition.fps;
const chromiumOptions = { gl: 'swangle' };

if (args.still !== undefined) {
  const file = path.join(out, `${name}_${args.still}s.png`);
  await renderStill({ serveUrl, composition, inputProps: props, frame: Math.round(Number(args.still) * fps), output: file, browserExecutable, chromiumOptions, logLevel: 'error' });
  console.log(`✓ ${path.relative(process.cwd(), file)}`); process.exit(0);
}

let frameRange = null, suffix = '';
if (args.from !== undefined || args.to !== undefined) {
  const a = Math.max(0, Math.round(Number(args.from ?? 0) * fps));
  const b = Math.min(composition.durationInFrames - 1, Math.round(Number(args.to ?? props.duration) * fps) - 1);
  frameRange = [a, b]; suffix = `_${args.from ?? 0}-${args.to ?? 'fin'}`;
}
const draft = Boolean(args.draft);
const file = path.join(out, `${name}${suffix}${draft ? '_draft' : ''}.mp4`);
let last = -1;
await renderMedia({
  serveUrl, composition, inputProps: props, codec: 'h264', outputLocation: file, browserExecutable, chromiumOptions,
  frameRange, scale: draft ? 0.5 : 1, crf: draft ? 28 : 18, pixelFormat: 'yuv420p', x264Preset: draft ? 'veryfast' : 'medium',
  audioCodec: 'aac', audioBitrate: '320k', muted: !props.audio, colorSpace: 'bt709', logLevel: 'error',
  concurrency: Number(env('RENDER_CONCURRENCY')) || Math.max(1, Math.floor(os.cpus().length / 2) + 1),
  onProgress: ({ progress }) => { const p = Math.floor(progress * 20); if (p !== last) { last = p; process.stdout.write(`\r• rendu ${(progress * 100).toFixed(0)} %   `); } },
});
console.log(`\n✓ ${path.relative(process.cwd(), file)} en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
if (!args['no-qc']) {
  const qcArgs = ['--project', name, '--file', file];
  if (frameRange || draft) qcArgs.push('--partial');
  await spawnP(process.execPath, [path.join(STUDIO, 'scripts/qc.mjs'), ...qcArgs]).catch(() => process.exit(2));
}
