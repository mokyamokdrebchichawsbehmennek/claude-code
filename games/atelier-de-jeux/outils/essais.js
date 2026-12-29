#!/usr/bin/env node
// Essais sans image : node outils/essais.js [armees|medina|boules0|boules1|boules2|rallye|ciel|bataille0|bataille1|bataille2|bataille|recettes]   (sans argument : tout, quatre à la fois)
// Chaque essai rejoue des parties entières avec le pilote automatique et vérifie qu'elles finissent, qu'elles se répètent et qu'elles sont justes.
'use strict';
const { spawn } = require('child_process'), path = require('path'), quoi = process.argv[2];
if (!quoi) {
  const L = ['bataille0', 'bataille1', 'bataille2', 'ciel', 'rallye', 'recettes', 'bataille', 'medina', 'boules0', 'boules1', 'boules2', 'armees']; let mal = 0;
  const suite = () => new Promise((ok) => { const n = L.shift(); if (!n) return ok(); let s = ''; const p = spawn(process.execPath, [__filename, n]); for (const f of [p.stdout, p.stderr]) f.on('data', (d) => { s += d; }); p.on('close', (c) => { mal |= c ? 1 : 0; console.log(`== ${n} ${c ? 'ÉCHEC' : 'ok'}\n${s}`); ok(suite()); }); });
  Promise.all(Array.from({ length: Math.min(4, require('os').cpus().length) }, suite)).then(() => process.exit(mal));
} else {
  const D = path.join(__dirname, '..'); require(D + '/moteur.js'); for (const j of ['rallye', 'ciel', 'bataille']) require(`${D}/jeux/${j}.js`);
  const A = globalThis.Atelier; let echecs = 0; const verifie = (v, m) => { if (!v) { echecs++; console.log('  ✗ ' + m); } };
  // Toutes les valeurs de chaque réglage passent au moins une fois.
  const variantes = (def) => { const d = A.defauts(def), l = [d]; for (const x of def.reglages) x.choix.forEach((_, i) => { if (i !== d[x.id]) l.push({ ...d, [x.id]: i }); }); return l; };
  const signe = (s) => JSON.stringify([s.t, s.fin && s.fin.score, s.x && s.x.length ? Array.from(s.x.slice(0, 20)) : s.x]);
  if (quoi === 'rallye') {
    for (const r of variantes(A.jeux.rallye)) { let ch = 0, pe = 0, t = []; for (let g = 1; g <= 8; g++) { const s = A.simule('rallye', g, r, 400); verifie(s.chrono > 20 && s.chrono < 260, `spéciale ${g} ${JSON.stringify(r)} : ${s.chrono}`); ch += s.chocs; pe += s.penalite; t.push(Math.round(s.chrono)); } console.log(JSON.stringify(r), 'temps', t.join(' '), 'chocs', ch, 'pénalités', pe); }
    verifie(signe(A.simule('rallye', 5, A.defauts(A.jeux.rallye))) === signe(A.simule('rallye', 5, A.defauts(A.jeux.rallye))), 'même graine, même course');
  }
  if (quoi === 'ciel') {
    for (let niveau = 0; niveau < 3; niveau++) for (const ailiers of [0, 1]) for (let epoque = 0; epoque < 3; epoque++) { let w = 0, n = 10; for (let g = 1; g <= n; g++) { const s = A.simule('ciel', g, { epoque, ciel: 0, ennemis: 1, ailiers, niveau }, 500); w += !!s.gagne; verifie(s.fin, `combat ${g} sans fin`); } console.log('niveau', niveau, 'ailiers', ailiers * 2, 'époque', epoque, 'victoires du pilote automatique', w + '/' + n); if (!niveau && ailiers) verifie(w >= n * 0.8, 'le niveau facile doit être gagnable'); }
    const r = A.defauts(A.jeux.ciel); verifie(signe(A.simule('ciel', 3, r)) === signe(A.simule('ciel', 3, r)), 'même graine, même combat');
  }
  if (/^bataille/.test(quoi)) {
    const def = A.jeux.bataille, sans = (r, g) => { const s = def.cree(r, g); while (!s.fin && s.t < 300) s.pas(def.pas, { b: {} }); return s; };
    if (quoi !== 'bataille') {
      const epoque = +quoi.slice(-1), n = 60; let w = 0, d = 0;
      for (let g = 1; g <= n; g++) { const s = sans({ ...A.defauts(def), epoque, taille: 0, compo: g % 4, forme: g % 3, terrain: 0, miroir: 1 }, g); w += !!s.gagne; d += s.t; verifie(s.t < 255, 'bataille ' + g + ' trop longue'); }
      console.log('époque', epoque, 'armées en miroir :', w + '/' + n, 'durée', Math.round(d / n) + ' s'); verifie(w >= 20 && w <= 40, 'le miroir doit rester proche de la moitié');
      const l = []; for (let c = 0; c < 4; c++) { let v = 0; for (let g = 1; g <= 16; g++) v += !!sans({ ...A.defauts(def), epoque, taille: 0, compo: c }, g).gagne; l.push(v); } console.log('victoires sur 16 (équilibrée, mur, pluie, charge) :', l.join(' '));
    } else {
    const r = A.defauts(def); verifie(signe(A.simule('bataille', 3, r)) === signe(A.simule('bataille', 3, r)), 'même graine, même bataille');
    const t0 = Date.now(), s = def.cree({ ...r, taille: 3 }, 2); let k = 0; for (; k < 1200 && !s.fin; k++) s.pas(def.pas, { b: {} }); const ms = (Date.now() - t0) / k; console.log(s.N, 'soldats :', ms.toFixed(2), 'ms par pas'); verifie(ms < 12, 'trop lent');
    }
  }
  if (quoi === 'medina') {
    require(D + '/jeux/medina.js'); const def = A.jeux.medina;
    for (let niveau = 0; niveau < 3; niveau++) for (let foule = 0; foule < 3; foule++) { let w = 0, ch = 0, n = 20; for (let g = 1; g <= n; g++) { const s = A.simule('medina', g, { ...A.defauts(def), foule, niveau, longueur: g % 3 }, 400); verifie(s.fin, 'tournée ' + g + ' sans fin'); w += !!(s.fin && s.fin.gagne); ch += s.chocs; for (const c of s.T.commandes) verifie(!s.T.objets.some((o) => o.g === 'etal' && Math.sign(o.d0) === c.c && Math.abs(o.s0 - c.s) < 3), 'étal devant une porte, tournée ' + g); } console.log('niveau', niveau, 'foule', foule, 'victoires', w + '/' + n, 'chocs', ch); verifie(w >= n * 0.9, 'tournée trop dure pour le pilote automatique'); }
    // Un joueur maladroit : ordres en retard d'un tiers de seconde, lancers au hasard à 0,15 s près, 15 % d'oublis. Les missions sont celles du portail.
    const maladroit = (l, x) => { const R = A.hasard(x), s = def.cree(l.r, l.graine), q = [], er = {}; let n = 0; while (!s.fin && n++ < 40000) { const e = def.ia(s); q.push(e.x); const c = s.cible(); let lance = false; if (c && !s.appui) { if (er[c.n] == null) er[c.n] = R() < 0.15 ? 9 : (R() + R() + R() + R() - 2) * 0.26; lance = s.ecart(c) / Math.max(3, s.v) >= er[c.n]; } s.pas(def.pas, { x: q.length > 29 ? q.shift() : 0, y: 0, b: { lance, balak: e.b.balak && R() < 0.03 } }); } return s; };
    const M = require(D + '/portail/jeux/medina-express.json').missions, t = M.map(([nom, c]) => { let w = 0; for (let i = 0; i < 10; i++) w += maladroit(A.lire(c), i * 77 + 5).fin.gagne; return [nom, w]; }); console.log('joueur maladroit, victoires sur 10 :', t.map((x) => x.join(' ')).join(', ')); verifie(t[0][1] >= 9 && t[1][1] >= 8, 'les deux premières missions doivent pardonner'); verifie(t[8][1] <= 5, 'la dernière doit résister');
    const r = A.defauts(def); verifie(signe(A.simule('medina', 3, r)) === signe(A.simule('medina', 3, r)), 'même graine, même tournée');
  }
  if (/^boules/.test(quoi)) {
    require(D + '/jeux/boules.js'); const def = A.jeux.boules, rival = +quoi.slice(-1), n = 14; let w = 0, m = 0;
    for (let g = 1; g <= n; g++) { const s = A.simule('boules', g, { ...A.defauts(def), rival, sol: g % 3, depart: g % 2 }, 900); verifie(s.fin && Math.max(...s.points) >= 7, 'partie ' + g + ' sans vainqueur'); w += !!(s.fin && s.fin.gagne); m += s.mene; for (const b of s.M.b) verifie(b.mort || Math.abs(b.x) <= 2.11 && b.z <= 12.3 && Number.isFinite(b.x + b.y + b.z), 'boule hors du terrain, partie ' + g); }
    console.log('rival', rival, 'victoires du pilote automatique', w + '/' + n, 'mènes', (m / n).toFixed(1)); verifie(rival === 2 ? w >= 3 && w <= 13 : w >= n * 0.7, 'rival mal réglé');
    const r = { ...A.defauts(def), rival, depart: 1 }; verifie(signe(A.simule('boules', 3, r)) === signe(A.simule('boules', 3, r)), 'même graine, même partie');
  }
  if (quoi === 'armees') {
    require(D + '/jeux/armees-pairs.js'); require(D + '/jeux/armees.js'); const { T, IDS, melee, pas, egal } = A.armees, def = A.jeux.armees, duel = (g, a, na, b, nb) => { const m = melee(A.hasard(g), a, na, b, nb); while (m.fini < 0 && m.t < 40) { pas(m, 1 / 60); m.evts.length = 0; } return m; };
    // Miroir : la même armée des deux côtés gagne une fois sur deux.
    let w = 0, n = 0; const parType = IDS.map((a) => { let q = 0; for (let g = 1; g <= 16; g++) { const na = Math.max(3, Math.round(T[a].n * 0.7)), m = duel(g * 131, a, na, a, na); q += m.fini; n++; } w += q; return a + ' ' + q; }); console.log('miroir, victoires des bleus sur 16 :', parType.join(', '), '· total', w + '/' + n); verifie(w > n * 0.4 && w < n * 0.6, 'un camp est favorisé');
    // Écart mesuré : 40 % de plus suffit presque toujours, et tous les combats finissent.
    let fort = 0, k = 0, long = 0; IDS.forEach((a, i) => IDS.forEach((b, j) => { if (a === b) return; const na = T[a].n, nb = Math.round(egal(a, na, b) * 1.4); if (nb > 130 || nb < 3) return; const m = duel(i * 17 + j, a, na, b, nb); verifie(m.fini >= 0, 'combat sans fin ' + a + b); fort += m.fini; k++; long = Math.max(long, m.t); })); console.log('le plus fort de 40 % gagne', fort + '/' + k, 'combat le plus long', long.toFixed(1) + ' s'); verifie(fort > k * 0.88, 'table d’équilibre périmée : relancer outils/equilibre-armees.js');
    let juste = 0, vus = 0; for (let ecart = 0; ecart < 3; ecart++) { let g = 0, js = 0; for (let i = 1; i <= 12; i++) { const s = A.simule('armees', i, { ...A.defauts(def), ecart, troupe: i % 3, duels: 1 }, 600, (s) => { if (s.phase === 'devine' && s.temps < 0.02) { vus++; juste += (s.public > 50 ? 0 : 1) === s.sait(); } }); verifie(s.fin, 'saison sans fin'); g += !!(s.fin && s.fin.gagne); js += s.juste; } console.log('écart', ecart, 'saisons gagnées', g + '/12', 'bons pronostics', (js / 12).toFixed(1) + '/8'); } console.log('le public voit juste', Math.round(100 * juste / vus) + ' %'); verifie(juste > vus * 0.45 && juste < vus * 0.8, 'le public doit se tromper souvent, pas toujours');
    const r = A.defauts(def); verifie(signe(A.simule('armees', 3, r)) === signe(A.simule('armees', 3, r)), 'même graine, même saison');
  }
  if (quoi === 'recettes') {
    for (const id of A.ordre) for (const r of variantes(A.jeux[id])) { const c = A.code(id, 77, r), l = A.lire('https://exemple.test/#' + c); verifie(l && A.code(l.id, l.graine, l.r) === c, 'code ' + c); }
    for (const x of ['', 'x-1', 'rallye', 'rallye--3', '__proto__-1-2', 'constructor-1', 'rallye-5-99-99']) { const l = A.lire(x); verifie(!l || A.jeux[l.id] && l.r.sol === 0, 'code douteux ' + x); }
    for (let n = 1; n <= 60; n++) { const d = A.defi(n), s = A.simule(d.id, d.graine, d.r, 500); verifie(s.fin || s.chrono, 'défi ' + n + ' jouable'); }
    console.log('codes et 60 défis du jour vérifiés');
  }
  process.exit(echecs ? 1 : 0);
}
