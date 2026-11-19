import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, random } from 'remotion';
import type { VideoProps } from './types';
import { useBeat, lastBefore } from './hooks/useBeat';
import { useGsapTimeline } from './hooks/useGsapTimeline';
import { Backdrop } from './components/Backdrop';
import { Captions } from './components/Captions';
import { Mascot, restPose } from './components/Mascot';

export const LyricVideo: React.FC<VideoProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const b = useBeat(p.beats);

  // Entrée de la mascotte (GSAP piloté par l'image)
  const intro = useGsapTimeline({ y: 600, s: 0.6 }, (tl, s) => {
    tl.to(s, { y: 0, s: 1, duration: 0.9, ease: 'back.out(1.6)' }, 0.3);
  });

  // Bouche : ouverte quand un mot (non ad-lib) est chanté
  const words = React.useMemo(() => p.captions.flatMap((l) => l.words.filter((w) => !w.adlib)), [p.captions]);
  const wi = lastBefore(words.map((w) => w.start), t);
  const w = wi >= 0 ? words[wi] : null;
  const singing = w && t <= w.end ? Math.sin(Math.PI * Math.min(1, (t - w.start) / Math.max(0.08, w.end - w.start))) : 0;

  // Clignement pseudo-aléatoire mais déterministe
  const blinkSlot = Math.floor(t / 3.2);
  const blinkAt = blinkSlot * 3.2 + random(`blink-${blinkSlot}`) * 2.6;
  const blink = Math.max(0, 1 - Math.abs(t - blinkAt) / 0.07);

  const side = b.index >= 0 && b.index % 2 === 0 ? 1 : -1;
  const pose = {
    ...restPose,
    bounce: b.pulse,
    lean: side * 3 * b.pulse,
    headTilt: -side * 4 * b.down,
    mouth: singing,
    blink,
    armL: 20 + 25 * b.down,
    armR: -20 - 25 * b.down,
    look: Math.sin(t * 0.4),
  };

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Backdrop pulse={b.pulse} down={b.down} energy={b.energy} illustrations={p.illustrations} duration={p.duration} />
      <div style={{ position: 'absolute', left: '50%', bottom: 360, transform: `translate(-50%, ${intro.y}px) scale(${intro.s})`, transformOrigin: '50% 100%' }}>
        <Mascot pose={pose} size={480} />
      </div>
      <Captions lines={p.captions} pulse={b.pulse} />
      {p.audio ? <Audio src={staticFile(p.audio)} /> : null}
    </AbsoluteFill>
  );
};
