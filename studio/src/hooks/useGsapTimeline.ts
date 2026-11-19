import { useMemo } from 'react';
import { gsap } from 'gsap';
import { useCurrentFrame, useVideoConfig } from 'remotion';

/**
 * GSAP piloté par l'image courante (rendu déterministe, image par image).
 * La timeline anime un simple objet d'état — jamais le DOM directement — puis on la place
 * au temps exact de l'image avec seek(). Ne jamais utiliser tl.play(), delay() réel ni ScrollTrigger.
 *
 *   const s = useGsapTimeline({ y: 80, o: 0 }, (tl, st) => {
 *     tl.to(st, { y: 0, o: 1, duration: 0.4, ease: 'back.out(2)' }, 1.2);
 *   }, [deps]);
 *   <div style={{ transform: `translateY(${s.y}px)`, opacity: s.o }} />
 */
export function useGsapTimeline<S extends Record<string, number>>(
  initial: S,
  build: (tl: gsap.core.Timeline, state: S) => void,
  deps: unknown[] = [],
  offsetSec = 0,
): S {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { tl, state } = useMemo(() => {
    const state = { ...initial };
    const tl = gsap.timeline({ paused: true });
    build(tl, state);
    return { tl, state };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  tl.seek(Math.max(0, frame / fps - offsetSec), false);
  return { ...state };
}
