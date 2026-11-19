---
name: audio-analysis
description: Importer une musique, mesurer sa durée, transcrire et aligner les paroles au mot près, analyser BPM, temps forts et énergie pour un clip du studio. À utiliser dès qu'il s'agit d'audio, de paroles, de timings, de sous-titres, de transcription (OpenAI, Whisper, WhisperX) ou de synchronisation avec la musique.
---

# Analyse audio

L'audio est l'horloge du clip. Tout ce qui suit produit des **données** dans `projects/<clip>/` ; la vidéo ne fait que les lire.

## 1. Importer et mesurer
```
npm run audio -- --project <clip> --file <chemin>      # copie en audio.<ext>, ffprobe, puis beats automatiquement
```
- Vérifier la sortie : durée, codec, fréquence (≥ 44,1 kHz), canaux. Une piste mono ou < 44,1 kHz se signale à l'utilisateur.
- Préférer WAV/FLAC de la version finale masterisée. Un MP3 marche, mais jamais une version « radio edit » différente de celle publiée.
- Si la durée diffère de ce que l'utilisateur annonce de plus de 1 s : lui demander quelle version est la bonne.

## 2. Paroles → timings
```
npm run captions -- --project <clip> --from paroles.txt [--mode auto|openai|faster-whisper|whisperx|estimate] [--force]
```
Format de `paroles.txt` : une ligne affichée par ligne ; `(…)` = backs/ad-libs (affichés plus petits, ignorés pour la bouche de la mascotte) ;
`[Refrain]` = début de section (repris dans `section`) ; lignes vides ignorées. Une ligne de plus de ~12 mots s'affiche sur deux rangs : la couper si le rythme s'y prête.

Choix du moteur (`auto` : OpenAI si `OPENAI_API_KEY`, sinon faster-whisper local, sinon estimation) :

| Moteur | Où | Qualité sur musique | Coût | Remarques |
|---|---|---|---|---|
| `openai` (`whisper-1`, mots horodatés) | API | bonne | ≈ 0,006 $/min | fichier réduit à mono 64 kb/s (< 25 Mo) ; les paroles servent de `prompt` |
| `faster-whisper` | local CPU/GPU | bonne avec `WHISPER_MODEL=small`/`medium` | gratuit | modèle téléchargé depuis huggingface.co au 1er usage |
| `whisperx` | local | meilleure précision des débuts de mots (alignement wav2vec2) | gratuit | facultatif : `.venv/bin/pip install whisperx==3.8.6` (torch ≈ 2 Go), lent sans GPU |
| `estimate` | — | approximative | gratuit | débit syllabique `syllablesPerSec` étiré sur la durée audio ; pour prévisualiser seulement |

Les modèles de transcription ne sont **jamais la source du texte** : le texte vient toujours de `paroles.txt`.
La transcription ne fournit que des horodatages ; `alignToTranscript` (Needleman-Wunsch sur mots normalisés) les reporte sur les paroles.

Lire le résultat :
- `coverage` (part des mots retrouvés) : ≥ 0,8 très bien ; 0,5–0,8 vérifier les mots `interpolated` ; < 0,4 = repli automatique sur l'estimation.
- Rap rapide, voix très traitées ou instru forte : couverture faible. Remèdes, dans l'ordre : modèle plus gros (`WHISPER_MODEL=medium`),
  `--mode openai`, isoler la voix (Demucs `htdemucs`, facultatif, torch) puis transcrire la piste voix, sinon caler à la main.

## 3. Rythme
```
npm run beats -- --project <clip>
```
`beats.json` : `bpm`, `beats[]` (s), `beatStrength[]` (0..1), `downbeats[]` (1er temps des mesures, phase la plus marquée),
`onsets[]` (attaques), `energy[]` et `bass[]` (0..1, **une valeur par image** à la cadence du projet).
- Contrôler le BPM : un BPM moitié/double de l'attendu (ex. 70 au lieu de 140) est fréquent en rap ; si c'est le cas, le signaler et décider
  ensemble de la grille utilisée pour les accents (les deux sont musicalement valables).
- Les `downbeats` sont une estimation (4/4 supposé). Sur un morceau en 3/4 ou avec mesures irrégulières, prévenir et ajuster.

## 4. Retouches manuelles
- Décalage global : `audioOffsetMs` dans `project.json` (+ = paroles plus tard), puis relancer `captions`.
- Ligne précise : éditer `captions.json` (début/fin de ligne et de mots), ajouter `"locked": true` ; un nouveau `captions` la conserve (sauf `--force`).
- Vérifier à l'oreille : `captions.srt` se charge dans VLC/mpv avec la musique ; ou `npm run render -- --project <clip> --draft --from 30 --to 45`.

## 5. Contrôles avant de passer à l'image
- `validateCaptions` sans erreur (lancé par `captions`, `render`, `qc`).
- Aucune ligne au-delà de la durée audio ; pas de chevauchement ; chaque ligne ≥ 0,4 s à l'écran.
- `source` ≠ `estimate` pour une livraison.

## Pièges
- Ne jamais supposer qu'une clé ou un modèle est disponible : `npm run doctor` dit ce qui est joignable (api.openai.com, huggingface.co).
- Ne pas envoyer la musique d'un utilisateur à une API sans qu'il ait choisi ce moteur (`TRANSCRIBE_BACKEND` ou `--mode`).
- Ne pas afficher les paroles complètes dans la conversation : elles appartiennent à l'artiste ; travailler sur les fichiers.
