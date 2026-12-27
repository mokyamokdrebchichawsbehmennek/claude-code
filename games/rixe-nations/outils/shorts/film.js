// Studio des shorts, côté page : avance le jeu image par image et compose l'image 1080 × 1920 (jeu + titres).
// Chargé par tourner.js dans la page du jeu. Rien n'est truqué : le combat est celui du mode Arène, graine fixe.
(() => {
  const F = window.__escarmouche.film, G = window.__escarmouche, D = G.D, W = 1080, H = 1920, IPS = 30, PAS = 1 / 60;
  // Deux hasards séparés : celui du combat (graine fixe) et celui du dessin, pour que la répétition donne la même bataille.
  const suite = (a) => () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let combat = suite(1); const dessin = suite(99);
  Math.random = dessin;
  const joue = (f) => { Math.random = combat; try { return f(); } finally { Math.random = dessin; } };
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true }), jeu = document.getElementById('map');
  const OR = '#ffcf4a', NOIR = '#10161b';
  const clamp = (v) => Math.max(0, Math.min(1, v)), pop = (t, d = 0.28) => { const k = clamp(t / d); return k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
  const images = {};
  const img = (src) => images[src] || (images[src] = Object.assign(new Image(), { src }));
  const art = (key) => img(D.UNITES[key].img);

  // Texte à gros contour ; *mot* passe en doré. Renvoie la hauteur occupée.
  function texte(t, x, y, taille, o = {}) {
    const lignes = t.split('\n'), max = o.max || 960;
    g.save(); g.translate(x, y); g.scale(o.k || 1, o.k || 1); g.rotate(o.a || 0);
    g.textBaseline = 'middle'; g.lineJoin = 'round'; g.textAlign = 'left';
    lignes.forEach((l, i) => {
      let s = taille; const nu = l.replace(/\*/g, '');
      g.font = s + 'px Lilita'; const w0 = g.measureText(nu).width; if (w0 > max) { s = Math.floor(s * max / w0); g.font = s + 'px Lilita'; }
      let cx = -g.measureText(nu).width / 2, or = false; const cy = (i - (lignes.length - 1) / 2) * taille * 1.06;
      const morceaux = l.split('*');
      for (const passe of [0, 1]) { let px = cx; or = false; for (const m of morceaux) {
        if (!passe) { g.strokeStyle = NOIR; g.lineWidth = s * 0.26; g.strokeText(m, px, cy + s * 0.05); g.strokeText(m, px, cy); }
        else { g.fillStyle = or ? (o.or || OR) : o.c || '#fff'; g.fillText(m, px, cy); }
        px += g.measureText(m).width; or = !or; } }
    });
    g.restore();
  }
  function vignette(key, x, y, h, o = {}) {
    const m = typeof key === 'string' ? art(key) : key; if (!m.naturalWidth) return;
    let w = h * m.naturalWidth / m.naturalHeight; if (w > (o.max || 460)) { h *= (o.max || 460) / w; w = o.max || 460; }
    g.save(); g.translate(x, y); g.scale((o.miroir ? -1 : 1) * (o.k || 1), o.k || 1); g.rotate(o.a || 0);
    g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 26; g.shadowOffsetY = 12; if (o.gris) g.filter = 'grayscale(1) brightness(.5)'; else if (key === 'chaos-devoreur') g.filter = 'sepia(1) saturate(5) hue-rotate(225deg) brightness(.9)';
    g.imageSmoothingQuality = 'high'; g.drawImage(m, -w / 2, -h, w, h); g.restore();
  }
  const boite = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  function bandeau() {
    const a = g.createLinearGradient(0, 0, 0, 700); a.addColorStop(0, 'rgba(10,15,19,.86)'); a.addColorStop(0.6, 'rgba(10,15,19,.5)'); a.addColorStop(1, 'rgba(10,15,19,0)');
    g.fillStyle = a; g.fillRect(0, 0, W, 700);
    const b = g.createLinearGradient(0, 1300, 0, H); b.addColorStop(0, 'rgba(10,15,19,0)'); b.addColorStop(1, 'rgba(10,15,19,.8)'); g.fillStyle = b; g.fillRect(0, 1300, W, 620);
  }
  function marque(y = 1560) { texte('RIXE *NATIONS*', 540, y, 52); const a = window.studio.sc.sc.adresse; if (a) texte(a, 540, y + 62, 46, { c: '#cfe6ff' }); }
  function score() {
    const A = F.A, n = F.n(), N = A.camps.length;
    if (N === 2) A.camps.forEach((c, i) => {
      const x = i ? 530 : 90, w = 420;
      boite(x, 398, w, 116, 26, 'rgba(12,18,23,.86)'); g.fillStyle = c.color; g.beginPath(); g.roundRect(x + 14, 492, Math.max(0, (w - 28) * n[i] / c.n0), 12, 6); g.fill();
      vignette(c.liste[0][0], x + 74, 486, 96, { max: 116, gris: !n[i] });
      const k = 1 + 0.35 * clamp(1 - (A.t - (c.chg || -9)) / 0.25); if (c.vu !== n[i]) { c.vu = n[i]; c.chg = A.t; }
      texte(String(n[i]), x + 190, 446, 78, { k, c: c.color }); texte('/ ' + c.n0, x + 320, 456, 40, { c: '#cfd8dc' });
    });
    else A.camps.forEach((c, i) => { const x = 125 + i * 125; boite(x - 56, 398, 112, 122, 22, n[i] ? 'rgba(12,18,23,.86)' : 'rgba(12,18,23,.5)');
      vignette(c.liste[0][0], x, 502, 92, { max: 100, gris: !n[i] });
      const pv = F.pv()[i], tot = D.UNITES[c.liste[0][0]].pv * c.n0; g.fillStyle = c.color; g.fillRect(x - 46, 506, 92 * clamp(pv / tot), 8);
      if (!n[i]) { g.strokeStyle = '#ff4b3a'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 34, 424); g.lineTo(x + 34, 486); g.moveTo(x + 34, 424); g.lineTo(x - 34, 486); g.stroke(); } });
  }
  function scene(secousse) {
    const z = secousse || 0; F.dessine();
    g.drawImage(jeu, (dessin() - 0.5) * z, (dessin() - 0.5) * z, W, H); if (z) g.drawImage(jeu, 0, 0, W, H, (dessin() - 0.5) * z - z, (dessin() - 0.5) * z - z, W + 2 * z, H + 2 * z);
  }

  // ----- Scénarios -----
  // Une séquence d'arène : pose, combat ramené à « duree » secondes (fin au ralenti), résultat.
  function arene(q, sons, t0) {
    const init = () => { combat = suite(q.graine || 1); joue(() => F.arene(q.a)); };
    init(); F.sons();
    joue(() => { while (F.A.phase !== 'fini') F.pas(PAS); });
    const A0 = F.A, L = A0.finT - 1.6, gagne = A0.camps.indexOf(A0.fin), reste = A0.reste, fin = A0.fin; F.sons();
    init();
    const pose = q.pose ?? 1.5, D1 = Math.max(1, q.duree - 1.2), v = Math.max(1, (L - 0.9) / D1), Dc = (L - 0.9) / v + 1.2, res = q.resultat ?? 1.8;
    // Temps de l'image → temps du combat.
    const T = (t) => t < pose ? 1.6 * t / pose : t < pose + Dc - 1.2 ? 1.6 + (t - pose) * v : t < pose + Dc ? 1.6 + L - 0.9 + (t - pose - Dc + 1.2) * 0.75 : 1.6 + L + (t - pose - Dc) * 0.8;
    let sim = 0, sec = 0;
    return { total: pose + Dc + res, gagne, reste, n0: fin ? fin.n0 : 0, vitesse: v, fin, image(t) {
      const but = T(t); joue(() => { while (sim + PAS / 2 < but) { F.pas(PAS); sim += PAS; } });
      for (const s of F.sons()) { sons.push([t0 + t, s[1], s[3], s[4]]); if (s[3] === 'chute') sec = 26; else if (s[1] === 70 || s[1] === 80) sec = Math.max(sec, 9); }
      sec *= 0.84; scene(sec > 1 ? sec : 0); bandeau();
      if (q.titre) texte(q.titre, 540, q.yTitre || 250, q.taille || 92, { k: q.sansPop ? 1 : pop(t + 0.12) });
      score();
      if (v > 1.4 && t > pose && t < pose + Dc - 1.2) texte('accéléré ×' + (v < 3 ? v.toFixed(1).replace('.', ',') : Math.round(v)), 540, 566, 34, { c: '#cfd8dc' });
      // Affiche d'ouverture : les deux camps en grand, qui s'écartent quand le combat commence.
      if (q.affiche !== false && t < pose + 0.25) {
        const e = clamp((t - pose + 0.15) / 0.4) ** 2 * 900, C = F.A.camps, d = Math.sin(t * 6) * 8;
        if (C.length === 2) { vignette(C[0].liste[0][0], 285 - e, 1130 + d, 520, { max: 480, k: pop(t + 0.18) }); vignette(C[1].liste[0][0], 795 + e, 1130 - d, 520, { max: 480, k: pop(t + 0.12), miroir: true }); if (!e) texte('*VS*', 540, 900, 150, { k: pop(t + 0.05) }); }
        else C.forEach((c, i) => vignette(c.liste[0][0], [200, 540, 880, 330, 750, 330, 750][i] + (i % 3 - 1) * e, [840, 820, 840, 1050, 1050, 1260, 1260][i] - e * (i > 2 ? -1 : 1), 250, { max: 300, k: pop(t - i * 0.05 + 0.3) }));
      }
      if (t < pose && q.question) texte(q.question, 540, 1330, 84, { k: pop(t - 0.25) || 0.001 });
      const f = t - pose - Dc;
      if (f > 0) {
        const c = fin, k = pop(f);
        if (q.verdict) texte(q.verdict(gagne, reste, c), 540, 1230, 96, { k });
        else if (c) { vignette(c.liste[0][0], 540, 1190, 440, { k, max: 700 }); texte('*' + (c.liste.length > 1 || A0.camps.length > 2 ? D.FACTIONS[c.liste[0][0] === 'chaos-devoreur' ? 'militaires' : D.UNITES[c.liste[0][0]].faction].nom : D.UNITES[c.liste[0][0]].nom).toUpperCase() + '*', 540, 1270, 96, { k, or: c.color });
          texte(q.apres ? q.apres(gagne, reste) : reste + ' survivant' + (reste > 1 ? 's' : ''), 540, 1375, 60, { k }); }
        else texte('*MATCH NUL !*', 540, 1230, 110, { k });
      }
      marque();
    } };
  }
  // Image nue, sans titres : la vidéo d'accueil du site.
  function nu(q, sons, t0) {
    combat = suite(q.graine || 1); joue(() => F.arene(q.a)); F.marge.haut = 30; F.marge.bas = q.bas || 60; F.marge.zMax = 1.5; let sim = 0;
    return { total: q.duree, image(t) { const but = (q.debut || 0) + t; joue(() => { while (sim < but) { F.pas(PAS); sim += PAS; } }); F.sons(); if (cv.width !== jeu.width) { cv.width = jeu.width; cv.height = jeu.height; } F.dessine(); g.drawImage(jeu, 0, 0); } };
  }
  // Bande-annonce en paysage : des plans courts (arène, ville, peuples, carton final) avec un mot fort par plan.
  function bande(q, sons, t0) {
    const L = 1920, l = 1080; let sim = q.debut || 0, pret = false, cx = 0, cy = 0;
    const soleil = (c, y = 560) => { g.fillStyle = c; g.fillRect(0, 0, L, l); g.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; g.beginPath(); g.moveTo(960, y); g.lineTo(960 + Math.cos(a) * 2400, y + Math.sin(a) * 2400); g.lineTo(960 + Math.cos(a + 0.157) * 2400, y + Math.sin(a + 0.157) * 2400); g.fill(); } };
    const figure = (src, x, y, h, k = 1, miroir) => { const m = img(src); if (!m.naturalWidth) return; const w = h * m.naturalWidth / m.naturalHeight; g.save(); g.translate(x, y); g.scale((miroir ? -1 : 1) * k, k); g.imageSmoothingQuality = 'high'; g.drawImage(m, -w / 2, -h, w, h); g.restore(); };
    const mots = (t) => { const m = (q.mots || []).filter(([d]) => t >= d).pop(); if (m) texte(m[1], 960, m[2] || 900, m[3] || 150, { max: 1760, k: pop(t - m[0] + 0.05) }); };
    const joueSons = (t) => { for (const x of F.sons()) sons.push([t0 + t, x[1], x[3], x[4]]); };
    return { total: q.duree, attend: (q.peuples || q.fin || []).map((x) => img(x[0])), image(t) {
      if (cv.width !== L) { cv.width = L; cv.height = l; }
      if (!t) sons.push([t0, 0, 'clap', 1]);
      if (q.a) {
        if (!pret) { pret = true; combat = suite(q.graine || 1); joue(() => { F.arene(q.a); for (let s = 0; s < (q.debut || 0); s += PAS) F.pas(PAS); }); F.sons(); }
        const but = (q.debut || 0) + t * (q.vitesse || 1); joue(() => { while (sim < but) { F.pas(PAS); sim += PAS; } }); joueSons(t);
        const V = G.units.filter((u) => u.alive), mx = V.reduce((n, u) => n + u.x, 0) / (V.length || 1), my = V.reduce((n, u) => n + u.y, 0) / (V.length || 1);
        // « vedette » : la caméra garde aussi ce personnage dans le cadre.
        const v = q.vedette && V.find((u) => u.key === q.vedette), tx = v ? (mx + v.x) / 2 : mx, ty = v ? (my + v.y) / 2 : my;
        if (!cx) { cx = tx; cy = ty; } cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
        const z = (q.z || 1.1) * (1 + 0.05 * t); G.cam.z = z; G.cam.x = cx - 480 / z; G.cam.y = cy - (q.haut || 235) / z; F.dessine(); g.drawImage(jeu, 0, 0, L, l);
      } else if (q.ville) {
        if (!pret) { pret = true; sim = 0; combat = suite(3); if (F.A) document.getElementById('arQuitter').click(); joue(() => { document.getElementById('btnPlay').click(); G.loadMap(D.CARTES[q.ville]); document.querySelector('[data-depart="camp"]').click(); document.getElementById('btnStart').click(); G.mode = 'economie'; }); F.sons(); }
        const but = 215 * Math.min(1, t / (q.duree - 0.4)); joue(() => { while (sim < but && G.running) { F.pas(1 / 20); sim += 1 / 20; } }); F.sons();
        const b = G.buildings.find((o) => o.team === 'blue' && o.def.qg), n = G.buildings.filter((o) => o.team === 'blue' && o.state === 'pret').length; if (n !== q.vu) { if (q.vu) sons.push([t0 + t, 0, 'bois', 0.9]); q.vu = n; }
        const z = 1.15 - 0.07 * t; G.cam.z = z; G.cam.x = b.x - 480 / z; G.cam.y = b.y - 250 / z; F.dessine(); g.drawImage(jeu, 0, 0, L, l);
      } else if (q.peuples) {
        const d = q.duree / q.peuples.length, i = Math.min(q.peuples.length - 1, Math.floor(t / d)), [src, nom, c, h] = q.peuples[i], k = t - i * d;
        if (i !== q.vu) { q.vu = i; if (i) sons.push([t0 + t, 0, 'clap', 0.9]); }
        soleil(c); figure(src, 1390, 960, h || 780, pop(k + 0.14)); texte('*' + nom.replace('\n', '*\n*') + '*', 520, 560, 150, { max: 800, k: pop(k + 0.1) }); texte((i + 1) + ' / 7', 520, 330, 70);
      } else if (q.fin) {
        soleil('#5b32b4', 460); q.fin.forEach(([src, x, h, m], i) => figure(src, x, 1010, h, pop(t - 0.12 * i + 0.1) || 0.001, m));
        texte('*RIXE*', 960, 235, 260, { k: pop(t + 0.1), a: -0.04 }); texte('NATIONS', 960, 420, 150, { k: pop(t), a: -0.04 }); texte(q.phrase, 960, 590, 74, { k: pop(t - 0.5) || 0.001 });
        const a = window.studio.sc.sc.adresse; if (a) texte(a, 960, 690, 64, { c: '#cfe6ff', k: pop(t - 0.8) || 0.001 });
      }
      if (q.a || q.ville) { const b = g.createLinearGradient(0, 640, 0, l); b.addColorStop(0, 'rgba(10,15,19,0)'); b.addColorStop(1, 'rgba(10,15,19,.75)'); g.fillStyle = b; g.fillRect(0, 640, L, 440); }
      mots(t);
    } };
  }
  // Carton de fin : la question à laquelle on répond en commentaire.
  function carton(c, sons, t0) {
    let fond = null; sons.push([t0, 0, 'cymbale', 1]);
    return { total: c.duree || 3, image(t) {
      if (!fond) { fond = document.createElement('canvas'); fond.width = W / 8; fond.height = H / 8; const f = fond.getContext('2d'); f.drawImage(jeu, 0, 0, W / 8, H / 8); f.fillStyle = 'rgba(12,18,23,.62)'; f.fillRect(0, 0, W, H); }
      g.imageSmoothingQuality = 'high'; g.drawImage(fond, 0, 0, W, H);
      texte(c.titre, 540, 300, c.taille || 104, { k: pop(t + 0.1) });
      if (c.duel) { const [a, b] = c.duel, d = Math.sin(t * 5) * 8; vignette(a, 285, 1010 + d, 480, { max: 430, k: pop(t - 0.1) || 0.001 }); vignette(b, 795, 1010 - d, 480, { max: 430, k: pop(t - 0.2) || 0.001, miroir: true }); texte('*VS*', 540, 800, 130, { k: pop(t - 0.3) || 0.001 });
        texte(c.noms[0], 285, 1090, 62, { max: 450, c: '#6fb8f0' }); texte(c.noms[1], 795, 1090, 62, { max: 450, c: '#ff8a68' }); }
      // Trois portes, même prix : le spectateur choisit pendant le compte à rebours.
      if (c.portes) {
        c.portes.forEach(([k, nom], i) => { const x = 200 + i * 340, e = pop(t - i * 0.12 + 0.2) || 0.001; g.save(); g.translate(x, 860); g.scale(e, e); boite(-158, -300, 316, 600, 34, ['#2f6da3', '#8a5a28', '#5b32b4'][i]); boite(-158, 170, 316, 130, 34, 'rgba(12,18,23,.75)'); g.restore();
          vignette(k, x, 1010, 330, { max: 290, k: e }); texte(nom, x, 1096, 58, { max: 290, k: e }); });
        const r = Math.max(1, Math.ceil(c.duree - t)); texte('*' + r + '*', 540, 480, 120, { k: 1 + 0.3 * clamp(1 - ((c.duree - t) % 1 === 0 ? 0 : 1 - (c.duree - t) % 1) / 0.25) });
        if (r !== c.vu) { c.vu = r; sons.push([t0 + t, 0, 'bois', 1]); }
      }
      if (c.centre) vignette(c.centre, 540, 1040 + Math.sin(t * 4) * 10, 560, { max: 800, k: pop(t) });
      texte(c.appel, 540, 1290, 74, { k: pop(t - 0.35) || 0.001 });
      marque();
    } };
  }
  // « Mets pause » : les figurines défilent trop vite pour choisir, la capture d'écran décide.
  function pause(c, sons, t0) {
    const K = Object.keys(D.UNITES).filter((k) => c.peuples.includes(D.UNITES[k].faction) && !/-sec-/.test(k) && /webp|png/.test(D.UNITES[k].img)); K.forEach(art);
    const ordre = K.map((k) => [dessin(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); let vu = -1;
    const V = c.verbes;
    return { total: c.duree, attend: K.map(art), image(t) {
      const i = Math.floor(t * 10), k = ordre[i % ordre.length], u = D.UNITES[k], col = c.couleurs[u.faction];
      if (i !== vu) { vu = i; sons.push([t0 + t, 0, 'tic', 0.5]); }
      const f = g.createRadialGradient(540, 860, 80, 540, 900, 1150); f.addColorStop(0, col); f.addColorStop(1, '#0d1317'); g.fillStyle = f; g.fillRect(0, 0, W, H);
      texte(c.titre, 540, 262, 104); vignette(k, 540, 1080, 620, { max: 820 });
      texte('*' + u.nom.replace(/ \(.*/, '').replace(/ « .*/, '').toUpperCase() + '*', 540, 1160, 92, { max: 900 }); texte(D.FACTIONS[u.faction].nom, 540, 1250, 56);
      texte(V[(i * 7) % V.length], 540, 1345, 56, { max: 880 }); marque();
    } };
  }
  // Une vraie partie accélérée : l'intendant bâtit seul, la caméra recule.
  function ville(c, sons, t0) {
    combat = suite(c.graine || 3); let pret = false, sim = 0, sec = 0;
    const q = () => G.buildings.find((b) => b.team === 'blue' && b.def.qg);
    return { total: c.duree, image(t) {
      if (!pret) { pret = true; joue(() => { document.getElementById('btnPlay').click(); G.loadMap(D.CARTES[c.carte]); document.querySelector('[data-depart="' + c.depart + '"]').click(); document.getElementById('btnStart').click(); G.mode = c.mode; }); F.sons(); }
      const but = c.minutes * 60 * Math.pow(clamp(t / (c.duree - 1.5)), 1.15); joue(() => { while (sim < but && G.running) { F.pas(1 / 20); sim += 1 / 20; } });
      F.sons();
      const B = G.buildings.filter((b) => b.team === 'blue'), n = B.filter((b) => b.state === 'pret').length, z = 1.15 - 0.62 * clamp(t / c.duree), b = q() || { x: 0, y: 0 };
      G.cam.z = z; G.cam.x = b.x - 540 / z / 2; G.cam.y = b.y - 940 / z / 2;
      if (n !== c.vu) { if (c.vu !== undefined && n > c.vu) sons.push([t0 + t, 0, 'bois', 0.9]); c.vu = n; c.chg = t; }
      scene(0); bandeau(); texte(c.titre, 540, 250, 92, { k: pop(t + 0.12) });
      boite(90, 398, 420, 116, 26, 'rgba(12,18,23,.86)'); boite(530, 398, 420, 116, 26, 'rgba(12,18,23,.86)');
      texte('*' + n + '* bâtiment' + (n > 1 ? 's' : ''), 300, 458, 54, { max: 380, k: 1 + 0.2 * clamp(1 - (t - c.chg) / 0.25) }); texte('*' + G.units.filter((u) => u.team === 'blue').length + '* habitants', 740, 458, 54, { max: 380 });
      const s = Math.floor(sim); texte(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), 540, 1330, 110); texte(c.sous, 540, 1430, 50, { max: 860 }); marque();
    } };
  }
  const GENRES = { arene, nu, bande, carton, pause, ville };
  window.studio = {
    async prepare(sc) {
      await Promise.all(sc.suite.flatMap((q) => (q.peuples || q.fin || []).filter(Array.isArray).map((x) => img(x[0]).decode())));
      await document.fonts.load('80px Lilita'); F.on(true);
      Object.assign(F.marge, { haut: 285, bas: 215, zMax: sc.zMax || 1.3 });
      const sons = [], parts = []; let t0 = 0;
      this.sc = { sons, parts, sc, i: 0, k: 0, tk: 0, t0: 0, infos: [] };
    },
    // Image suivante (JPEG en base64), ou null à la fin.
    suivante() {
      const S = this.sc; if (S.k >= S.sc.suite.length) return null;
      if (!S.cour) { const q = S.sc.suite[S.k]; S.cour = GENRES[q.genre || 'arene'](q, S.sons, S.t0); S.tk = 0; if (S.cour.gagne !== undefined) S.infos.push({ a: q.a, gagne: S.cour.gagne, reste: S.cour.reste, vitesse: +S.cour.vitesse.toFixed(2), debut: +S.t0.toFixed(2), total: +S.cour.total.toFixed(2) }); }
      g.clearRect(0, 0, W, H); S.cour.image(S.tk); S.tk += 1 / IPS; S.i++;
      if (S.tk >= S.cour.total) { S.t0 += Math.round(S.cour.total * IPS) / IPS; S.k++; S.cour = null; }
      return cv.toDataURL('image/jpeg', 0.93).slice(23);
    },
    fin() { const S = this.sc; return { sons: S.sons, duree: S.t0, infos: S.infos }; },
  };
})();
