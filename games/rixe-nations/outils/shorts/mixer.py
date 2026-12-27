#!/usr/bin/env python3
"""Bande son d'un short : musique du jeu + bruits calés sur le combat, puis assemblage avec l'image."""
import json, os, subprocess, sys, wave
import numpy as np
SR = 44100; ici = os.path.dirname(os.path.abspath(__file__)); son = os.path.join(ici, '..', '..', 'son', 'conte')
notes, muet, sortie = sys.argv[1:4]; J = json.load(open(notes)); n = int(J['duree'] * SR); R = np.random.default_rng(1)
def bruit(nom):
    h = wave.open(os.path.join(ici, 'bruits', nom + '.wav')); x = np.frombuffer(h.readframes(h.getnframes()), '<i2') / 32768
    return x if h.getframerate() == SR else np.interp(np.arange(0, len(x) - 1, h.getframerate() / SR), np.arange(len(x)), x)
B = {k: bruit(k) for k in ('tir', 'canon', 'boum', 'fer', 'fer2', 'bois', 'choc', 'chute', 'clap', 'tic', 'cymbale')}
fx = np.zeros((n + SR * 3, 2)); dernier = {}
def pose(t, nom, vol, ecart):
    if t - dernier.get(nom, -9) < ecart: return
    dernier[nom] = t; v = R.uniform(.9, 1.12); x = B[nom]; x = np.interp(np.arange(0, len(x) - 1, v), np.arange(len(x)), x) * vol * R.uniform(.7, 1)
    i = int((t + R.uniform(0, .025)) * SR); p = R.uniform(.35, .65)
    if i + len(x) < len(fx): fx[i:i + len(x), 0] += x * (1 - p) * 1.6; fx[i:i + len(x), 1] += x * p * 1.6
for t, f, genre, vol in J['sons']:
    if genre in ('tic', 'bois', 'cymbale', 'clap'): pose(t, genre, vol * .6, .02)
    elif genre in ('tranchant', 'contondant'): pose(t, 'fer' if R.random() < .5 else 'fer2', .2, .06); pose(t, 'choc', .35, .08)
    elif genre == 'mort': pose(t, 'choc', .7, .07)
    elif genre == 'chute': pose(t, 'boum', 1.0, .2); pose(t, 'chute', .8, .2)
    elif f in (700, 900): pose(t, 'tir', .32, .05)
    elif f in (80, 180): pose(t, 'canon', .8, .07)
    elif f == 70: pose(t, 'boum', .75, .1)
    elif f == 500: pose(t, 'bois', .35, .05)
brut = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(J['debutMusique']), '-i', os.path.join(son, J['musique'] + '.mp3'), '-f', 's16le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
mus = np.frombuffer(brut, '<i2').reshape(-1, 2) / 32768
if len(mus) < n: mus = np.concatenate([mus] * (n // max(1, len(mus)) + 1))
mix = mus[:n] * .75 + np.tanh(fx[:n] * .8) * .7
k = int(.6 * SR); mix[-k:] *= np.linspace(1, 0, k)[:, None]; mix /= max(1, np.abs(mix).max())
p = sortie + '.wav'; h = wave.open(p, 'wb'); h.setnchannels(2); h.setsampwidth(2); h.setframerate(SR); h.writeframes((mix * 32000).astype('<i2').tobytes()); h.close()
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', muet, '-i', p, '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '44100', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', sortie], check=True); os.unlink(p)
