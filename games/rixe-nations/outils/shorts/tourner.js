#!/usr/bin/env node
// Tourne un short : node tourner.js <id|tous> [dossier de sortie] [adresse du jeu]
// Il faut le jeu servi en local avec ses images, Playwright, ffmpeg et Python avec numpy. Voir LISEZMOI.md.
const { chromium } = require('playwright'), { spawn, spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const [,, id = 'tous', sortie = 'shorts', adresse = 'http://localhost:8765/index.html'] = process.argv, apercu = process.env.APERCU;
const SC = require('./scenarios.js'), ici = __dirname;
async function tourne(sc) {
  fs.mkdirSync(sortie, { recursive: true });
  const nav = await chromium.launch(), page = await nav.newPage({ viewport: sc.large ? { width: 960, height: 540 } : { width: 540, height: 960 }, deviceScaleFactor: sc.large ? sc.finesse || 4 / 3 : 2 });
  page.on('pageerror', (e) => console.log('ERREUR', sc.id, e.message));
  await page.goto(adresse); await page.waitForTimeout(1500);
  const police = fs.readFileSync(path.join(ici, 'lilita-one.woff2')).toString('base64');
  await page.addStyleTag({ content: `@font-face{font-family:Lilita;src:url(data:font/woff2;base64,${police})} body>*:not(#map){display:none!important}` });
  await page.addScriptTag({ path: path.join(ici, 'film.js') });
  await page.evaluate(async (s) => { const S = (0, eval)('(' + s + ')'); await window.studio.prepare(S); }, enTexte(sc));
  const muet = path.join(sortie, sc.id + '.muet.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'faster', '-crf', '23', '-pix_fmt', 'yuv420p', '-threads', '1', muet], { stdio: ['pipe', 'inherit', 'inherit'] });
  const fini = new Promise((ok) => ff.on('close', ok)); let n = 0;
  for (;;) {
    const lot = await page.evaluate(() => { const l = []; for (let i = 0; i < 6; i++) { const x = window.studio.suivante(); if (!x) break; l.push(x); } return l; });
    if (!lot.length) break;
    for (const x of lot) { const b = Buffer.from(x, 'base64'); if (apercu && n % +apercu === 0) fs.writeFileSync(path.join(sortie, `${sc.id}-${String(n).padStart(4, '0')}.jpg`), b); n++; if (!ff.stdin.write(b)) await new Promise((ok) => ff.stdin.once('drain', ok)); }
  }
  ff.stdin.end(); await fini;
  const infos = await page.evaluate(() => window.studio.fin()); await nav.close();
  const j = path.join(sortie, sc.id + '.json'); fs.writeFileSync(j, JSON.stringify({ ...infos, musique: sc.musique, debutMusique: sc.debutMusique || 0 }));
  const r = spawnSync('python3', [path.join(ici, 'mixer.py'), j, muet, path.join(sortie, sc.id + '.mp4')], { stdio: 'inherit' });
  if (!r.status) { fs.unlinkSync(muet); fs.unlinkSync(j); }
  console.log(sc.id, n, 'images', infos.duree.toFixed(1) + ' s', JSON.stringify(infos.infos));
}
// Les scénarios contiennent de petites fonctions (textes de verdict) : on les envoie comme du code.
function enTexte(o) { return typeof o === 'function' ? o.toString() : Array.isArray(o) ? '[' + o.map(enTexte).join(',') + ']' : o && typeof o === 'object' ? '{' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + enTexte(v)).join(',') + '}' : JSON.stringify(o) ?? 'undefined'; }
(async () => { for (const sc of SC.filter((s) => id === 'tous' || id.split(',').includes(s.id))) await tourne(sc); })();
