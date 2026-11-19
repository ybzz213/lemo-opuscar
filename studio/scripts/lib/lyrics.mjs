// Paroles : lecture, syllabes, estimation des timings, alignement sur une transcription.

/** Normalise un mot pour la comparaison (minuscules, sans accents ni ponctuation). */
export function norm(w) {
  return w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[’`]/g, "'").replace(/[^a-z0-9']/g, '').replace(/^'+|'+$/g, '');
}

/** Syllabes approximatives (français) : groupes de voyelles, « e » muet final retiré. */
export function syllables(word) {
  const w = word.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/^\d+$/.test(w)) return w.length;               // « 8 » « 4 » : une syllabe par chiffre
  const core = w.replace(/[^a-zœæ]/g, '');
  if (!core) return 0;
  let groups = core.match(/[aeiouyœæ]+/g)?.length ?? 0;
  if (groups > 1 && /[^aeiouy]es?$|[^aeiouy]ent$/.test(core) && !/(ez|er)$/.test(core)) groups--;
  return Math.max(1, groups);
}

/** Découpe une ligne en mots ; ce qui est entre parenthèses est marqué adlib. */
export function tokenize(line) {
  const words = [];
  let adlib = false;
  for (const raw of line.split(/(\(|\))|\s+/).filter(Boolean)) {
    if (raw === '(') { adlib = true; continue; }
    if (raw === ')') { adlib = false; continue; }
    // « J'rends » reste un seul mot affiché ; « 8-4 » aussi
    if (!norm(raw)) { if (words.length) words[words.length - 1].text += raw; continue; }
    words.push({ text: raw, adlib, syl: syllables(raw) });
  }
  return words;
}

/** Fichier texte -> [{ id, text, section, words }]. [Refrain] ou # titre = section. */
export function parseLyrics(text) {
  const lines = [];
  let section = null;
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const t = raw.trim();
    if (!t) continue;
    const sec = t.match(/^\[(.+)\]$/) || t.match(/^#+\s*(.+)$/);
    if (sec) { section = sec[1].trim(); continue; }
    lines.push({ id: `L${String(lines.length + 1).padStart(3, '0')}`, text: t, section, words: tokenize(t) });
  }
  return lines;
}

/** Sans audio aligné : répartit les lignes au débit syllabique, à partir de `start`. */
export function estimateTimings(lines, { start = 2, syllablesPerSec = 5.5, gap = 0.3, total = null }) {
  const sylOf = (w) => Math.max(1, w.syl) * (w.adlib ? 0.8 : 1);
  let t = start;
  const out = lines.map((l) => {
    const s = l.words.reduce((a, w) => a + sylOf(w), 0);
    const dur = Math.max(1.2, s / syllablesPerSec);
    let wt = t;
    const words = l.words.map((w) => {
      const d = (sylOf(w) / s) * dur;
      const o = { text: w.text, adlib: w.adlib, start: r3(wt), end: r3(wt + d) };
      wt += d;
      return o;
    });
    const line = { id: l.id, text: l.text, section: l.section, start: r3(t), end: r3(t + dur), words };
    t += dur + gap;
    return line;
  });
  if (total && out.length) { // étire/compresse pour finir 2 s avant la fin de l'audio
    const k = (total - 2 - start) / (out.at(-1).end - start);
    if (k > 0) for (const l of out) {
      l.start = r3(start + (l.start - start) * k); l.end = r3(start + (l.end - start) * k);
      for (const w of l.words) { w.start = r3(start + (w.start - start) * k); w.end = r3(start + (w.end - start) * k); }
    }
  }
  return out;
}

/**
 * Aligne les mots des paroles sur les mots transcrits (Needleman-Wunsch, coût de similarité).
 * transcript : [{ word, start, end }]. Les mots non trouvés sont interpolés entre voisins.
 */
export function alignToTranscript(lines, transcript) {
  const L = lines.flatMap((l, li) => l.words.map((w, wi) => ({ li, wi, n: norm(w.text), w })));
  const T = transcript.map((t) => ({ ...t, n: norm(t.word) })).filter((t) => t.n);
  const n = L.length, m = T.length;
  if (!n || !m) throw new Error('rien à aligner');
  const GAP = -0.6;
  const sim = (a, b) => {
    if (a === b) return 2;
    const s = 1 - lev(a, b) / Math.max(a.length, b.length);
    return s > 0.5 ? 2 * s - 0.4 : -1;
  };
  const W = m + 1;
  const S = new Float32Array((n + 1) * W);
  const P = new Uint8Array((n + 1) * W); // 1 diag, 2 haut (mot paroles sans match), 3 gauche (mot transcrit en trop)
  for (let i = 1; i <= n; i++) { S[i * W] = i * GAP; P[i * W] = 2; }
  for (let j = 1; j <= m; j++) { S[j] = j * GAP * 0.3; P[j] = 3; } // transcription souvent plus longue (intro parlée…)
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const d = S[(i - 1) * W + j - 1] + sim(L[i - 1].n, T[j - 1].n);
    const u = S[(i - 1) * W + j] + GAP;
    const g = S[i * W + j - 1] + GAP * 0.3;
    if (d >= u && d >= g) { S[i * W + j] = d; P[i * W + j] = 1; }
    else if (u >= g) { S[i * W + j] = u; P[i * W + j] = 2; }
    else { S[i * W + j] = g; P[i * W + j] = 3; }
  }
  const match = new Array(n).fill(null);
  for (let i = n, j = m; i > 0 || j > 0;) {
    const p = P[i * W + j];
    if (p === 1) { if (sim(L[i - 1].n, T[j - 1].n) > 0) match[i - 1] = T[j - 1]; i--; j--; }
    else if (p === 2) i--; else j--;
  }
  const matched = match.filter(Boolean).length;
  // interpolation des trous
  const times = match.map((t) => (t ? { start: t.start, end: t.end } : null));
  for (let i = 0; i < n; i++) if (!times[i]) {
    let a = i - 1; while (a >= 0 && !times[a]) a--;
    let b = i + 1; while (b < n && !times[b]) b++;
    const t0 = a >= 0 ? times[a].end : (b < n ? times[b].start - 0.3 * (b - i) : 0);
    const t1 = b < n ? times[b].start : t0 + 0.3 * (i - a);
    const k = (b - a);
    const s = t0 + ((t1 - t0) * (i - a - 1)) / (k - 1 || 1);
    times[i] = { start: s, end: s + Math.max(0.08, (t1 - t0) / (k - 1 || 1)), interpolated: true };
  }
  const out = lines.map((l) => ({ id: l.id, text: l.text, section: l.section, words: [] }));
  L.forEach((x, i) => out[x.li].words.push({
    text: x.w.text, adlib: x.w.adlib, start: r3(times[i].start), end: r3(times[i].end),
    ...(times[i].interpolated ? { interpolated: true } : {}),
  }));
  for (const l of out) { l.start = l.words[0].start; l.end = l.words.at(-1).end; }
  return { lines: out, coverage: matched / n };
}

export function lev(a, b) {
  const v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = v[0]; v[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = v[j];
      v[j] = Math.min(v[j] + 1, v[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return v[b.length];
}

/** Durée d'affichage minimale + pas de chevauchement. */
export function tidy(lines, { minDur = 0.6, audioEnd = Infinity } = {}) {
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], next = lines[i + 1];
    const limit = next ? next.start - 0.05 : audioEnd;
    if (l.end - l.start < minDur) l.end = r3(Math.min(l.start + minDur, limit));
    if (l.end > limit) l.end = r3(Math.max(l.start + 0.1, limit));
  }
  return lines;
}

const fmt = (t, sep) => {
  const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(ms % 1000).padStart(3, '0')}`;
};
export const toSrt = (lines) => lines.map((l, i) => `${i + 1}\n${fmt(l.start, ',')} --> ${fmt(l.end, ',')}\n${l.text}\n`).join('\n');
export const toLrc = (lines) => lines.map((l) => {
  const m = Math.floor(l.start / 60), s = (l.start % 60).toFixed(2).padStart(5, '0');
  return `[${String(m).padStart(2, '0')}:${s}]${l.text}`;
}).join('\n') + '\n';

export const r3 = (x) => Math.round(x * 1000) / 1000;
