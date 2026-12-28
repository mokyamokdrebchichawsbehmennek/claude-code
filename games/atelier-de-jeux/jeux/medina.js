// Medina Express : une mobylette, un plateau de pains chauds, des portes qui attendent. On lance au bon moment, on crie « Balak ! » pour passer.
// Tout se joue en coordonnées de rue : s, la distance parcourue ; d, l'écart au milieu (positif à gauche) ; z, la hauteur au-dessus du sol.
(function (A) {
  'use strict';
  const { borne, mix } = A, DS = 2, G = 13, PLEIN = 12;
  const LONG = [560, 820, 1120], VIT = [9.2, 11.2, 13], TOL = [2.3, 1.8, 1.45], QUOTA = [0.55, 0.65, 0.72];
  // Obstacles : demi-largeur, demi-longueur, hauteur à sauter, pains perdus.
  const GENRES = { etal: [1.0, 1.25, 1.1, 3], charrette: [0.62, 1.1, 1.15, 3], ane: [0.55, 0.95, 1.5, 2], gens: [0.32, 0.3, 1.8, 2], chat: [0.22, 0.32, 0.45, 1] };

  // ---------- La rue ----------
  function trace(graine, r) {
    const R = A.hasard(graine * 37 + 11), L = LONG[r.longueur], n = Math.round(L / DS) + 70, k = new Float32Array(n), B = A.bruit(graine + 5);
    let i = 24, h = 0;
    while (i < n - 10) {
      let c, e = 0; do c = R.entre(-0.95, 0.95); while (Math.abs(c - h) < 0.3 && e++ < 20);
      const len = Math.max(5, Math.round(Math.abs(c - h) * R.entre(26, 64) / DS)); if (i + len > n - 8) break;
      for (let j = 0; j < len; j++) k[i + j] = (c - h) / (len * DS); h = c; i += len + Math.round(R.entre(4, 17));
    }
    const kl = new Float32Array(n), x = new Float32Array(n), z = new Float32Array(n), cap = new Float32Array(n), y = new Float32Array(n), w = new Float32Array(n);
    for (let a = 0; a < n; a++) { let s = 0; for (let q = -3; q <= 3; q++) s += k[borne(a + q, 0, n - 1)]; kl[a] = s / 7; }
    h = 0; for (let a = 0; a < n; a++) { cap[a] = h; if (a) { x[a] = x[a - 1] + Math.sin(h) * DS; z[a] = z[a - 1] + Math.cos(h) * DS; } h += kl[a] * DS; y[a] = Math.min(1, a / 15) * (B(a / 34, 2) * [4.2, 7.5, 3][r.ville] + B(a / 12, 8) * 0.5); w[a] = 3.55 + B(a / 9, 4) * 0.55; }
    const T = { n, L, k: kl, x, z, cap, y, w, depart: 16, arrivee: 16 + L, commandes: [], objets: [], rampes: [], fours: [], graine };
    // Les fours : une petite place où l'on refait le plein de pain.
    const nf = Math.round(L / 145), pas = L / nf; for (let f = 1; f < nf; f++) { const s = 16 + f * pas + R.entre(-12, 12), c = R() < 0.5 ? -1 : 1; T.fours.push({ s, c, pris: false }); for (let a = 0; a < n; a++) w[a] += 1.7 * Math.exp(-(((a * DS - s) / 9) ** 2)); }
    for (let a = 0; a < n; a++) w[a] += 2.6 * borne((a * DS - T.arrivee - 2) / 8, 0, 1);
    const pres = (s, l, e) => l.some((o) => Math.abs(o.s - s) < e);
    // Les commandes : des phrases de deux à cinq portes, comme un rythme, puis une respiration.
    const v0 = VIT[r.niveau]; let s = 16 + (r.niveau ? 34 : 40), n0 = 0;
    while (s < T.arrivee - 14) {
      const q = 2 + Math.floor(R() * 4), t = R.entre(1.0, 1.45) - r.niveau * 0.08, alterne = R() < 0.55; let c = R() < 0.5 ? -1 : 1;
      for (let j = 0; j < q && s < T.arrivee - 14; j++) { if (!pres(s, T.fours, 9)) T.commandes.push({ s, c, or: n0 > 3 && R() < 0.13, prise: 0, passe: 0, n: n0++ }); if (alterne || R() < 0.25) c = -c; s += Math.max(8, v0 * (1 + 0.28 * (s - 16) / L) * t); }
      s += v0 * R.entre(0.5, 1.5);
    }
    // Les tremplins, puis les obstacles. Jamais deux ensemble sur la même portion : il reste toujours un passage.
    const D = [0.72, 1, 1.35][r.foule]; let sr = 16 + R.entre(120, 170);
    while (sr < T.arrivee - 50) { if (!pres(sr, T.fours, 22)) { const c = T.commandes.find((o) => o.s > sr + 5); if (c && c.s < sr + 30) sr = c.s - R.entre(7.5, 9.5); T.rampes.push({ s: sr, d: R.entre(-1.1, 1.1) }); } sr += R.entre(115, 175); }
    if (!T.rampes.some((q) => Math.abs(q.s - T.arrivee + 5) < 30)) T.rampes.push({ s: T.arrivee - 7, d: 0, fin: true });
    const noms = ['etal', 'etal', 'charrette', 'gens', 'gens', 'chat', 'ane']; let so = 16 + (r.niveau ? 48 : 92), avant = '', serie = 0;
    while (so < T.arrivee - 20) {
      const wi = w[Math.round(so / DS)], c = R() < 0.5 ? -1 : 1; let g = R.dans(noms); if (g === avant && g !== 'gens') g = R.dans(noms);
      if (!pres(so, T.fours, 13) && !T.rampes.some((q) => so > q.s - 13 && so < q.s + 16)) {
        const pose = (g, s, d, p = {}) => T.objets.push({ g, s, d, s0: s, d0: d, vs: 0, vd: 0, pousse: 0, touche: 0, frole: 0, n: T.objets.length, var: Math.floor(R() * 6), ...p });
        if (g === 'etal') { const cc = T.commandes.some((o) => o.c === c && Math.abs(o.s - so) < 4.2) ? -c : c; if (!T.commandes.some((o) => o.c === cc && Math.abs(o.s - so) < 4.2)) pose('etal', so, cc * (wi - 0.95)); }
        else if (g === 'charrette') pose(g, so, c * R.entre(0.2, 1.9), { vs: R.entre(1.2, 2.4) });
        else if (g === 'ane') pose(g, so, c * R.entre(0.1, 1.7), { vs: R.entre(0.7, 1.2) });
        else if (g === 'chat') pose(g, so, c * (wi - 0.4), { vd: -c * R.entre(2.6, 3.6), eveil: R.entre(15, 20) });
        else { const q = 2 + Math.floor(R() * (1.4 + r.foule * 0.8)), sens = R() < 0.6 ? -1 : 1, d0 = R.entre(-1.5, 0.6); for (let j = 0; j < q; j++) pose('gens', so + R.entre(-0.7, 0.7) + (j % 2) * 0.9, d0 + j * 0.78, { vs: sens * R.entre(0.8, 1.2) }); }
        avant = g;
      }
      so += R.entre(15, 29) / D * (v0 / 11); if (++serie % 6 === 0) so += 12;
    }
    T.quota = Math.ceil(T.commandes.length * QUOTA[r.niveau]); return T;
  }
  const P = { x: 0, y: 0, z: 0, a: 0, w: 0, k: 0 };
  function lieu(T, s, d) { const f = borne(s / DS, 0, T.n - 1.001), i = f | 0, u = f - i, a = P.a = mix(T.cap[i], T.cap[i + 1], u); P.x = mix(T.x[i], T.x[i + 1], u) + d * Math.cos(a); P.z = mix(T.z[i], T.z[i + 1], u) - d * Math.sin(a); P.y = mix(T.y[i], T.y[i + 1], u); P.w = mix(T.w[i], T.w[i + 1], u); P.k = T.k[i]; return P; }
  const larg = (T, s) => { const f = borne(s / DS, 0, T.n - 1.001), i = f | 0; return mix(T.w[i], T.w[i + 1], f - i); };

  // ---------- Les règles ----------
  function cree(r, graine, seul) {
    const T = trace(graine, r), tol = TOL[r.niveau], V0 = VIT[r.niveau];
    const s = { T, r, s: T.depart, d: 0, z: 0, vz: 0, v: 0, ld: 0, t: -1.6, pains: PLEIN, score: 0, serie: 0, record: 0, servis: 0, parfaits: 0, airs: 0, chocs: 0, froles: 0, sonne: 0, abri: 0, repos: 0, balak: 0, appui: false, crie: false, vol: [], evts: [], fin: null, ref: 0, tol, appris: { lance: 0, balak: 0 }, lent: 1, auto: !!seul, i0: 0 };
    s.mult = () => Math.min(5, 1 + Math.floor(s.serie / 4));
    s.duree = (c) => 0.2 + Math.abs(c.c * larg(T, c.s) - s.d) / 13;
    s.ecart = (c) => s.s + s.v * s.duree(c) - c.s; // où tomberait le pain si on le lançait maintenant
    s.cible = () => { let m = null, e0 = 10; for (let i = s.i0; i < T.commandes.length; i++) { const c = T.commandes[i]; if (c.s > s.s + 34) break; if (c.prise || c.passe) continue; const e = Math.abs(s.ecart(c)); if (e < e0) { e0 = e; m = c; } } return m; };
    const casse = () => { if (s.serie >= 4) s.evts.push(['fini']); s.serie = 0; };
    s.pas = (dt0, e) => {
      s.t += dt0; if (s.t < 0) return;
      const lance = !!e.b.lance, crie = !!e.b.balak; let dt = dt0; s.lent = 1;
      // Première leçon : le temps ralentit au bon moment, jusqu'au premier geste (niveau facile seulement).
      if (r.niveau === 0) { const c = T.commandes[0]; if (!s.appris.lance && c && !c.passe && s.ecart(c) > -0.5 && s.ecart(c) < tol * 0.8) s.lent = 0.07; else if (!s.appris.balak) { const o = T.objets.find((q) => q.g === 'gens' && !q.pousse); if (o && o.s - s.s < 11 && o.s > s.s) s.lent = 0.12; } dt *= s.lent; s.conseil = s.lent === 0.07 ? 'lance' : s.lent < 1 ? 'balak' : ''; s.attente = (s.attente || 0) + (s.lent < 1 ? dt0 : 0); if (s.attente > 9) { s.appris.lance = s.appris.balak = 1; } }
      const av = borne((s.s - T.depart) / T.L, 0, 1), vmax = V0 * (1 + 0.28 * av), w = larg(T, s.s) - 0.55, k = lieu(T, s.s, 0).k;
      s.v += borne(vmax - s.v, -9 * dt, 5.5 * dt); s.sonne = Math.max(0, s.sonne - dt); s.abri = Math.max(0, s.abri - dt); s.repos = Math.max(0, s.repos - dt); s.balak = Math.max(0, s.balak - dt);
      const x = borne(e.x || 0, -1, 1) * (s.sonne > 0.5 ? 0.35 : 1); s.ld += (-x * (4.6 + s.v * 0.12) - s.ld) * Math.min(1, (s.z > 0 ? 3 : 11) * dt);
      s.s += s.v * dt / Math.max(0.6, 1 - 0 * k); s.d += (s.ld - (s.z > 0 ? 0 : k * s.v * s.v * 0.12)) * dt;
      if (Math.abs(s.d) > w) { s.d = Math.sign(s.d) * w; if (s.ld * s.d > 0) { s.ld = 0; s.v -= 7 * dt; s.evts.push(['frotte']); } }
      // Tremplins et sauts.
      if (s.z <= 0) for (const q of T.rampes) if (s.s > q.s && s.s < q.s + 2.4 && !q.pris && Math.abs(s.d - q.d) < (q.fin ? 2.6 : 1.15)) { q.pris = 1; s.vz = 6.1; s.z = 0.02; s.evts.push(['saut']); }
      if (s.z > 0) { s.vz -= G * dt; s.z += s.vz * dt; if (s.z <= 0) { s.z = 0; s.evts.push(['pose']); } }
      // Le four : passer du bon côté de la place suffit.
      for (const f of T.fours) if (!f.pris && Math.abs(s.s - f.s) < 3.6 && s.d * f.c > larg(T, f.s) - 3.6) { f.pris = true; const g = PLEIN - s.pains; s.pains += g; s.evts.push(['four', g]); }
      // Crier : les passants se rangent, chacun vers le mur le plus proche. L'âne n'écoute personne.
      if (crie && !s.crie && s.balak <= 0) { s.balak = 2.6; let q = 0; for (const o of T.objets) if (o.g === 'gens' && o.s > s.s && o.s < s.s + 30) { if (!o.pousse) { o.pousse = o.d >= 0.05 * ((o.n % 3) - 1) ? 1 : -1; q++; } s.appris.balak = 1; } s.evts.push(['balak', q]); }
      s.crie = crie;
      for (const o of T.objets) {
        const loin = o.s - s.s; if (loin > 55 || loin < -14) continue; const [hw, hl, ht, perte] = GENRES[o.g], wo = larg(T, o.s) - hw - 0.15;
        if (o.g === 'chat') { if (!o.parti && loin < o.eveil * s.v / 11) o.parti = 1; if (o.parti) { o.d += o.vd * dt; if (Math.abs(o.d) > wo) { o.d = Math.sign(o.d) * wo; if (o.d * o.vd > 0) o.vd = 0; } } }
        else { if (o.vs) o.s += o.vs * dt; if (o.pousse) o.d += borne(o.pousse * wo - o.d, -3.6 * dt, 3.6 * dt); }
        if (o.touche) continue; const ds = o.s - s.s, dd = Math.abs(o.d - s.d) - hw - 0.3;
        if (Math.abs(ds) < hl + 0.75) {
          if (dd < 0 && s.z < ht) {
            if (s.abri > 0) continue; o.touche = 1; s.chocs++; const vide = !s.pains, p = Math.min(s.pains, perte); s.pains -= p; s.abri = 1.5; s.sonne = 0.8; s.v *= o.g === 'chat' ? 0.75 : 0.42; casse(); s.evts.push(['choc', o.g, p]);
            if (o.g === 'etal') s.ld = -Math.sign(o.d) * 4; if (vide) return termine(false);
          } else if (dd < 0.38 && s.z < ht && !o.frole && Math.abs(ds) < 0.5 && s.v > V0 * 0.8 && !o.pousse) { o.frole = 1; s.froles++; s.score += 50 * s.mult(); s.evts.push(['frole', 50 * s.mult()]); }
        }
      }
      // Lancer : le pain garde l'élan de la mobylette, il faut donc le lâcher avant la porte.
      if (lance && !s.appui && s.repos <= 0 && s.sonne < 0.45) {
        const c = s.cible(); if (!c) s.evts.push(['rien']); else if (!s.pains) { s.evts.push(['vide']); s.repos = 0.4; }
        else { const q = s.ecart(c), D = s.duree(c), ok = Math.abs(q) <= tol, p = Math.abs(q) <= tol * 0.4; s.appris.lance = 1; s.pains--; s.repos = 0.2; if (ok) c.prise = 1; s.vol.push({ t: 0, D, s0: s.s, d0: s.d, z0: 1 + s.z, s1: ok ? c.s : c.s + q, d1: c.c * (larg(T, c.s) - (ok ? 0.15 : 0.3)), ok, p, air: s.z > 0.15, c, q }); s.evts.push(['lance', c.c]); }
      }
      s.appui = lance;
      for (let i = s.vol.length - 1; i >= 0; i--) {
        const f = s.vol[i]; f.t += dt; if (f.t < f.D) continue; s.vol.splice(i, 1);
        if (f.ok) { f.c.prise = 2; s.servis++; s.serie++; s.record = Math.max(s.record, s.serie); if (f.p) s.parfaits++; if (f.air) s.airs++; const g = (f.p ? 200 : 100) * (f.c.or ? 3 : 1) * (f.air ? 2 : 1) * s.mult(); s.score += g; f.c.gain = g; s.evts.push(['livre', f.c, f.p, f.air, g]); } else { casse(); s.evts.push(['rate', f.s1, f.d1, f.q]); }
      }
      while (s.i0 < T.commandes.length && (T.commandes[s.i0].prise || T.commandes[s.i0].passe)) s.i0++;
      for (let i = s.i0; i < T.commandes.length && T.commandes[i].s < s.s + 12; i++) { const c = T.commandes[i]; if (!c.prise && !c.passe && s.ecart(c) > tol) { c.passe = 1; casse(); s.evts.push(['manque', c]); } }
      if (s.s >= T.arrivee + 10 && !s.vol.length) termine(true);
    };
    function termine(arrive) {
      const g = arrive && s.servis >= T.quota; if (arrive) s.score += s.pains * 50; const q = s.ref ? s.score / s.ref : 1;
      s.fin = { gagne: g, score: s.score, texte: s.score + ' points', etoiles: !g ? 0 : q >= 1 ? 3 : q >= 0.6 ? 2 : 1, titre: !arrive ? 'Tray empty!' : !g ? 'Too many hungry doors' : q >= 1 ? 'Best baker in town!' : q >= 0.6 ? 'Hot and on time' : 'Bread delivered',
        lignes: [['Doors served', s.servis + ' of ' + T.commandes.length + ' (goal ' + T.quota + ')'], ['Perfect throws', s.parfaits], ['Best streak', s.record], ['Mid-air deliveries', s.airs], ['3 stars at', s.ref || s.score]] };
    }
    if (!seul) s.ref = Math.round(A.simule('medina', graine, r, 400).score * 0.85 / 50) * 50;
    s.hud = () => [['Score', s.score], s.servis < T.quota ? ['Goal', s.servis + '/' + T.quota] : ['Doors', s.servis + '/' + T.commandes.length], ['Bread', s.pains]];
    // Reprendre après une défaite : un plateau garni ; en fin de tournée, on revient sur les dernières portes manquées.
    s.ranime = () => { s.fin = null; s.pains = Math.max(s.pains, 8); s.abri = 2.5; s.sonne = 0; s.vol = []; if (s.s < T.arrivee) return; s.s = Math.max(T.depart, T.arrivee - 260); s.d = s.z = s.vz = 0; for (const c of T.commandes) if (c.s > s.s + 12 && c.prise !== 2) c.passe = c.prise = c.triste = 0; for (const o of T.objets) { o.s = o.s0; o.d = o.d0; o.touche = o.pousse = o.frole = 0; if (o.g === 'chat') { o.parti = 0; o.vd = -Math.sign(o.d0) * 3; } } for (const q of T.rampes) if (q.s > s.s) q.pris = 0; s.i0 = 0; };
    s.avance = () => borne((s.s - T.depart) / T.L, 0, 1);
    return s;
  }

  // Pilote automatique : adroit sans être parfait. Son erreur de lancer est tirée de la partie, donc toujours la même.
  const ALEA = (a, b) => { let n = Math.imul(a + 17, 374761393) + Math.imul(b + 3, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  function ia(s) {
    const T = s.T, w = larg(T, s.s) - 0.7; let but = s.d, mieux = 1e9, crie = false;
    const F = T.fours.find((f) => !f.pris && f.s > s.s - 1 && f.s < s.s + 26), Q = T.rampes.find((q) => !q.pris && q.s > s.s && q.s < s.s + 22);
    const pref = F && s.pains < 10 ? F.c * (larg(T, F.s) - 1.6) : Q && !Q.fin && ALEA(T.graine, Q.s | 0) < 0.6 ? Q.d : 0, poids = pref ? 0.9 : 0.12;
    for (let i = -8; i <= 8; i++) {
      const d = i / 8 * w; let c = Math.abs(d - pref) * poids + Math.abs(d - s.d) * 0.25;
      for (const o of T.objets) {
        const loin = o.s - s.s; if (o.touche || loin < -1.8 || loin > 30) continue; const [hw] = GENRES[o.g], t = Math.max(0, loin) / Math.max(4, s.v - o.vs); let od = o.d; if (o.g === 'chat') od = o.parti ? o.d + o.vd * t : 0; if (o.pousse) od = o.pousse * (larg(T, o.s) - 0.5);
        const e = Math.abs(d - od) - hw - 0.55; if (e < 0) c += (30 - Math.min(29, loin)) * 0.9 * (1 - e); else if (e < 0.4) c += 0.5; if (loin < 6 && (d - od) * (s.d - od) < 0) c += 25;
        if (o.g === 'gens' && !o.pousse && loin > 3 && loin < 19 && ALEA(T.graine, o.n) < 0.9) crie = true;
      }
      if (c < mieux) { mieux = c; but = d; }
    }
    const c = s.cible(); let lance = false;
    if (c && s.pains && !s.appui) { const u = ALEA(T.graine + 9, c.n), h = ALEA(T.graine + 31, c.n), vise = (u - 0.5) * 1.5 * TOL[s.r.niveau] + (h < 0.05 + 0.03 * s.r.niveau ? 1.2 * TOL[s.r.niveau] : 0); lance = s.ecart(c) >= vise; }
    return { x: borne(-(but - s.d) * 2.2, -1, 1), y: 0, b: { lance, balak: crie && !s.crie } };
  }
  A.medina = { lieu, larg, GENRES, PLEIN };
  A.jeu({ id: 'medina', nom: 'Medina Express', phrase: 'Hot bread, narrow streets, one shout: Balak!', pas: 1 / 90, manette: 'x',
    reglages: [{ id: 'ville', nom: 'Town', choix: ['Red', 'Blue', 'White'] }, { id: 'heure', nom: 'Time', choix: ['Morning', 'Sunset', 'Night'] }, { id: 'longueur', nom: 'Distance', choix: ['Short', 'Medium', 'Long'] }, { id: 'foule', nom: 'Streets', choix: ['Calm', 'Busy', 'Packed'] }, { id: 'niveau', nom: 'Difficulty', choix: ['Easy', 'Normal', 'Hard'] }],
    boutons: () => [{ id: 'balak', nom: 'Balak!', cle: 'W', touche: ['ArrowUp', 'w', 'b', 'Shift'] }, { id: 'lance', nom: 'Throw', cle: 'Space', gros: true, touche: [' ', 'Enter', 'ArrowDown', 's'] }],
    aide: 'Steer with the arrows, A and D or the buttons. Throw (Space) when the closing ring meets the door ring. Shout Balak! (W or Up) and people step aside; stalls, carts and donkeys do not. Ride past an oven to refill. P pauses.',
    cree, ia, vue: (s, c) => A.vueMedina(s, c) });
})(typeof window !== 'undefined' ? window.Atelier : globalThis.Atelier);
