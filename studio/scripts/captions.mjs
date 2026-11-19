#!/usr/bin/env node
// npm run captions -- --project clip84 --from paroles.txt [--mode auto|openai|faster-whisper|whisperx|estimate] [--force]
import { existsSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { env, hasKey } from './lib/env.mjs';
import { parseArgs, die } from './lib/args.mjs';
import { projectName, projectDir, loadProject, saveProject, findAudio, readJson, writeJson } from './lib/project.mjs';
import { mediaDuration, py, hasPy } from './lib/proc.mjs';
import { parseLyrics, estimateTimings, alignToTranscript, tidy, toSrt, toLrc, r3 } from './lib/lyrics.mjs';
import { validateCaptions } from './lib/validate.mjs';

const args = parseArgs();
const name = projectName(args);
const dir = projectDir(name, { create: true });
const project = loadProject(dir);

// 1. paroles : --from (chemin depuis le dossier courant, puis depuis le projet), sinon project.lyrics
let lyricsPath = path.join(dir, project.lyrics);
if (args.from) {
  const cands = [path.resolve(process.env.INIT_CWD || process.cwd(), args.from), path.resolve(args.from), path.join(dir, args.from)];
  const src = cands.find(existsSync);
  if (!src) die(`paroles introuvables : ${args.from} (cherché dans ${[...new Set(cands)].join(', ')})`);
  if (path.resolve(src) !== path.resolve(lyricsPath)) { copyFileSync(src, lyricsPath); console.log(`+ paroles copiées dans projects/${name}/${project.lyrics}`); }
}
if (!existsSync(lyricsPath)) die(`pas de paroles : passez --from <fichier.txt>`);
const lines = parseLyrics(readFileSync(lyricsPath, 'utf8'));
if (!lines.length) die('le fichier de paroles est vide');
console.log(`• ${lines.length} lignes, ${lines.reduce((a, l) => a + l.words.length, 0)} mots`);

// 2. audio
const audio = findAudio(dir, project);
const audioDuration = audio ? mediaDuration(path.join(dir, audio)) : null;
if (audio && project.audio !== audio) { project.audio = audio; saveProject(dir, project); }
console.log(audio ? `• audio : ${audio} (${audioDuration.toFixed(2)} s)` : '• pas d\'audio dans le projet : timings ESTIMÉS (ajoutez la musique puis relancez)');

// 3. choix de la méthode
let mode = args.mode || env('TRANSCRIBE_BACKEND', 'auto');
if (!audio) mode = 'estimate';
else if (mode === 'auto') mode = hasKey('OPENAI_API_KEY') ? 'openai' : hasPy() ? 'faster-whisper' : 'estimate';
if (mode === 'openai' && !hasKey('OPENAI_API_KEY')) die('OPENAI_API_KEY absente de studio/.env');

let result, source = mode, coverage = null;
if (mode !== 'estimate') {
  try {
    console.log(`• transcription (${mode}) … cela peut prendre quelques minutes`);
    const prompt = lines.map((l) => l.text).join(' ');
    const t = py('transcribe.py', [path.join(dir, audio), mode, project.language, prompt], { inherit: true });
    ({ lines: result, coverage } = alignToTranscript(lines, t.words));
    console.log(`• alignement : ${(coverage * 100).toFixed(0)} % des mots retrouvés dans la voix`);
    if (coverage < 0.4) { console.warn('! alignement trop faible : repli sur l\'estimation'); result = null; }
  } catch (e) {
    console.warn(`! transcription impossible (${e.message}) : repli sur l'estimation`);
  }
}
if (!result) {
  source = 'estimate';
  result = estimateTimings(lines, { start: project.introSec, syllablesPerSec: project.syllablesPerSec, total: audioDuration });
}

// 4. décalage global, lignes verrouillées, nettoyage
const off = (project.audioOffsetMs || 0) / 1000;
if (off) for (const l of result) { l.start = r3(l.start + off); l.end = r3(l.end + off); for (const w of l.words) { w.start = r3(w.start + off); w.end = r3(w.end + off); } }
const capPath = path.join(dir, 'captions.json');
const old = readJson(capPath);
if (old && !args.force) {
  let kept = 0;
  for (const l of old.lines.filter((x) => x.locked)) {
    const i = result.findIndex((x) => x.id === l.id && x.text === l.text);
    if (i >= 0) { result[i] = l; kept++; }
  }
  if (kept) console.log(`• ${kept} ligne(s) verrouillée(s) conservée(s)`);
}
tidy(result, { audioEnd: audioDuration ?? Infinity });

const captions = {
  version: 1, source, coverage: coverage && r3(coverage), audio, audioDuration: audioDuration && r3(audioDuration),
  duration: r3(Math.max(audioDuration ?? 0, result.at(-1).end + 2)),
  generatedAt: new Date().toISOString(), lines: result,
};
const v = validateCaptions(captions, { audioDuration });
v.warnings.slice(0, 8).forEach((w) => console.warn(`! ${w}`));
if (!v.ok) { v.errors.forEach((e) => console.error(`✗ ${e}`)); die('sous-titres invalides'); }
writeJson(capPath, captions);
writeFileSync(path.join(dir, 'captions.srt'), toSrt(result));
writeFileSync(path.join(dir, 'captions.lrc'), toLrc(result));
console.log(`✓ projects/${name}/captions.json (+ .srt, .lrc) — source : ${source}, durée ${captions.duration} s`);
