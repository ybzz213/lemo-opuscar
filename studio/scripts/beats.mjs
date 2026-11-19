#!/usr/bin/env node
// npm run beats -- --project clip84
import path from 'node:path';
import { parseArgs, die } from './lib/args.mjs';
import { projectName, projectDir, loadProject, findAudio, writeJson } from './lib/project.mjs';
import { py } from './lib/proc.mjs';

const args = parseArgs();
const name = projectName(args);
const dir = projectDir(name);
const project = loadProject(dir);
const audio = findAudio(dir, project);
if (!audio) die(`pas d'audio dans projects/${name} : npm run audio -- --project ${name} --file <musique>`);
console.log(`• analyse rythmique de ${audio} …`);
const b = py('beats.py', [path.join(dir, audio), String(project.fps)]);
writeJson(path.join(dir, 'beats.json'), b);
console.log(`✓ beats.json : ${b.bpm} BPM, ${b.beats.length} temps, ${b.downbeats.length} mesures, ${b.onsets.length} attaques`);
