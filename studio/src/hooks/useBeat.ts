import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { Beats } from '../types';
import { theme } from '../theme';

/** Dernier élément ≤ t (recherche dichotomique). */
export function lastBefore(arr: number[], t: number): number {
  let lo = 0, hi = arr.length - 1, ans = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m] <= t) { ans = m; lo = m + 1; } else hi = m - 1; }
  return ans;
}

/**
 * Pulsation 0..1 qui retombe après chaque temps (et plus fort sur les temps forts),
 * plus énergie et basses à l'image courante. Sans beats.json : tempo de repli régulier.
 */
export function useBeat(beats: Beats | null, fallbackBpm = 90) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const decay = (since: number) => (since < 0 ? 0 : Math.exp(-since / theme.motion.beatDecay));
  if (!beats || !beats.beats.length) {
    const period = 60 / fallbackBpm;
    const since = t % period;
    const idx = Math.floor(t / period);
    return { t, pulse: decay(since), down: idx % 4 === 0 ? decay(since) : 0, index: idx, energy: 0.5, bass: decay(since) };
  }
  const i = lastBefore(beats.beats, t);
  const d = lastBefore(beats.downbeats, t);
  const pulse = i >= 0 ? decay(t - beats.beats[i]) * (0.5 + 0.5 * (beats.beatStrength[i] ?? 1)) : 0;
  const down = d >= 0 ? decay(t - beats.downbeats[d]) : 0;
  const f = Math.min(beats.energy.length - 1, Math.round(t * beats.fps));
  return { t, pulse, down, index: i, energy: beats.energy[f] ?? 0, bass: beats.bass[f] ?? 0 };
}
