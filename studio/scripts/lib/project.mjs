import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { STUDIO } from './env.mjs';
import { die } from './args.mjs';

export const PROJECTS = path.join(STUDIO, 'projects');
export const OUT = path.join(STUDIO, 'out');
const AUDIO_EXT = ['.wav', '.mp3', '.m4a', '.aac', '.flac', '.ogg', '.opus'];

export const DEFAULT_PROJECT = {
  title: '',
  width: 1920,
  height: 1080,
  fps: 30,
  audio: null,            // nom du fichier dans le dossier projet
  audioOffsetMs: 0,       // décale toutes les paroles (+ = plus tard)
  introSec: 2,            // estimation sans audio : silence avant la 1re ligne
  syllablesPerSec: 5.5,   // estimation sans audio : débit (rap ≈ 5–7, chanson ≈ 3–4)
  lyrics: 'paroles.txt',
  language: 'fr',
  theme: 'default',
};

export function projectName(args) {
  const n = args.project || args.p || args._[0];
  if (!n || n === true) die('précisez --project <nom>');
  if (!/^[\w.-]+$/.test(n)) die(`nom de projet invalide : ${n}`);
  return n;
}
export function projectDir(name, { create = false } = {}) {
  const dir = path.join(PROJECTS, name);
  if (!existsSync(dir)) {
    if (!create) die(`projet introuvable : projects/${name} (créez-le : npm run new -- ${name})`);
    mkdirSync(path.join(dir, 'images'), { recursive: true });
    mkdirSync(path.join(dir, 'character'), { recursive: true });
    writeJson(path.join(dir, 'project.json'), { ...DEFAULT_PROJECT, title: name });
    console.log(`+ projet créé : projects/${name}`);
  }
  return dir;
}
export const readJson = (f, d = null) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d);
export const writeJson = (f, o) => writeFileSync(f, JSON.stringify(o, null, 2) + '\n');

export function loadProject(dir) {
  return { ...DEFAULT_PROJECT, ...readJson(path.join(dir, 'project.json'), {}) };
}
export function saveProject(dir, p) { writeJson(path.join(dir, 'project.json'), p); }

export function findAudio(dir, project) {
  if (project.audio && existsSync(path.join(dir, project.audio))) return project.audio;
  const f = readdirSync(dir).find((n) => AUDIO_EXT.includes(path.extname(n).toLowerCase()));
  return f || null;
}
export function outDir(name) {
  const d = path.join(OUT, name);
  mkdirSync(d, { recursive: true });
  return d;
}
