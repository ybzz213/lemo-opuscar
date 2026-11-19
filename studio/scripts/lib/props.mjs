// Rassemble tout ce que la vidéo lit : c'est la seule entrée de la composition Remotion.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { loadProject, findAudio, readJson } from './project.mjs';
import { mediaDuration } from './proc.mjs';
import { die } from './args.mjs';

export function buildProps(dir) {
  const project = loadProject(dir);
  const captions = readJson(path.join(dir, 'captions.json'));
  if (!captions) die(`pas de captions.json : npm run captions -- --project ${path.basename(dir)} --from paroles.txt`);
  const audio = findAudio(dir, project);
  const audioDuration = audio ? mediaDuration(path.join(dir, audio)) : null;
  const beats = readJson(path.join(dir, 'beats.json'));
  const ill = readJson(path.join(dir, 'illustrations.json'), { items: [] });
  const illustrations = ill.items
    .filter((i) => i.file && existsSync(path.join(dir, i.file)) && i.at != null)
    .map(({ id, file, at, until }) => ({ id, file, at, until: until ?? null }));
  const duration = audioDuration ?? captions.duration;
  return {
    title: project.title, width: project.width, height: project.height, fps: project.fps, theme: project.theme,
    audio, duration, captions: captions.lines, captionSource: captions.source, beats, illustrations,
  };
}
