#!/usr/bin/env node
// Équilibrage des batailles : node outils/equilibre.js <époque 0-2> [parties]   Victoires de chaque armée contre des adversaires tirés au sort.
'use strict';
const D = require('path').join(__dirname, '..'); require(D + '/moteur.js'); require(D + '/jeux/bataille.js');
const A = globalThis.Atelier, def = A.jeux.bataille, epoque = +process.argv[2] || 0, n = +process.argv[3] || 40;
console.log('époque', epoque, def.reglages[1].choix.map((nom, compo) => { let w = 0; for (let g = 1; g <= n; g++) { const s = def.cree({ ...A.defauts(def), epoque, compo, taille: 0 }, g); while (!s.fin) s.pas(def.pas, { b: {} }); w += !!s.gagne; } return nom + ' ' + Math.round(w / n * 100) + ' %'; }).join(' · '));
