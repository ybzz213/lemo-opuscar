---
name: visual-storytelling
description: Construire le récit visuel d'un clip musical — découpage en sections et scènes, intentions par passage, plan des illustrations et leurs prompts cohérents avec la mascotte, génération et remplacement d'images. À utiliser pour écrire un découpage/treatment, planifier des scènes, rédiger des prompts d'images ou changer une illustration.
---

# Récit visuel

Le clip raconte **les paroles et l'énergie de la musique**, pas une démo technique. Chaque choix visuel doit pouvoir se justifier par une ligne ou un moment musical.

## 1. Lire la chanson avant de dessiner
Après `audio-analysis` (captions + beats), établir pour chaque section (intro, couplets, refrains, pont, outro) :
- début/fin (s) d'après `captions.json` (`section`) et les changements d'`energy` dans `beats.json` ;
- l'idée centrale (une phrase), l'émotion, le niveau d'énergie (1–5) ;
- les **images fortes** du texte (objets, lieux, métaphores) ; ne pas les illustrer toutes : choisir 1 à 3 par section.

Écrire ce découpage dans `projects/<clip>/STORYBOARD.md` (tableau : temps, section, ligne clé, intention, scène/illustration, mouvement mascotte, transition).

## 2. Structure
- Proposer **trois** structures (ex. linéaire narrative / un seul décor qui se transforme / alternance réel-métaphore), en choisir une et dire pourquoi.
- Refrain = repère visuel récurrent (même décor ou même cadrage, variation de couleur ou d'échelle) : le spectateur doit le reconnaître.
- Escalade : le dernier refrain est le plus dense ; l'outro relâche.
- Un changement de scène tombe sur un `downbeat` de début de phrase, jamais au milieu d'un mot.
- Durée d'une illustration : ≥ 2 mesures (≈ 4–6 s à 90 BPM), sauf montage rapide volontaire sur un passage intense.

## 3. Thèmes sensibles
Des paroles dures (violence, drogue, prison, deuil) se traitent par **métaphore et ellipse** (silhouettes, objets, lumière, symboles), jamais par une
représentation graphique ou glorifiante ; la mascotte reste dans son registre. En cas de doute sur ce que l'artiste veut montrer, demander.

## 4. Illustrations : manifeste et prompts
Manifeste : `projects/<clip>/illustrations.json`
```json
{ "character": { "name": "…", "description": "description FIXE de la mascotte", "refImages": ["character/ref.png"] },
  "style": "flat 2D vector illustration, bold clean outlines, limited palette, no text, no watermark",
  "size": "1536x1024",
  "items": [ { "id": "s02-ville", "prompt": "…", "at": 12.4, "until": 21.0, "version": 1, "file": "images/s02-ville.v1.png" } ] }
```
Règles de prompt (cohérence) :
- Le prompt final = `prompt` + description du personnage + `style`, assemblés par `scripts/image.mjs` : **ne pas** répéter ni contredire le style dans chaque item.
- Décrire la scène (lieu, moment, lumière, cadrage, action), pas le style. Palette citée avec les couleurs de `src/theme.ts`.
- Toujours : « no text, no letters, no logos ». Les paroles sont ajoutées par la vidéo, jamais dans l'image.
- Laisser le tiers bas calme (les paroles y passent) et le centre lisible (la mascotte y danse) si l'image sert de fond.
- Avec `character/ref.png`, OpenAI utilise l'endpoint d'édition (image de référence) : c'est le levier principal de cohérence.

## 5. Commandes
```
npm run image -- --project <clip> --add s02-ville --prompt "…" --at 12.4 --until 21 [--generate]
npm run image -- --project <clip> --id s02-ville                    # régénère -> v2 (v1 conservée)
npm run image -- --project <clip> --id s02-ville --prompt "…"       # change le prompt et régénère
npm run image -- --project <clip> --id s02-ville --use 1            # revient à la v1
npm run image -- --project <clip> --id s02-ville --file dessin.png  # image fournie par l'utilisateur
npm run image -- --project <clip> --missing                         # génère toutes celles qui manquent
npm run image -- --project <clip> --list
npm run render -- --project <clip> --from 12 --to 21                # ne vérifier que le passage touché
```
`IMAGE_PROVIDER=placeholder` (défaut, gratuit) pour monter tout le clip avant de payer des images ; passer à `openai` à la fin.
Ajouter un fournisseur : un fichier `scripts/lib/image-providers/<nom>.mjs` exportant `ext` et `generate({ id, prompt, size, outFile, refImages })`.

## 6. Contrôle
Avant le rendu final : chaque illustration a `at`/`until`, aucune ne se chevauche sans intention, aucune ne contient de texte,
la mascotte y est reconnaissable (comparer à `character/ref.png`). Rendre `--still` au milieu de chaque scène et regarder les images.
