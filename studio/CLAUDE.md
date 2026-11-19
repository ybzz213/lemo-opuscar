# Clip Studio : mémoire du projet

## Objectif
Produire des **clips musicaux animés en 2D** à partir d'une musique, de ses paroles et d'une **mascotte de référence** :
paroles synchronisées au mot près, mascotte qui vit sur le rythme, illustrations cohérentes, export prêt à publier.
Tout est du code (Remotion + React + SVG + GSAP) : un clip = un dossier de données, pas de montage manuel.

## Identité visuelle de la mascotte
- **Statut : provisoire.** `src/components/Mascot.tsx` est un gabarit (tête ronde jaune, corps orange, contour encre).
  Dès que l'image de référence existe : la poser dans `projects/<clip>/character/ref.png`, la décrire ici
  (silhouette, proportions, couleurs exactes, signes distinctifs, ce qu'elle ne fait jamais) et redessiner le SVG.
- Rig : un seul SVG `viewBox 0 0 400 500`, pivot au pied (200, 480), parties nommées `body head eyes mouth armL armR`,
  pilotées par un objet `MascotPose` (aucune animation codée en dur dans le dessin).
- Proportions, couleurs et épaisseur de trait ne changent **jamais** d'une scène à l'autre.

## Règles de cohérence graphique
- Couleurs, traits, typo, durées de mouvement : uniquement via `src/theme.ts`. Aucune couleur en dur ailleurs.
- 2D vectoriel, aplats, contour encre `stroke.outline` (10 px à 1080p), pas de dégradé sur les personnages.
- Texte des paroles : jamais transparent sur la mascotte ; mot pas encore chanté = `color.dim` opaque.
- Zone sûre : 120 px à gauche/droite, paroles dans le tiers bas, mascotte au-dessus des paroles.
- Illustrations générées : même description de personnage + même suffixe de style (`illustrations.json`), sans texte.

## Technologies (versions figées, vérifiées par `npm run doctor`)
Node ≥ 20 (22 LTS) · Remotion 4.0.545 (tous les `@remotion/*` à la même version) · React 19.2 · GSAP 3.13 ·
TypeScript 5.9 · FFmpeg/FFprobe ≥ 6 · Python `.venv` : librosa 0.11 (rythme), faster-whisper 1.2.1 (transcription locale),
openai (API) · WhisperX facultatif.

## Architecture
```
scripts/         CLI Node (une commande npm = un script) ; lib/ = logique partagée et testée
scripts/py/      beats.py (librosa), transcribe.py (openai | faster-whisper | whisperx)
src/             composition Remotion "LyricVideo" ; ne lit QUE ses props (buildProps)
  theme.ts       jetons graphiques     hooks/useBeat.ts  pulsation/énergie   hooks/useGsapTimeline.ts  GSAP déterministe
  components/    Mascot, Captions, Backdrop
projects/<clip>/ données d'un clip (ignoré par git) : project.json, paroles.txt, audio.*, captions.json, beats.json,
                 illustrations.json, images/<id>.v<n>.*, character/
out/<clip>/      rendus, images fixes, qc-report.json (ignoré par git)
```
Flux : audio → beats → captions (transcription + alignement sur les paroles) → images → render → QC.
Le dossier projet est le `publicDir` de Remotion : changer une image = changer le manifeste, pas le code.

## Commandes
```
npm run doctor [-- --fix]                                   diagnostic (et installation de ce qui manque)
npm run new -- clip84                                       nouveau projet
npm run audio -- --project clip84 --file song.mp3           import + analyse rythmique
npm run captions -- --project clip84 --from paroles.txt     timings des paroles [--mode openai|faster-whisper|estimate]
npm run beats -- --project clip84                           BPM, temps, temps forts, énergie
npm run image -- --project clip84 --id scene-01             (re)génère une illustration -> nouvelle version
npm run studio -- --project clip84                          aperçu interactif
npm run render -- --project clip84                          rendu final + QC   [--draft] [--from 12 --to 20] [--still 15]
npm run qc -- --project clip84                              contrôle qualité seul
npm run check                                               typecheck + tests + rendu de bout en bout
```

## Règles de synchronisation
- **L'audio est l'horloge.** Durée vidéo = durée audio (± 1 image). Temps en secondes dans les données, en images seulement dans le rendu (`frame / fps`).
- Aucun `Date.now()`, `Math.random()`, `setTimeout`, `tl.play()` : tout dépend de `useCurrentFrame()` (`random(seed)` de Remotion, `useGsapTimeline`).
- Un mot s'allume `motion.anticipation` (50 ms) avant d'être chanté ; une ligne entre 180 ms avant son premier mot.
- Les gros mouvements tombent sur `downbeats`, les petits sur `beats` ; jamais d'accent visuel hors temps sans raison.
- Timings `source: "estimate"` = provisoires ; un clip livré a des paroles alignées (`openai` / `faster-whisper` / `whisperx`).
- Retouche manuelle : modifier `captions.json` et poser `"locked": true` sur la ligne ; `audioOffsetMs` décale tout.

## Exigences de qualité (vérifiées par `npm run qc`, lancé à chaque rendu)
1920×1080 · 30 i/s · H.264 High yuv420p bt709 plage TV · AAC 48 kHz stéréo 320 kb/s · décodage sans erreur ·
écart durée A/V ≤ 50 ms · décalage musique mesuré ≤ 20 ms · pas d'écran noir ≥ 1 s ni d'image figée ≥ 3 s ·
sous-titres sans chevauchement ni dépassement · crête ≤ −1 dBTP. Un `FAIL` bloque la livraison.

## Sécurité
Clés uniquement dans `studio/.env` (ignoré par git, modèle : `.env.example`). Ne jamais afficher, logguer ni committer une clé.
Les projets (musique, paroles, images) restent locaux : `projects/` est ignoré par git.

## Skills (procédures détaillées)
`audio-analysis` · `visual-storytelling` · `character-animation` · `motion-design` · `video-quality-control` (dans `.claude/skills/`).
