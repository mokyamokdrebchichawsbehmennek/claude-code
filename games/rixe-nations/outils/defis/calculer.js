#!/usr/bin/env node
// Cherche, pour chaque défi du jour, la meilleure armée que l'ordinateur sait trouver (elle fixe les étoiles).
// node calculer.js <premier> <dernier> <secondes par défi> <sortie.json> [adresse du jeu]     puis     node calculer.js poser <fichiers…>
// À refaire si un prix, une unité ou une règle de combat change.
const fs = require('fs'), path = require('path');
if (process.argv[2] === 'poser') {
  const t = {}; for (const f of process.argv.slice(3)) Object.assign(t, JSON.parse(fs.readFileSync(f)));
  const n = Math.max(...Object.keys(t)), L = Array.from({ length: n }, (_, i) => t[i + 1] ? t[i + 1].par : 0), p = path.join(__dirname, '../../index.html');
  const s = fs.readFileSync(p, 'utf8'); if (!/const JOUR_PAR = \[[^\]]*\];/.test(s)) throw new Error('JOUR_PAR introuvable');
  fs.writeFileSync(p, s.replace(/const JOUR_PAR = \[[^\]]*\];/, 'const JOUR_PAR = [' + L.join(', ') + '];')); console.log(n, 'défis posés, sans solution :', L.map((v, i) => v ? 0 : i + 1).filter(Boolean).join(' ') || 'aucun'); process.exit();
}
const [,, a, b, sec, sortie, U = 'http://localhost:8765/index.html'] = process.argv, { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch(), p = await nav.newPage(), out = {}; p.on('pageerror', (e) => console.log('ERREUR', e.message)); await p.goto(U); await p.waitForTimeout(1200);
  for (let n = +a; n <= +b; n++) {
    out[n] = await p.evaluate(([n, sec]) => {
      const G = window.__escarmouche, F = G.film, UN = G.D.UNITES, d = F.jour(n), foe = '_' + F.texte([d.camp]) + '~' + d.sol, t0 = performance.now(); F.on(true);
      const K = Object.keys(UN).filter((k) => UN[k].prix && UN[k].attaque && !/^civ|^chaos|-sec-/.test(k) && !(UN[k].capacites && UN[k].capacites.gardien)), T = (A) => A.map(([k, m]) => k + '.' + m).join('+'), C = (A) => A.reduce((s, [k, m]) => s + F.prix(k) * m, 0);
      const bon = (A) => { if (F.cent(T(A) + foe, 1).g[0] < 1) return false; return F.cent(T(A) + foe, 4).g[0] >= 3; };
      let best = null, cout = d.budget * 1.03, essais = 0;
      while (performance.now() - t0 < sec * 1000) {
        essais++; let A;
        if (best && Math.random() < 0.45) { A = best.map((x) => x.slice()); const i = Math.floor(Math.random() * A.length); A[i][1]--; if (!A[i][1]) A.splice(i, 1); if (Math.random() < 0.4 && A.length < 3) A.push([K[Math.floor(Math.random() * K.length)], 1]); }
        else { const q = 1 + Math.floor(Math.random() * 3), but = cout * (0.6 + Math.random() * 0.38); A = []; for (let i = 0; i < q; i++) { const k = K[Math.floor(Math.random() * K.length)]; if (!A.some((x) => x[0] === k)) A.push([k, Math.max(1, Math.round(but / q / F.prix(k)))]); } }
        if (!A.length || C(A) >= cout || C(A) > d.budget) continue;
        if (bon(A)) { best = A; cout = C(A); }
      }
      return { par: best ? cout : 0, armee: best && T(best), budget: d.budget, essais, titre: d.titre };
    }, [n, +sec]);
    fs.writeFileSync(sortie, JSON.stringify(out)); console.log(n, JSON.stringify(out[n]));
  }
  await nav.close();
})();
