---
name: video-quality-control
description: Vérifier un clip avant livraison — bon fonctionnement du code, erreurs de rendu, synchronisation audio/vidéo et paroles, dimensions, cadence, codec, volume, écrans noirs, export. À utiliser après chaque rendu, quand un rendu échoue, quand une vidéo semble désynchronisée ou avant de livrer un fichier.
---

# Contrôle qualité vidéo

## 1. Les trois niveaux
| Niveau | Commande | Quand |
|---|---|---|
| Code | `npm run typecheck`, `npm test` (et `node scripts/hooks/post-edit.mjs <fichier>`) | après chaque modification |
| Bout en bout | `npm run check` (typecheck + tests + `scripts/smoke.mjs` : audio de test → beats → captions → image → rendu → QC complet) | après une modif de `scripts/` ou `src/`, avant un commit |
| Livrable | `npm run render -- --project <clip>` (QC automatique) ou `npm run qc -- --project <clip> [--file …]` | chaque rendu |

## 2. Ce que vérifie `npm run qc` (rapport : `out/<clip>/qc-report.json`)
| Contrôle | Seuil | Échec = |
|---|---|---|
| décodage | `ffmpeg -v error -f null` sans erreur | fichier corrompu → relancer le rendu, vérifier l'espace disque |
| dimensions / cadence | = `project.json` (1920×1080, 30 i/s) | FAIL |
| codec | H.264, yuv420p, bt709, plage TV (`colorSpace: 'bt709'`) | FAIL (couleurs délavées ou refus de plateformes en yuvj420p) |
| durée | = durée audio ± 1 image + 50 ms | FAIL |
| audio | AAC ≥ 44,1 kHz stéréo | WARN |
| durée A/V | écart ≤ 50 ms | FAIL |
| départ A/V | écart des `start_time` ≤ 10 ms | FAIL |
| synchro musique | corrélation des attaques source/vidéo, décalage ≤ 20 ms (< 1 image) | FAIL |
| volume | crête vraie ≤ −0,5 dBTP ; LUFS indicatif (≈ −14 plateformes) | WARN |
| écrans noirs / images figées | noir ≥ 1 s, gel ≥ 3 s | WARN (voulu ? sinon corriger) |
| sous-titres | `validateCaptions` : ordre, chevauchement, fin ≤ audio, ≥ 0,4 s | FAIL / WARN |
| timings paroles | `source` ≠ `estimate` | WARN (bloquant pour une livraison) |

Un `FAIL` = ne pas livrer. Les `WARN` se justifient un par un dans le compte rendu.

## 3. Contrôles visuels (le QC automatique ne voit pas tout)
- Planche : `--still` à l'intro, à chaque début de section, au milieu de chaque illustration, à la fin. Regarder chaque PNG.
- Paroles : lisibles, jamais coupées par le bord, jamais sous la mascotte, mot surligné = mot entendu (vérifier 3 passages au casque avec `--draft --from --to`).
- Mascotte conforme à la référence (couleurs, proportions) sur toutes les planches.
- Aucun texte parasite dans les illustrations générées, aucune image placeholder dans un rendu final (`IMAGE_PROVIDER`).

## 4. Diagnostiquer
- **Rendu qui échoue** : lire la première erreur (pas la dernière) ; `delayRender` expiré = ressource introuvable (`staticFile` → le fichier doit être dans
  `projects/<clip>/`) ; « Cannot find browser » → `npm run doctor` (navigateur) ; mémoire → `RENDER_CONCURRENCY=2`.
- **Désynchronisation perçue mais QC OK** : le problème est dans les données, pas l'encodage → vérifier `captions.json` (`coverage`, mots `interpolated`),
  `audioOffsetMs`, et que la vidéo lit la même version audio que celle analysée.
- **Saccades** : non-déterminisme (voir skill `motion-design`) ; rendre deux fois la même image (`--still`) et comparer (`cmp`).
- **Durée fausse** : `calculateMetadata` prend `props.duration` = durée audio ; vérifier `project.json.audio`.

## 5. Export
- Master : `out/<clip>/<clip>.mp4` (CRF 18, AAC 320 kb/s, `+faststart` géré par Remotion).
- Déclinaisons (à générer depuis le master, sans re-rendu, si demandé) :
  - vertical 1080×1920 : nouveau `project.json` (width/height) et re-rendu — **ne pas** recadrer le master (paroles coupées) ;
  - sous-titres séparés : `projects/<clip>/captions.srt` ;
  - aperçu léger : `ffmpeg -i master.mp4 -vf scale=-2:720 -crf 26 -c:a aac -b:a 160k preview.mp4`.
- Livrer avec le rapport QC et la liste des WARN justifiés.
