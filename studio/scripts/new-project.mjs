#!/usr/bin/env node
// npm run new -- clip84
import { parseArgs } from './lib/args.mjs';
import { projectName, projectDir } from './lib/project.mjs';
const name = projectName(parseArgs());
projectDir(name, { create: true });
console.log(`→ npm run audio -- --project ${name} --file <musique>\n→ npm run captions -- --project ${name} --from paroles.txt`);
