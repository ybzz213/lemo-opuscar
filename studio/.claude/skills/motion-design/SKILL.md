---
name: motion-design
description: Écrire l'animation 2D du clip dans Remotion — composition, typographie cinétique des paroles, transitions, mouvements de caméra, effets réactifs au rythme, utilisation déterministe de GSAP et SVG, performance de rendu. À utiliser pour tout travail dans src/ (composants, hooks, thème) ou pour un effet visuel synchronisé à la musique.
---

# Motion design (Remotion + GSAP + SVG)

## 1. Règle d'or : tout est fonction de l'image
Chaque valeur affichée se calcule à partir de `useCurrentFrame()` / `fps` et des props. Remotion rend les images **dans le désordre et en parallèle**.
- Interdits : `Math.random()` (→ `random(seed)` de Remotion), `Date.now()`, `setTimeout`, `requestAnimationFrame`, CSS `transition`/`@keyframes`,
  état React qui s'accumule d'une image à l'autre, `gsap.to()` direct sur le DOM, `tl.play()`.
- Outils : `interpolate` + `Easing`, `spring({ frame, fps })`, `<Sequence from durationInFrames>`, `useBeat()`, `useGsapTimeline()`.

## 2. GSAP de façon déterministe
```tsx
const s = useGsapTimeline({ x: -200, o: 0 }, (tl, st) => {
  tl.to(st, { x: 0, o: 1, duration: 0.5, ease: 'expo.out' }, 0)
    .to(st, { x: 40, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0.6);
}, [], sceneStartSec);
```
La timeline anime un objet d'état, en pause, replacée par `seek(frame/fps - offset)` à chaque image. Construire la timeline dans le callback
(mémorisé par `deps`), lire les valeurs dans le JSX. Plugins GSAP utiles : `MorphSVGPlugin`, `DrawSVGPlugin`, `MotionPathPlugin`
(gratuits depuis GSAP 3.13) — les enregistrer une fois (`gsap.registerPlugin`) et les utiliser de la même manière sur un état.

## 3. Musique → mouvement
- `useBeat(beats)` donne `pulse` (chaque temps, retombée exponentielle), `down` (temps forts), `energy`, `bass` (par image), `index` (n° du temps).
- Hiérarchie : `down` = changements de plan, gestes larges, flashs ; `pulse` = rebonds, échelle ±2–4 % ; `bass` = vibration de fond ;
  `energy` = densité/saturation lente (lisser sur 0,5 s si elle sert à une couleur).
- Accents sur les `onsets` remarquables (caisse claire, impact) seulement s'ils tombent sur la grille ou sont voulus.
- Les temps (s) se convertissent en image avec `Math.round(t * fps)` ; jamais d'arrondi cumulé.

## 4. Typographie cinétique (paroles)
- Composant `Captions` : ligne courante, mot chanté surligné (`theme.color.paper` + halo accent), à venir `theme.color.dim` opaque, ad-libs plus petits/italiques.
- Lisibilité d'abord : ≥ 0,4 s à l'écran, deux rangs maximum, 64–90 px à 1080p, contour `stroke.detail` + `paintOrder: stroke fill`.
- Variantes possibles par section (choisies dans le storyboard) : mot à mot plein écran sur un refrain, défilement, mots qui tombent sur les temps.
  Toujours dérivées des timings `words[]`, jamais de timings inventés.
- Polices : charger avec `@remotion/google-fonts` ou une police locale + `delayRender`/`continueRender` jusqu'au chargement (sinon images en police de repli).

## 5. Composition et caméra
- 1920×1080, zone sûre 120 px ; paroles dans le tiers bas ; mascotte au-dessus.
- Caméra : un `<div>` racine transformé (`translate/scale/rotate`) piloté par une timeline ; mouvements lents (≥ 1 mesure) ou coups secs sur `down`.
- Transitions sur les `downbeats` de début de phrase : coupe franche, balayage, zoom-through ; durée ≤ 1 temps. `@remotion/transitions` si besoin.
- Profondeur : 2–3 plans (fond, décor, personnage) avec parallaxe légère.

## 6. Performance
- Viser < 150 ms par image à 1080p. Mesurer : `npm run render -- --project <clip> --from 30 --to 32` (temps affiché).
- Éviter : `filter: blur()` plein écran, `box-shadow` animées en grand nombre, milliers de nœuds SVG, images > 4K.
- Images : `<Img src={staticFile(...)}>` (attend le chargement) ; jamais `<img>` brut.
- Rendu GPU indisponible en conteneur : `chromiumOptions.gl = 'swangle'` (déjà réglé).

## 7. Boucle de travail
1. Modifier `src/` → le hook de vérification (tsc) passe ;
2. `npm run render -- --project <clip> --still <t>` sur 2–3 instants, regarder les PNG ;
3. `--draft --from a --to b` sur le passage ; 4. rendu final + QC (`video-quality-control`).
