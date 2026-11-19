---
name: character-animation
description: Dessiner, rigger et animer la mascotte du studio en SVG — fidélité au personnage de référence, poses, cycle de danse sur le rythme, bouche synchronisée au chant, clignements, expressions. À utiliser pour toute modification de Mascot.tsx, de ses poses ou de son comportement dans le clip.
---

# Animation du personnage

## 1. Fidélité au modèle
- Source de vérité : `projects/<clip>/character/ref.png` + la section « Identité visuelle » de `CLAUDE.md`.
- Avant de toucher au dessin, lister les invariants (silhouette, rapport tête/corps, couleurs exactes, signes distinctifs, contour)
  et les écrire dans `CLAUDE.md` s'ils n'y sont pas. Ils ne changent jamais d'une scène ou d'un clip à l'autre.
- Comparer côte à côte : `npm run render -- --project <clip> --still <t>` puis regarder la PNG à côté de la référence.
  Planche de contrôle : rendre 6 instants (repos, temps fort, chant bouche ouverte, clignement, inclinaison max, entrée).

## 2. Rig (contrat de `src/components/Mascot.tsx`)
- Un seul `<svg viewBox="0 0 400 500">`, pivot au pied (200, 480) pour écrasement/étirement et inclinaison.
- Groupes nommés : `body`, `head` (pivot au cou), `eyes`, `mouth`, `armL`/`armR` (pivot à l'épaule). Ajouter `legL/legR`, `hair`, accessoires
  en suivant le même principe : un groupe = un pivot = un paramètre de `MascotPose`.
- Le composant est **pur** : il ne lit ni l'image courante ni l'audio. Toute l'animation passe par `pose`.
- Couleurs : `theme.color.*` ; contours : `theme.stroke.outline` (silhouette) et `.detail` (traits internes). Contour noir sous le trait coloré
  pour les membres (deux `path` superposés) afin de garder l'épaisseur constante.
- Redessiner à partir d'un SVG exporté (Illustrator/Figma/Inkscape) : nettoyer (pas de transform imbriqués inutiles, pas de filtres lourds),
  regrouper par partie, remplacer les couleurs par les jetons, puis brancher les paramètres.

## 3. Comportement (dans `LyricVideo.tsx`)
| Paramètre | Source | Règle |
|---|---|---|
| `bounce` | `useBeat().pulse` | écrasement ≤ 8 % ; retombée `motion.beatDecay` |
| `lean`, `headTilt` | alternance gauche/droite par temps, amplitude sur `down` | ≤ 4° ; plus grand sur les refrains |
| `armL/armR` | `down` (temps forts) | gestes larges seulement sur les `downbeats` |
| `mouth` | mot non ad-lib en cours (`captions`) | courbe `sin` sur la durée du mot ; fermée entre les mots et sur les ad-libs |
| `blink` | `random('blink-'+slot)` | toutes les 2,5–4 s, 70 ms, jamais pendant un geste large |
| `look` | lent, ou vers l'élément qui apparaît | jamais saccadé |

Principes d'animation à respecter : anticipation (petit contre-mouvement avant un geste large), suivi (la tête arrive 2–3 images après le corps),
amorti (pas d'arrêt net), arcs (rotations plutôt que translations linéaires), exagération mesurée selon l'énergie de la section.

## 4. Intensité selon la musique
- Énergie de section (`beats.energy` moyenne) faible : respiration lente, regard, peu de gestes.
- Refrain / drop : amplitude ×1,5, gestes sur chaque `downbeat`, éventuellement saut sur le premier temps du refrain.
- Silence ou break : la mascotte se fige en pose d'attente (pas d'image figée totale : clignement + respiration).

## 5. Expressions et poses clés
Définir les poses nommées comme constantes à côté de `restPose` (`happy`, `angry`, `sad`, `surprised`…) et les mélanger avec une interpolation
pilotée par l'image (`interpolate` ou `useGsapTimeline`). L'expression suit le sens de la ligne chantée, décidé dans `STORYBOARD.md`.

## 6. Interdits
- `Math.random()`, `Date.now()`, animations CSS (`@keyframes`, `transition`) : non déterministes au rendu.
- Modifier les proportions ou les couleurs pour « faire mieux » sur une scène.
- Déformer le personnage au-delà de ±10 % d'écrasement/étirement.
