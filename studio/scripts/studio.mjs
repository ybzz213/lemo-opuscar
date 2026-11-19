#!/usr/bin/env node
// npm run studio -- --project clip84   : aperçu interactif Remotion (http://localhost:3000)
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { STUDIO } from './lib/env.mjs';
import { parseArgs } from './lib/args.mjs';
import { projectName, projectDir, outDir } from './lib/project.mjs';
import { buildProps } from './lib/props.mjs';
import { findBrowser } from './lib/browser.mjs';
import { spawnP } from './lib/proc.mjs';

const name = projectName(parseArgs());
const dir = projectDir(name);
const propsFile = path.join(outDir(name), 'props.json');
writeFileSync(propsFile, JSON.stringify(buildProps(dir)));
const b = findBrowser();
await spawnP(path.join(STUDIO, 'node_modules/.bin/remotion'), ['studio', 'src/index.ts', `--public-dir=${dir}`, `--props=${propsFile}`, ...(b ? [`--browser-executable=${b}`] : [])], { cwd: STUDIO });
