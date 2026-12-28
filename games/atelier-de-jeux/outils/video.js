#!/usr/bin/env node
// Vidéo de présentation pour les portails : node outils/video.js <jeu> [sortie] [paysage|portrait]
// Vraies parties jouées par le pilote automatique, image par image, à vitesse réelle, sans son, 15 à 20 secondes.
// Les plans viennent de « video » dans portail/jeux/<jeu>.json : [[code de partie, début en secondes, durée], …]. La couverture ouvre la vidéo.
// ESSAI=1 : une image par demi-seconde, pour choisir les plans sans attendre.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, execFileSync } = require('child_process'), { chromium } = require('playwright'), R = path.join(__dirname, '..'), nom = process.argv[2], S = path.resolve(process.argv[3] || path.join(R, 'sortie')), F = process.argv[4] || 'paysage', ESSAI = !!process.env.ESSAI;
const C = JSON.parse(fs.readFileSync(`${R}/portail/jeux/${nom}.json`, 'utf8')), [L, H] = F === 'portrait' ? [1080, 1620] : [1920, 1080], IPS = 30, D = path.join(S, C.dossier), K = 2;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' }, duree = C.video.reduce((s, p) => s + p[2], 0) + 1; if (duree < 15 || duree > 20) { console.log('durée hors limites : ' + duree + ' s'); process.exit(1); }
(async () => {
  execFileSync(process.execPath, [__dirname + '/portail.js', nom, S]); fs.mkdirSync(S, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(D, decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(D) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }); await new Promise((ok) => srv.listen(0, ok));
  const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await nav.newPage({ viewport: { width: L / K, height: H / K }, deviceScaleFactor: 1.5 }); p.setDefaultTimeout(180000); p.on('pageerror', (e) => console.log('ERREUR', e.message)); await p.route('**/crazygames-sdk*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  // Horloge fictive : la mer, les nuages et le flou avancent d'un trentième de seconde par image, quel que soit le temps de calcul.
  await p.addInitScript(() => { const vrai = performance.now.bind(performance); performance.now = () => window.HORLOGE == null ? vrai() : window.HORLOGE; try { localStorage.setItem('atelier-lecon-ciel', '3'); } catch (e) { /* rien */ } });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.Atelier && Atelier.essai && Atelier.essai.V); await p.evaluate(() => document.fonts.load('800 40px "Saira Condensed"'));
  await p.evaluate(([L, H]) => { const A = Atelier; A.mesure = () => {}; const c = document.createElement('canvas'); c.width = L; c.height = H; window.TOILE = c; window.G = c.getContext('2d'); }, [L, H]);
  const sortie = `${S}/${nom}-video-${F}.mp4`, ff = ESSAI ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(IPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', sortie], { stdio: ['pipe', 'inherit', 'inherit'] });
  const ecrit = (b) => new Promise((ok) => ff.stdin.write(b) ? ok() : ff.stdin.once('drain', ok)); let n = 0; const t0 = Date.now();
  const couv = `${R}/../usine/depots/${nom}/cover-${F === 'portrait' ? 'portrait-800x1200' : 'paysage-1920x1080'}.jpg`;
  if (ff && fs.existsSync(couv)) { const b = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', couv, '-vf', `scale=${L}:${H}`, '-q:v', '2', '-f', 'mjpeg', '-'], { maxBuffer: 5e7 }); for (let i = 0; i < IPS; i++) { await ecrit(b); n++; } }
  for (const [i, [code, debut, dur]] of C.video.entries()) {
    await p.evaluate(([code, debut]) => { const E = Atelier.essai; E.ouvre(code); E.lance(); document.getElementById('bpause').click(); for (const x of ['hud', 'cmd', 'pause']) document.getElementById(x).style.display = 'none'; const s = E.sim, pas = Atelier.jeux[Atelier.config.jeu].pas; window.PAS = pas; window.HORLOGE = 1e6; while (s.t < debut - 1.2 && !s.fin) s.pas(pas, Atelier.jeux[Atelier.config.jeu].ia(s)); s.evts.length = 0; window.RESTE = 0; window.avance = (dessine) => { RESTE += 1 / 30; const def = Atelier.jeux[Atelier.config.jeu]; while (RESTE >= PAS) { s.pas(PAS, def.ia(s)); RESTE -= PAS; } HORLOGE += 1000 / 30; const V = E.V; V.maj(1 / 30, 1); if (!dessine) return null; G.setTransform(1, 0, 0, 1, 0, 0); G.drawImage(document.getElementById('scene'), 0, 0, TOILE.width, TOILE.height); const k = TOILE.width / V.W; G.setTransform(k, 0, 0, k, 0, 0); G.save(); V.plan(G, V.W, V.H); G.restore(); return TOILE.toDataURL('image/jpeg', 0.93).slice(23); }; }, [code, debut]);
    await p.evaluate((n) => { for (let i = 0; i < n; i++) avance(false); }, ESSAI ? 6 : 36); // la caméra se place et les fumées se remplissent avant le plan
    const N = Math.round(dur * IPS); for (let k = 0; k < N; k++) { const garde = !ESSAI || k % 15 === 0, x = await p.evaluate((g) => avance(g), garde); if (!garde) continue; const b = Buffer.from(x, 'base64'); if (ff) await ecrit(b); if (ESSAI || k % 45 === 20) fs.writeFileSync(`${S}/${nom}-plan-${F}-${i}-${String(k).padStart(3, '0')}.jpg`, b); n++; }
    console.log(`plan ${i + 1}/${C.video.length} ${code}, ${n} images, ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  await nav.close(); srv.close(); if (ff) { ff.stdin.end(); await new Promise((ok) => ff.on('close', ok)); console.log('ok', sortie, (fs.statSync(sortie).size / 1048576).toFixed(1) + ' Mo'); }
})();
