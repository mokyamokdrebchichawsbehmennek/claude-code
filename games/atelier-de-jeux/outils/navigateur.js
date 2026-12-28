#!/usr/bin/env node
// Essai dans un vrai navigateur : node outils/navigateur.js [adresse] [dossier de captures]   (le dossier du jeu doit être servi en local)
'use strict';
const { chromium } = require('playwright'), [,, U = 'http://localhost:8799/index.html', O] = process.argv; let mal = 0;
const v = (x, m) => { console.log((x ? 'ok ' : 'ÉCHEC ') + m); if (!x) mal = 1; };
const ouvre = async (nav, code, tel) => { const c = await nav.newContext(tel ? { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } : { viewport: { width: 1100, height: 680 } }), p = await c.newPage(); p.on('pageerror', (e) => v(false, 'erreur de page : ' + e.message)); await p.route('**/fonts.g*/**', (r) => r.abort()); await p.goto(U + '#' + code); await p.waitForFunction(() => window.Atelier && Atelier.essai && Atelier.essai.V); return p; };
const E = (p, f, a) => p.evaluate(f, a);
(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  await Promise.all([
    (async () => { // Rallye au clavier, pause, arrivée, résultat, page d'idées
      const p = await ouvre(nav, 'rallye-7-0-0-0-0-0'); await p.click('#jouer'); await p.waitForFunction(() => Atelier.essai.sim.t > 1, null, { timeout: 40000 }); const a0 = await E(p, () => Atelier.essai.sim.a); await p.keyboard.down('ArrowRight'); await p.waitForTimeout(1500); await p.keyboard.up('ArrowRight');
      v(await E(p, (a) => Atelier.essai.sim.vf > 2 && Atelier.essai.sim.a < a - 0.05, a0), 'la voiture avance et tourne à droite'); await p.keyboard.press('p'); v(await p.isVisible('#pause'), 'la pause s’ouvre'); await p.click('#reprendre');
      await E(p, () => { Atelier.essai.sim.remet(); Atelier.essai.avance(300); }); await p.waitForSelector('#fin:not([hidden])'); v(/\d:\d\d,\d/.test(await p.textContent('#fscore')), 'l’arrivée affiche le chrono'); if (O) await p.screenshot({ path: O + '/fin.png' }); await p.click('#faccueil');
      await p.click('#voirIdees'); v(await p.locator('.idee').count() === 10, 'dix idées affichées'); if (O) await p.screenshot({ path: O + '/idees.png' }); await p.click('#fermer'); await p.fill('#code', 'ciel-9-2-1-0-0-0-2'); await p.click('#fcode button'); v(await E(p, () => !!Atelier.essai.sim.joueur), 'un code collé ouvre le bon jeu'); await p.fill('#code', '<b>x'); await p.click('#fcode button'); v(/pas reconnu/.test(await p.textContent('#info')), 'un code faux est refusé'); await p.click('#defi'); v(await E(p, () => Atelier.essai.mode === 'jeu'), 'le défi du jour démarre');
    })(),
    (async () => { // Combat aérien au doigt
      const p = await ouvre(nav, 'ciel-7-1-0-1-1-0', 1); await p.tap('#jouer'); const b = await p.locator('#man').boundingBox(), t0 = await E(p, () => Atelier.essai.sim.joueur.a); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width - 4, b.y + b.height / 2); await p.waitForTimeout(2500); v(await E(p, (a) => Atelier.essai.sim.joueur.a !== a && Atelier.essai.sim.joueur.b > 0.4, t0), 'la manette incline l’avion à droite'); await p.mouse.up();
      const f = await p.locator('.k.gros').boundingBox(); await p.mouse.move(f.x + 20, f.y + 20); await p.mouse.down(); await p.waitForTimeout(1500); await p.mouse.up(); v(await E(p, () => Atelier.essai.sim.tires > 0), 'le bouton Feu tire'); v(await E(p, () => document.documentElement.scrollWidth <= innerWidth), 'rien ne dépasse à 360 px');
    })(),
    (async () => { // Bataille : ordres et renforts
      const p = await ouvre(nav, 'bataille-7-0-0-0-0-0-1', 1); await p.tap('#jouer'); await p.waitForTimeout(600); await p.locator('.k', { hasText: 'Tenir' }).click({ delay: 400 }); v(await E(p, () => Atelier.essai.sim.ordre === 'tenir'), 'l’ordre Tenir est reçu'); await p.locator('.k.gros').click({ delay: 500 }); await p.waitForTimeout(400); v(await E(p, () => Atelier.essai.sim.salves === 2), 'les catapultes tirent une salve');
      await E(p, () => Atelier.essai.avance(280)); await p.waitForSelector('#fin:not([hidden])'); v(true, 'la bataille se termine'); await p.tap('#rejouer'); v(await E(p, () => Atelier.essai.sim.t < 2), 'on peut rejouer');
    })(),
  ]).catch((e) => v(false, e.message)); await nav.close(); process.exit(mal);
})();
