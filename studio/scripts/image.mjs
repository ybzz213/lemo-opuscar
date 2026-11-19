#!/usr/bin/env node
/*
 Illustrations versionnées, remplaçables une par une (aucun code à modifier, seul le manifeste change).
   npm run image -- --project clip84 --list
   npm run image -- --project clip84 --add scene-01 --prompt "..." --at 12.5 --until 20
   npm run image -- --project clip84 --id scene-01            (génère / régénère -> nouvelle version)
   npm run image -- --project clip84 --id scene-01 --prompt "nouveau prompt"
   npm run image -- --project clip84 --id scene-01 --use 2    (revient à la version 2)
   npm run image -- --project clip84 --id scene-01 --file mon_dessin.png   (votre propre image)
   npm run image -- --project clip84 --missing                (génère toutes celles qui manquent)
 Ensuite : npm run render -- --project clip84 (ou --from 12 --to 20 pour vérifier le passage).
*/
import { existsSync, copyFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { env } from './lib/env.mjs';
import { parseArgs, die } from './lib/args.mjs';
import { projectName, projectDir, readJson, writeJson } from './lib/project.mjs';

const args = parseArgs();
const name = projectName(args);
const dir = projectDir(name);
const mPath = path.join(dir, 'illustrations.json');
const m = readJson(mPath, {
  character: { name: 'Mascotte', description: 'À DÉFINIR : décrire la mascotte (voir CLAUDE.md)', refImages: ['character/ref.png'] },
  style: 'flat 2D vector illustration, bold clean outlines, limited palette, no text, no watermark',
  size: env('IMAGE_SIZE', '1536x1024'),
  items: [],
});
const save = () => writeJson(mPath, m);

if (args.list) {
  if (!m.items.length) console.log('(aucune illustration)');
  for (const it of m.items) console.log(`${it.id.padEnd(14)} v${it.version ?? 0}  ${it.file ?? '—'}  ${it.at ?? '?'}→${it.until ?? '?'} s  ${it.prompt.slice(0, 60)}`);
  process.exit(0);
}
if (args.add) {
  if (m.items.some((i) => i.id === args.add)) die(`${args.add} existe déjà`);
  m.items.push({ id: args.add, prompt: String(args.prompt || ''), at: num(args.at), until: num(args.until), version: 0, file: null });
  save(); console.log(`+ ${args.add} ajouté`);
  if (!args.generate) process.exit(0);
  args.id = args.add;
}

const targets = args.missing ? m.items.filter((i) => !i.file || !existsSync(path.join(dir, i.file))) : [m.items.find((i) => i.id === args.id)];
if (!targets[0]) die(args.id ? `illustration inconnue : ${args.id} (--list)` : 'précisez --id, --add ou --missing');

for (const it of targets) {
  if (typeof args.prompt === 'string' && !args.add) it.prompt = args.prompt;
  if (args.at !== undefined) it.at = num(args.at);
  if (args.until !== undefined) it.until = num(args.until);
  if (args.use) {
    const f = readdirSync(path.join(dir, 'images')).find((n) => n.startsWith(`${it.id}.v${args.use}.`));
    if (!f) die(`version ${args.use} introuvable pour ${it.id}`);
    it.file = `images/${f}`; it.version = Number(args.use); save();
    console.log(`✓ ${it.id} -> ${it.file}`); continue;
  }
  const versions = readdirSync(path.join(dir, 'images')).map((n) => n.match(new RegExp(`^${it.id}\\.v(\\d+)\\.`))).filter(Boolean).map((x) => +x[1]);
  const v = Math.max(0, ...versions) + 1;
  if (args.file) {
    const src = path.resolve(process.env.INIT_CWD || process.cwd(), args.file);
    if (!existsSync(src)) die(`introuvable : ${src}`);
    it.file = `images/${it.id}.v${v}${path.extname(src)}`;
    copyFileSync(src, path.join(dir, it.file));
    it.provider = 'fichier';
  } else {
    const providerName = String(args.provider || env('IMAGE_PROVIDER', 'placeholder'));
    const provider = await import(`./lib/image-providers/${providerName}.mjs`).catch(() => die(`fournisseur inconnu : ${providerName}`));
    if (!it.prompt) die(`${it.id} n'a pas de prompt (--prompt "...")`);
    const prompt = [it.prompt, `Main character: ${m.character.description}`, `Style: ${m.style}`].join('\n');
    const file = `images/${it.id}.v${v}.${provider.ext}`;
    console.log(`• ${it.id} v${v} (${providerName}) …`);
    await provider.generate({ id: it.id, prompt, size: m.size, outFile: path.join(dir, file), refImages: (m.character.refImages || []).map((r) => path.join(dir, r)) });
    it.file = file; it.provider = providerName;
  }
  it.version = v; save();
  console.log(`✓ ${it.id} -> ${it.file} (les versions précédentes restent dans images/)`);
}
function num(x) { return x === undefined || x === true ? null : Number(x); }
