# Projets

Un dossier par clip : `projects/<nom>/`. Ignoré par git (vos sons, paroles et images restent chez vous).

    project.json         réglages (format, fps, fichier audio, décalage)
    paroles.txt          paroles, une ligne par phrase ; (entre parenthèses) = backs / ad-libs ; [Refrain] = section
    audio.(mp3|wav|…)    la musique (npm run audio -- --project X --file chemin)
    captions.json        timing ligne + mot (npm run captions) ; "locked": true protège une ligne retouchée à la main
    captions.srt / .lrc  mêmes timings, pour vérifier dans un lecteur
    beats.json           BPM, temps, temps forts, énergie (npm run beats)
    illustrations.json   manifeste des images (npm run image)
    images/              images versionnées (<id>.v<n>.png)
    character/ref.png    image de référence du personnage

Le rendu sort dans `out/<nom>/`.
