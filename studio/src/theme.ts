// Jetons graphiques : la SEULE source des couleurs, traits et typo. Voir CLAUDE.md « Identité visuelle ».
export const theme = {
  color: {
    night: '#14121F',      // fond principal
    dusk: '#2A2340',       // fond secondaire
    ink: '#0B0A12',        // contours
    paper: '#F4EEE2',      // texte, blancs
    dim: '#7D7787',        // mot pas encore chanté (opaque, jamais transparent)
    accent: '#FF4D2E',     // accent principal (mot chanté, temps forts)
    accent2: '#FFC93C',    // accent secondaire
    cool: '#5B8CFF',       // ombres froides
  },
  stroke: { outline: 10, detail: 5 },   // épaisseurs de contour en px à 1080p
  font: {
    family: '"Inter", "Helvetica Neue", Arial, sans-serif',
    lyricSize: 76, adlibScale: 0.62, weight: 800,
  },
  motion: {
    beatDecay: 0.18,       // s : durée de la pulsation sur un temps
    lineIn: 0.18,          // s : entrée d'une ligne
    lineOut: 0.14,
    anticipation: 0.05,    // s : le mot s'allume juste avant d'être chanté
  },
} as const;
