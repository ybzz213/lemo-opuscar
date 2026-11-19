import React from 'react';
import { theme } from '../theme';

/**
 * MASCOTTE PROVISOIRE — à remplacer par le personnage de référence (voir CLAUDE.md).
 * Règles du rig, à garder quand on la redessine :
 *  - un seul <svg> viewBox 0 0 400 500, pivot au pied (200, 480) ;
 *  - parties nommées et animables séparément : body, head, eyes, mouth, armL, armR ;
 *  - toutes les couleurs viennent de theme.color, les contours de theme.stroke.
 */
export type MascotPose = {
  bounce: number;    // 0..1 écrasement/étirement sur le temps
  lean: number;      // degrés, inclinaison du corps
  headTilt: number;  // degrés
  mouth: number;     // 0 fermé .. 1 grand ouvert (chant)
  blink: number;     // 0 ouvert .. 1 fermé
  armL: number;      // degrés
  armR: number;      // degrés
  look: number;      // -1 gauche .. 1 droite
};
export const restPose: MascotPose = { bounce: 0, lean: 0, headTilt: 0, mouth: 0, blink: 0, armL: 20, armR: -20, look: 0 };

export const Mascot: React.FC<{ pose: MascotPose; size?: number; style?: React.CSSProperties }> = ({ pose, size = 500, style }) => {
  const c = theme.color, o = theme.stroke.outline, dt = theme.stroke.detail;
  const sy = 1 - pose.bounce * 0.08, sx = 1 + pose.bounce * 0.06;
  const eyeH = 26 * (1 - pose.blink * 0.92);
  const lx = pose.look * 8;
  return (
    <svg viewBox="0 0 400 500" width={size * 0.8} height={size} style={{ overflow: 'visible', ...style }}>
      <g transform={`translate(200 480) rotate(${pose.lean}) scale(${sx} ${sy}) translate(-200 -480)`} strokeLinejoin="round" strokeLinecap="round">
        <ellipse cx="200" cy="484" rx={90 * sx} ry="12" fill={c.ink} opacity="0.35" stroke="none" />
        <g id="armL" transform={`rotate(${pose.armL} 125 300)`}>
          <path d="M125 300 Q85 350 80 400" stroke={c.ink} strokeWidth={o + 8} fill="none" />
          <path d="M125 300 Q85 350 80 400" stroke={c.accent2} strokeWidth={o} fill="none" />
        </g>
        <g id="armR" transform={`rotate(${pose.armR} 275 300)`}>
          <path d="M275 300 Q315 350 320 400" stroke={c.ink} strokeWidth={o + 8} fill="none" />
          <path d="M275 300 Q315 350 320 400" stroke={c.accent2} strokeWidth={o} fill="none" />
        </g>
        <path id="body" d="M120 470 Q110 330 200 280 Q290 330 280 470 Z" fill={c.accent} stroke={c.ink} strokeWidth={o} />
        <g id="head" transform={`rotate(${pose.headTilt} 200 250)`}>
          <circle cx="200" cy="170" r="105" fill={c.accent2} stroke={c.ink} strokeWidth={o} />
          <g id="eyes" fill={c.ink}>
            <ellipse cx={162 + lx} cy="160" rx="13" ry={eyeH / 2} />
            <ellipse cx={238 + lx} cy="160" rx="13" ry={eyeH / 2} />
          </g>
          <path id="mouth" d={`M170 ${208} Q200 ${208 + 6 + pose.mouth * 38} 230 208 Q200 ${214 + pose.mouth * 10} 170 208 Z`}
            fill={c.ink} stroke={c.ink} strokeWidth={dt} />
        </g>
      </g>
    </svg>
  );
};
