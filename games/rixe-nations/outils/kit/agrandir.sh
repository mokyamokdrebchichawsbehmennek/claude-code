#!/bin/sh
# Figurines ×4 pour les visuels : agrandir.sh <dossier img du jeu> <dossier de sortie>
# Couleurs agrandies par xBR (fait pour le dessin au trait), contour par Lanczos.
set -e
B="$1/bibliotheque"; mkdir -p "$2"
while read -r nom f; do
  ffmpeg -nostdin -y -loglevel error -i "$B/$f.webp" -filter_complex "[0]format=rgba,split=3[a][b][c];[a]alphaextract,scale=iw*4:ih*4:flags=lanczos,lutyuv=y='clip((val-60)*1.6\,0\,255)'[m];[b]drawbox=c=black@1:t=fill:replace=1[n];[n][c]overlay=format=auto,format=bgra,xbr=4,format=rgba[x];[x][m]alphamerge" -frames:v 1 "$2/$nom.png"
done <<L
devoreur nouvelles-recrues/bete-de-siege
royaume humains/chevalier-lourd
reptiliens reptiliens/chevaucheur-de-raptor
abysses aquatiques/brute-requin
mecanique robots/brute-mecanique
syndicat syndicat-des-profondeurs/crocodile-des-vases
passepartout ordre-de-la-rouille/tireur-de-flute
militaires nouvelles-recrues/exosquelette-lourd
kamikaze syndicat-des-profondeurs/plongeur-kamikaze
titan robots/gardien-lourd
archer aquatiques/archer-poisson
saurien reptiliens/guerrier-saurien
commandant humains/commandant-stratege
ville batiments/qg-contemporain
crabe aquatiques/gardien-crabe
requin syndicat-des-profondeurs/requin-scie-cyber
flammes ordre-de-la-rouille/lance-flammes-de-recup
chien ordre-de-la-rouille/chien-robot-a-scie
L
