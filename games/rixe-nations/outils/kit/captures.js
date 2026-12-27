#!/usr/bin/env node
// Captures du vrai jeu, interface comprise : node captures.js <adresse du jeu> <dossier de sortie> [ordi|tel]
const { chromium } = require('playwright'), fs = require('fs');
const [,, U, O, quoi = ''] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => {
  const nav = await chromium.launch();
  const ouvre = async (tel) => { const c = await nav.newContext(tel ? { viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERREUR', e.message)); await p.goto(U); await p.waitForTimeout(1500); return p; };
  const ville = async (p, carte, secondes, zoom, dx = 0, dy = 0) => {
    await p.evaluate(([carte, s]) => { const G = window.__escarmouche; G.loadMap(G.D.CARTES[carte]); document.getElementById('btnStart').click(); G.mode = 'economie'; for (let i = 0; i < s * 20 && G.running; i++) { G.step(1); if (G.saga.card) G.saga.choose(0); } }, [carte, secondes]);
    await p.waitForTimeout(400); await p.evaluate(([z, dx, dy]) => { const G = window.__escarmouche, q = G.buildings.find((b) => b.team === 'blue' && b.def.qg), c = G.cam; c.z = z; c.x = q.x - innerWidth / z / 2 + dx; c.y = q.y - innerHeight / z / 2 + dy; document.getElementById('toast').hidden = true; document.getElementById('saga').style.visibility = 'hidden'; const r = [...document.querySelectorAll('#bar button')].find((x) => /Réduire/.test(x.textContent)); if (r && innerWidth > 600) r.click(); }, [zoom, dx, dy]); await p.waitForTimeout(700); };
  const arene = async (p, a, s, z) => { await p.goto(U + '#/arene/' + a); await p.reload(); await p.waitForTimeout(1200); await p.evaluate((s) => { document.querySelector('#arPari button').click(); window.__escarmouche.step(s * 20); }, s); await p.waitForTimeout(500); if (z) await p.evaluate((z) => { const G = window.__escarmouche, V = G.units, c = G.cam, x = V.reduce((n, u) => n + u.x, 0) / V.length, y = V.reduce((n, u) => n + u.y, 0) / V.length; c.z = z; c.x = x - innerWidth / z / 2; c.y = y - innerHeight / z / 2; }, z); await p.waitForTimeout(250); };
  const P = async (p, n) => { await p.screenshot({ path: `${O}/${n}.png` }); console.log(n); };
  if (quoi !== 'tel') {
    let p = await ouvre(); await ville(p, 4, 240, 0.8, 0, 60); await P(p, '1-ma-ville-val-roux'); await p.close();
    p = await ouvre(); await ville(p, 3, 200, 0.95, 0, 40); await P(p, '2-col-de-givre'); 
    await p.evaluate(() => window.__escarmouche.saga.summit()); await p.waitForTimeout(700); await P(p, '3-un-sommet-politique'); await p.close();
    p = await ouvre(); await arene(p, 'chaos-devoreur.1_roy-chevalier.100~steppe', 14, 1.15); await P(p, '4-arene-le-devoreur');
    await arene(p, 'roy-chevalier.10+roy-fantassin.14+roy-arbaletrier.10_rep-raptor.9+rep-krok.7+rep-archer.8+rep-saurien.8~automne', 8, 1.1); await P(p, '5-arene-royaume-reptiliens');
    await p.goto(U + '#/arene/roy-chevalier.8+roy-arbaletrier.10_rep-raptor.7+rep-krok.4+rep-archer.6'); await p.reload(); await p.waitForTimeout(1200); await P(p, '6-composer-les-armees'); await p.close();
  }
  if (quoi !== 'ordi') {
    let p = await ouvre(1); await ville(p, 0, 200, 0.62, 0, 30); await P(p, 'telephone-1-ville');
    await arene(p, 'chaos-devoreur.1_roy-chevalier.100~steppe', 14); await P(p, 'telephone-2-arene'); await p.goto(U + '#/arene/mec-titan.3_syn-kamikaze.74~casse'); await p.reload(); await p.waitForTimeout(1200); await P(p, 'telephone-3-pari'); await p.close();
  }
  await nav.close();
})();
