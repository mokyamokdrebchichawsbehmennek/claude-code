# Fabriquer des images avec un générateur local

Les habitants et les animaux (`img/vie/`) viennent de **FLUX.2 klein 4B** (Apache 2.0, usage commercial autorisé), lancé sans carte graphique avec
[stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp). Il faut environ 8 Go de mémoire, 7 Go de disque et 5 à 14 minutes par image.

1. Compiler : `cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DSD_WEBM=OFF -DSD_OPENSSL=OFF && cmake --build build --target sd-cli`
   (sous-modules `ggml` et `thirdparty/libwebp`).
2. Télécharger dans `models/` depuis Hugging Face : `leejet/FLUX.2-klein-4B-GGUF` (Q8_0, renommé `klein-q8.gguf`), `unsloth/Qwen3-4B-GGUF`
   (Q4_K_M, `qwen3-4b-q4.gguf`), `Comfy-Org/Flux-2-Klein-4B` (`flux2-vae.safetensors`, `vae.safetensors`).
3. `TRAVAIL=dossier SD_CLI=chemin/sd-cli ./planches.sh` : une planche par peuple. L'image de référence (`-r`) donne le style : une figurine du jeu sur fond blanc.
4. Regarder chaque planche (têtes, bras, outils en double), puis `TRAVAIL=dossier python3 finir.py` et `autres.py` : détourage, socle, taille finale.
5. Bâtiments : `batiments.sh`, `batiments2.sh` et `carriere.sh` puis `batiments.py`. Icônes et tas de ressources : `icones.sh`, `depots.sh` puis `icones.py`.
6. Toujours regarder le résultat **dans une partie** : les planches ne montrent ni une couleur trop vive à côté du reste, ni un bâtiment qu'on confond avec un autre.

`tour_abysses.py` a servi à retirer un damier gris resté dans une ancienne image.
`nettoie.py` retire les restes de damier de 45 figurines : les zones sont choisies à l'œil sur un fond rose vif, car un détecteur automatique en rate
et confond le damier avec les armures. `gisements.sh`, `rochers.sh`, `batiments3.sh` et `figurines2.sh` : dernières images refaites.
