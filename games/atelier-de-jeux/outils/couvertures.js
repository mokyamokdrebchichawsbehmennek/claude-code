#!/usr/bin/env node
// Couvertures du portail, tirées d'une vraie scène du jeu : node outils/couvertures.js <adresse de la version portail> <sortie> <paysage|portrait|carre>
'use strict';
const { chromium } = require('playwright'), [,, U, O, F = 'paysage'] = process.argv, [L, H, cam, t] = { paysage: [1920, 1080, [15, 3.5, 27], 210], portrait: [800, 1200, [13, 3, 36], 190], carre: [800, 800, [13, 4, 27], 150] }[F];
(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await nav.newPage({ viewport: { width: L, height: H } }); p.setDefaultTimeout(90000); await p.goto(U); await p.waitForFunction(() => window.Atelier && Atelier.essai && Atelier.essai.V);
  await p.evaluate(([cam, t, F]) => {
    const A = Atelier, E = A.essai; A.mesure = () => {}; E.ouvre('ciel-21-2-1-0-1-0-0'); E.lance(); const s = E.sim, J = s.joueur, V = E.V; for (let i = 0; i < 40; i++) s.pas(1 / 90, { x: 0, y: 0, b: {} }); s.pas = () => {}; V.plan = () => {};
    // On compose : l'avion du joueur au premier plan, ses deux ailiers derrière, face au couchant.
    J.a = 2.75; J.b = -0.42; J.p = 0.1; J.boost = true; J.y = 300; const f = { x: Math.sin(J.a), z: Math.cos(J.a) }, d = { x: -Math.cos(J.a), z: Math.sin(J.a) }; let k = 0;
    for (const q of s.avions) if (!q.joueur) { if (q.camp) { q.mort = 99; continue; } const c = k++ ? -1 : 1; Object.assign(q, { x: J.x - f.x * 34 * (k + 0.2) + d.x * c * 24, z: J.z - f.z * 34 * (k + 0.2) + d.z * c * 24, y: J.y + 5 + 7 * k, a: J.a, b: -0.3, p: 0.1, boost: true }); }
    s.balles = []; const r = V.dessine; V.dessine = (...a) => { const K = F === 'portrait' ? 1.12 : 1; V.cam.position.set(J.x + f.x * cam[2] * K + d.x * cam[0], J.y - cam[1], J.z + f.z * cam[2] * K + d.z * cam[0]); V.cam.up.set(0, 1, 0); V.cam.fov = 52; V.cam.updateProjectionMatrix(); V.cam.lookAt(J.x - f.x * 14, J.y + (F === 'portrait' ? 4 : 5.5), J.z - f.z * 14); r(...a); };
    for (const i of ['hud', 'cmd']) document.getElementById(i).style.display = 'none'; const h = document.createElement('div'); h.innerHTML = 'ACE<br>EPOCHS'; h.style.cssText = `position:fixed;left:5%;${F === 'paysage' ? 'bottom:4%' : 'top:4%'};font:800 ${t}px/.84 "Saira Condensed",sans-serif;color:#fff;letter-spacing:-.01em;text-shadow:0 .03em 0 #d9241a,0 .06em .25em rgba(40,8,20,.65)`; document.body.append(h);
  }, [cam, t, F]);
  await p.waitForTimeout(F === 'paysage' ? 14000 : 7000); await p.screenshot({ path: `${O}/cover-${F}-${L}x${H}.png` }); await nav.close(); console.log(F);
})();
