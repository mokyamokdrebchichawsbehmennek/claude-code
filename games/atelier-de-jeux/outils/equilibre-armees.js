#!/usr/bin/env node
// Mesure, pour chaque paire d'armées, combien de A (le plus léger) valent l'effectif de référence de B. Écrit jeux/armees-pairs.js.
// node outils/equilibre-armees.js [morceau 0..3]   (sans argument : quatre processus à la fois)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process'), D = path.join(__dirname, '..'); require(D + '/moteur.js'); require(D + '/jeux/armees.js'); const A = globalThis.Atelier, { T, IDS, melee, pas, reste } = A.armees, q = process.argv[2];
const paires = []; IDS.forEach((a, i) => IDS.slice(i + 1).forEach((b) => paires.push([a, b])));
// Part de victoires de A, adoucie par ce qui reste du vainqueur.
const taux = (a, na, b, nb, n = 6) => { let s = 0; for (let g = 1; g <= n; g++) { const m = melee(A.hasard(g * 7919 + na * 31 + nb), a, na, b, nb); while (m.fini < 0) { pas(m, 1 / 60); m.evts.length = 0; } s += m.fini ? -reste(m, 1) : reste(m, 0); } return s / n; };
if (q == null) { const R = {}; Promise.all([0, 1, 2, 3].map((k) => new Promise((ok) => { let s = ''; const p = spawn(process.execPath, [__filename, k]); p.stdout.on('data', (d) => { s += d; }); p.stderr.pipe(process.stderr); p.on('close', () => { Object.assign(R, JSON.parse(s)); ok(); }); }))).then(() => { const o = {}; for (const [a, b] of paires) o[a + '-' + b] = R[a + '-' + b]; fs.writeFileSync(D + '/jeux/armees-pairs.js', `// Écrit par outils/equilibre-armees.js : combien de A valent l'effectif de référence de B.\n(typeof window !== 'undefined' ? window : globalThis).Atelier.armeesPairs = ${JSON.stringify(o)};\n`); console.log(o); }); }
else { const o = {}; paires.forEach(([a, b], i) => { if (i % 4 !== +q) return; const nb = T[b].n; let lo = 1, hi = 240; for (let k = 0; k < 9; k++) { const m = Math.sqrt(lo * hi); (taux(a, Math.max(1, Math.round(m)), b, nb) > 0 ? (hi = m) : (lo = m)); } o[a + '-' + b] = +Math.sqrt(lo * hi).toFixed(1); }); process.stdout.write(JSON.stringify(o)); }
