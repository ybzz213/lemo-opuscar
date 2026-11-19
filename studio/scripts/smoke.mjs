#!/usr/bin/env node
// Test de bout en bout (≈ 1 min) : audio de test → beats → captions → rendu → QC complet (synchro comprise).
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { STUDIO } from './lib/env.mjs';
import { PROJECTS, writeJson, DEFAULT_PROJECT } from './lib/project.mjs';
import { run, spawnP, hasPy } from './lib/proc.mjs';

const name = '_smoke';
const dir = path.join(PROJECTS, name);
rmSync(dir, { recursive: true, force: true });
mkdirSync(path.join(dir, 'images'), { recursive: true });
writeJson(path.join(dir, 'project.json'), { ...DEFAULT_PROJECT, title: 'smoke', width: 640, height: 360, introSec: 0.5, audio: 'audio.wav' });
writeFileSync(path.join(dir, 'paroles.txt'), '[Couplet]\nUn deux trois quatre (ouais)\nCinq six sept huit\n');
// 6 s : clic toutes les 0,5 s (120 BPM) sur une nappe grave
const r = run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=110:d=6', '-f', 'lavfi', '-i', "aevalsrc='if(lt(mod(t,0.5),0.03),sin(2*PI*1500*t),0)':d=6:s=48000",
  '-filter_complex', '[0][1]amix=inputs=2:normalize=0,volume=0.5,aformat=channel_layouts=stereo', '-ar', '48000', path.join(dir, 'audio.wav')]);
if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
const node = (s, ...a) => spawnP(process.execPath, [path.join(STUDIO, 'scripts', s), '--project', name, ...a]);
try {
  if (hasPy()) await node('beats.mjs');
  await node('captions.mjs', '--mode', 'estimate');
  await node('image.mjs', '--add', 'fond', '--prompt', 'test', '--at', '1', '--until', '4', '--generate', '--provider', 'placeholder');
  await node('render.mjs');
  console.log('✓ smoke test réussi');
  rmSync(dir, { recursive: true, force: true });
  rmSync(path.join(STUDIO, 'out', name), { recursive: true, force: true });
} catch (e) { console.error(`✗ smoke test : ${e.message} (fichiers gardés dans projects/${name})`); process.exit(1); }
