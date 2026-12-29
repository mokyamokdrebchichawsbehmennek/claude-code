#!/usr/bin/env node
// Couvertures d'Odd Armies, tirées d'une vraie scène du jeu : node outils/couvertures-armees.js <dossier de la version portail> <sortie> <paysage|portrait|carre>
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), [,, D, O, F = 'paysage'] = process.argv, [L, H, t] = { paysage: [1920, 1080, 250], portrait: [800, 1200, 220], carre: [800, 800, 170] }[F];
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(path.resolve(D), q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); if (!f.startsWith(path.resolve(D)) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }); await new Promise((ok) => srv.listen(0, ok));
  const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await nav.newPage({ viewport: { width: L, height: H } }); p.setDefaultTimeout(90000); await p.route('**/crazygames-sdk*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' })); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.Atelier && Atelier.essai && Atelier.essai.V);
  await p.evaluate(([t, F, T]) => {
    const A = Atelier, E = A.essai, W = F === 'paysage'; A.mesure = () => {}; E.ouvre('armees-3-0-0-0-0-0'); E.lance(); const s = E.sim, V = E.V; for (let i = 0; i < 60; i++) s.pas(1 / 60, { x: 0, y: 0, b: {} }); V.plan = () => {};
    // Une vraie mêlée, arrêtée au moment du contact : poules contre T-Rex.
    s.duel = { a: 'poule', b: 'trex', na: 80, nb: 1 }; s.M = A.armees.melee(A.hasard(4), 'poule', 80, 'trex', 1); s.phase = 'combat'; s.choix1 = 0; s.lache = { fait: false, t: 0, x: 99, z: 99, k: 'enclume' }; while (s.M.t < T) { A.armees.pas(s.M, 1 / 60); } s.M.evts = s.M.evts.filter((e) => e[0] === 'mort'); s.evts.length = 0; s.pas = () => {};
    let n = 0; const r = V.dessine, M = s.M; let i0 = 0; for (let i = 0; i < M.N; i++) if (M.camp[i]) i0 = i; const X = M.x[i0], Z = M.z[i0]; M.cap[i0] = -0.75; M.coup[i0] = 0.12; V.lenteur = () => 0; const maj = V.maj; V.maj = (dt, u) => maj(n++ < 9 ? 0.022 : 0, u);
    V.dessine = (...a) => { const [dx, dy, dz, lx, ly, f] = { paysage: [-3.6, 2.0, 7.6, -2.6, 2.1, 46], portrait: [-1.6, 2.2, 9.6, -0.2, 3.0, 50], carre: [-1.8, 2.0, 7.8, -0.2, 2.6, 50] }[F]; V.cam.position.set(X + dx, dy, Z + dz); V.cam.fov = f; V.cam.updateProjectionMatrix(); V.cam.lookAt(X + lx, ly, Z); r(...a); };
    for (const i of ['hud', 'cmd']) document.getElementById(i).style.display = 'none'; const h = document.createElement('div'); h.innerHTML = 'ODD<br>ARMIES'; h.style.cssText = `position:fixed;${W ? 'left:4.5%;top:6%' : 'left:0;right:0;text-align:center;top:3%'};font:800 ${t}px/.84 "Saira Condensed",sans-serif;color:#fff;letter-spacing:-.01em;text-shadow:0 .03em 0 #6d3fd1,0 .06em .22em rgba(30,12,60,.8)`; document.body.append(h);
  }, [t, F, +(process.env.T || 2.3)]);
  await p.waitForTimeout(F === 'paysage' ? 9000 : 5000); await p.screenshot({ path: `${O}/cover-${F}-${L}x${H}.png` }); await nav.close(); srv.close(); console.log(F);
})().catch((e) => { console.log(e.message); process.exit(1); });
