import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate, Easing } from 'remotion';
import { theme } from '../theme';
import type { Line } from '../types';
import { lastBefore } from '../hooks/useBeat';

/** Ligne de paroles courante, mot chanté surligné ; ad-libs (entre parenthèses) plus petits. */
export const Captions: React.FC<{ lines: Line[]; pulse: number }> = ({ lines, pulse }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const starts = React.useMemo(() => lines.map((l) => l.start), [lines]);
  const i = lastBefore(starts, t + theme.motion.lineIn);
  const line = i >= 0 ? lines[i] : null;
  if (!line || t > line.end + theme.motion.lineOut) return null;
  const { lineIn, lineOut, anticipation } = theme.motion;
  const o = interpolate(t, [line.start - lineIn, line.start, line.end, line.end + lineOut], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const y = interpolate(t, [line.start - lineIn, line.start], [30, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2)) });
  const c = theme.color, f = theme.font;
  return (
    <div style={{ position: 'absolute', left: 120, right: 120, bottom: 110, textAlign: 'center', opacity: o, transform: `translateY(${y}px)`, fontFamily: f.family, fontWeight: f.weight, lineHeight: 1.15 }}>
      {line.words.map((w, k) => {
        const on = t >= w.start - anticipation;
        const singing = on && t <= w.end;
        const pop = singing ? 1 + 0.08 * Math.exp(-(t - w.start) / 0.12) + 0.02 * pulse : 1;
        return (
          <span key={k} style={{
            display: 'inline-block', margin: '0 0.18em', fontSize: f.lyricSize * (w.adlib ? f.adlibScale : 1),
            color: on ? (w.adlib ? c.accent2 : c.paper) : c.dim,
            transform: `scale(${pop})`, WebkitTextStroke: `${theme.stroke.detail}px ${c.ink}`, paintOrder: 'stroke fill',
            textShadow: singing ? `0 0 24px ${c.accent}` : 'none', fontStyle: w.adlib ? 'italic' : 'normal',
          }}>{w.text}</span>
        );
      })}
    </div>
  );
};
