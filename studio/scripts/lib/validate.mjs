// Contrôles de cohérence des sous-titres : utilisés par captions, render, qc et les tests.
export function validateCaptions(c, { audioDuration = null } = {}) {
  const errors = [], warnings = [];
  if (!c?.lines?.length) errors.push('aucune ligne');
  let prevEnd = -Infinity;
  for (const l of c?.lines ?? []) {
    if (!(l.end > l.start)) errors.push(`${l.id} : fin ≤ début`);
    if (l.start < prevEnd - 0.001) errors.push(`${l.id} : chevauche la ligne précédente`);
    if (l.end - l.start < 0.4) warnings.push(`${l.id} : affichée moins de 0,4 s`);
    for (const w of l.words ?? []) {
      if (w.start < l.start - 0.001 || w.end > l.end + 0.5) warnings.push(`${l.id} : « ${w.text} » hors de sa ligne`);
      if (w.end < w.start) errors.push(`${l.id} : « ${w.text} » fin < début`);
    }
    prevEnd = l.end;
  }
  if (audioDuration && c?.lines?.length && c.lines.at(-1).end > audioDuration + 0.05)
    errors.push(`la dernière ligne finit après l'audio (${c.lines.at(-1).end}s > ${audioDuration.toFixed(2)}s)`);
  const interp = (c?.lines ?? []).flatMap((l) => l.words ?? []).filter((w) => w.interpolated).length;
  if (interp) warnings.push(`${interp} mot(s) interpolé(s) (non entendus par la transcription) : à vérifier`);
  return { ok: errors.length === 0, errors, warnings };
}
