import React from 'react';
import { AbsoluteFill, Img, staticFile, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../theme';
import type { Illustration } from '../types';

/** Fond : dégradé + formes qui respirent sur l'énergie, et illustrations du manifeste en fondu. */
export const Backdrop: React.FC<{ pulse: number; down: number; energy: number; illustrations: Illustration[]; duration: number }> = ({ pulse, down, energy, illustrations, duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const c = theme.color;
  const fade = 0.4;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 60%, ${c.dusk} 0%, ${c.night} 70%)` }}>
      <svg width={width} height={height} style={{ position: 'absolute' }}>
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={width * (0.2 + i * 0.3)} cy={height * (0.3 + 0.2 * Math.sin(t * 0.3 + i))}
            r={height * (0.12 + 0.05 * energy) * (1 + 0.15 * (i === 1 ? down : pulse))}
            fill={i === 1 ? c.accent : c.cool} opacity={0.12 + 0.1 * energy} />
        ))}
      </svg>
      {illustrations.map((il) => {
        const end = il.until ?? duration;
        if (t < il.at - fade || t > end + fade) return null;
        const o = interpolate(t, [il.at - fade, il.at, end, end + fade], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const zoom = 1.04 + 0.04 * ((t - il.at) / Math.max(1, end - il.at)) + 0.01 * pulse;
        return <Img key={il.id} src={staticFile(il.file)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', opacity: o, transform: `scale(${zoom})` }} />;
      })}
    </AbsoluteFill>
  );
};
