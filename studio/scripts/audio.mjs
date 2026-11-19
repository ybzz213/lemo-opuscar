#!/usr/bin/env node
// npm run audio -- --project clip84 --file ~/musique/titre.mp3   (importe, mesure, lance l'analyse rythmique)
import { copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { parseArgs, die } from './lib/args.mjs';
import { projectName, projectDir, loadProject, saveProject } from './lib/project.mjs';
import { ffprobeJson, hasPy, spawnP } from './lib/proc.mjs';

const args = parseArgs();
const name = projectName(args);
const dir = projectDir(name, { create: true });
if (!args.file) die('précisez --file <musique>');
const src = path.resolve(process.env.INIT_CWD || process.cwd(), args.file);
if (!existsSync(src)) die(`fichier introuvable : ${src}`);
const info = ffprobeJson(src);
const a = info.streams.find((s) => s.codec_type === 'audio');
if (!a) die('ce fichier ne contient pas de piste audio');
const dest = 'audio' + path.extname(src).toLowerCase();
copyFileSync(src, path.join(dir, dest));
const p = loadProject(dir);
p.audio = dest;
saveProject(dir, p);
const dur = Number(info.format.duration);
console.log(`✓ ${dest} : ${dur.toFixed(2)} s, ${a.codec_name}, ${a.sample_rate} Hz, ${a.channels} canaux`);
if (Number(a.sample_rate) < 44100) console.warn('! fréquence < 44,1 kHz : qualité audio limitée');
if (hasPy()) await spawnP(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), 'beats.mjs'), '--project', name]);
console.log(`→ ensuite : npm run captions -- --project ${name}`);
