// Odd Armies : deux armées absurdes, un pronostic, dix secondes de mêlée sur une île, une série à garder.
// Aucune mise : on devine qui gagne, et on peut lâcher un seul objet par combat pour aider son camp.
// x : rouge à gauche (-), bleu à droite (+). z : profondeur. L'île est ronde ; qui est poussé au-delà du bord tombe.
(function (A) {
  'use strict';
  const { borne } = A, RAY = 13, MAX = 260, DUREE = 26;
  // pv, v vitesse, d dégâts, c cadence, p portée, r rayon, m masse, k recul infligé, n effectif de référence, zone (rayon des coups), tir (portée des projectiles)
  const T = {
    poule: { nom: 'Chicken', noms: 'Chickens', pv: 11, v: 5.2, d: 3.2, c: 0.55, p: 0.35, r: 0.26, m: 0.35, k: 0.3, n: 70, mot: 'Tiny and furious' },
    pingouin: { nom: 'Penguin', noms: 'Penguins', pv: 24, v: 3.4, d: 7, c: 0.9, p: 0.4, r: 0.32, m: 0.7, k: 2.2, n: 42, glisse: 9, mot: 'Belly-slide attack' },
    nain: { nom: 'Garden Gnome', noms: 'Garden Gnomes', pv: 30, v: 3.1, d: 10, c: 0.8, p: 0.4, r: 0.3, m: 0.8, k: 0.8, n: 36, saut: 5.5, mot: 'Jumps into the crowd' },
    crabe: { nom: 'Crab', noms: 'Crabs', pv: 46, v: 3, d: 8, c: 0.6, p: 0.45, r: 0.4, m: 1.1, k: 0.6, n: 28, armure: 2.4, mot: 'Hard shell, walks sideways' },
    mamie: { nom: 'Grandma', noms: 'Grandmas', pv: 58, v: 2.3, d: 17, c: 0.85, p: 0.75, r: 0.36, m: 1, k: 5.5, n: 18, mot: 'Handbag with a brick in it' },
    chevalier: { nom: 'Knight', noms: 'Knights', pv: 88, v: 2.7, d: 21, c: 0.8, p: 0.8, r: 0.4, m: 1.6, k: 1.4, n: 14, armure: 3.2, mot: 'Slow, solid armor' },
    neige: { nom: 'Snowman', noms: 'Snowmen', pv: 52, v: 1.6, d: 13, c: 1.15, p: 0.5, r: 0.42, m: 1.6, k: 2.4, n: 16, tir: 11, vt: 15, froid: 0.7, mot: 'Snowballs slow you down' },
    sorcier: { nom: 'Wizard', noms: 'Wizards', pv: 34, v: 2, d: 22, c: 2.3, p: 0.5, r: 0.34, m: 0.8, k: 3, n: 9, tir: 12, vt: 11, zone: 1.7, mot: 'Fireballs hit a whole group' },
    taureau: { nom: 'Bull', noms: 'Bulls', pv: 230, v: 3.6, d: 30, c: 1, p: 0.55, r: 0.75, m: 6, k: 5, n: 6, charge: 10.5, zone: 0.7, mot: 'Charges in a straight line' },
    trex: { nom: 'T-Rex', noms: 'T-Rexes', pv: 500, v: 3.1, d: 36, c: 1.05, p: 1.1, r: 1.35, m: 22, k: 5, n: 1, zone: 1.5, mot: 'It is a T-Rex' },
  }, IDS = Object.keys(T);
  // Combien de A valent l'effectif de référence de B (A est le plus léger des deux) : mesuré par outils/equilibre-armees.js, jamais écrit à la main.
  const PAIRS = A.armeesPairs || {};
  const TROUPES = [['poule', 'pingouin', 'crabe', 'taureau', 'mamie', 'trex'], ['chevalier', 'sorcier', 'nain', 'neige', 'trex', 'poule'], IDS];
  const OBJETS = {
    enclume: { nom: 'Anvil', d: 'Flattens a small spot. Yours too!', r: 1.7 }, banane: { nom: 'Bananas', d: 'Rivals there slip and fall', r: 3.4 },
    gateau: { nom: 'Cake', d: 'Heals and speeds up your side', r: 3.4 }, vent: { nom: 'Giant Fan', d: 'Blows rivals off the island', r: 3.8 },
  }, OIDS = Object.keys(OBJETS);

  // ---------- La mêlée ----------
  function melee(R, a, na, b, nb) {
    const N = na + nb, F = (k = N) => new Float32Array(k), M = { N, t: 0, x: F(), z: F(), y: F(), vx: F(), vz: F(), vy: F(), pv: F(), cd: F(), ko: F(), gel: F(), vif: F(), elan: F(), ax: F(), az: F(), dg: F(), choc: F(), cap: F(), coup: F(), camp: new Uint8Array(N), ty: new Uint8Array(N), mort: new Uint8Array(N), cible: new Int16Array(N).fill(-1), tirs: [], evts: [], types: [T[a], T[b]], n0: [na, nb], n: [na, nb], fini: -1, R };
    // Rangs serrés, en miroir. Les camps sont mêlés dans les tableaux : personne n'est servi le premier.
    const L = [], file = (c, n, t) => { const e = t.r * 2.25 + 0.12, l = Math.max(1, Math.min(Math.floor(15 / e), Math.ceil(Math.sqrt(n * 2.2)))); for (let i = 0; i < n; i++) { const r = Math.floor(i / l), k = i % l, q = Math.min(l, n - r * l); L.push([c, (c ? 1 : -1) * (5.2 + r * e + R.entre(-0.06, 0.06)), (k - (q - 1) / 2) * e + R.entre(-0.06, 0.06), i / n + R() * 0.001]); } }; file(0, na, T[a]); file(1, nb, T[b]); L.sort((p, q) => p[3] - q[3]);
    L.forEach(([c, x, z], i) => { const t = M.types[c]; M.x[i] = x; M.z[i] = z; M.camp[i] = c; M.ty[i] = c; M.pv[i] = t.pv; M.cap[i] = c ? -Math.PI / 2 : Math.PI / 2; M.cd[i] = R() * t.c; M.vif[i] = 0; M.elan[i] = t.charge || t.glisse || t.saut ? R.entre(0.2, 1.4) : 0; });
    return M;
  }
  function frappe(M, i, d, c, kx, kz) { const t = M.types[M.camp[i]]; M.dg[i] += 0.78 * Math.max(d * 0.45, d - (t.armure || 0)); const q = c / t.m; M.ax[i] += kx * q; M.az[i] += kz * q; if (q > 3) M.choc[i] = Math.max(M.choc[i], q); }
  function zone(M, x, z, r, d, c, camp, sauf = -1) { let n = 0; for (let j = 0; j < M.N; j++) { if (M.mort[j] || M.camp[j] === camp || j === sauf) continue; const dx = M.x[j] - x, dz = M.z[j] - z, q = Math.hypot(dx, dz), e = r + M.types[M.camp[j]].r; if (q < e) { const f = 1 - q / e * 0.5; frappe(M, j, d * f, c * f, dx / (q || 1), dz / (q || 1)); n++; } } return n; }
  function pas(M, dt) {
    M.t += dt; const { N, x, z, y, vx, vz, vy, pv, cd, ko, gel, vif, elan, ax, az, dg, cap, coup, camp, mort, cible } = M, tour = Math.round(M.t / dt), rage = M.t > 16 ? 1 + (M.t - 16) * 0.12 : 1;
    for (let i = 0; i < N; i++) {
      if (mort[i]) continue; const c = camp[i], t = M.types[c]; let j = cible[i];
      if (j < 0 || mort[j] || (tour + i) % 10 === 0) { let m = 1e9; j = -1; for (let q = 0; q < N; q++) if (camp[q] !== c && !mort[q]) { const dx = x[q] - x[i], dz = z[q] - z[i], d = dx * dx + dz * dz; if (d < m) { m = d; j = q; } } cible[i] = j; }
      if (coup[i] > 0) coup[i] -= dt; if (gel[i] > 0) gel[i] -= dt; if (vif[i] > 0) vif[i] -= dt; cd[i] -= dt * (vif[i] > 0 ? 1.5 : 1); if (ko[i] > 0) { ko[i] -= dt; continue; } if (j < 0 || y[i] > 0.05) continue;
      const u = M.types[camp[j]], dx = x[j] - x[i], dz = z[j] - z[i], d = Math.hypot(dx, dz) || 0.01, ecart = d - t.r - u.r, nx = dx / d, nz = dz / d; let v = t.v * (gel[i] > 0 ? 0.45 : 1) * (vif[i] > 0 ? 1.5 : 1); cap[i] += A.angle(Math.atan2(nx, nz) - cap[i]) * Math.min(1, dt * 9);
      if (elan[i] > 0) elan[i] -= dt;
      // Attaques d'élan : glissade, bond, charge.
      if (elan[i] <= 0 && (t.glisse || t.saut || t.charge) && ecart > 0.8 && ecart < (t.charge ? 9 : 4.5)) { const e = t.charge || t.glisse || t.saut; vx[i] = nx * e; vz[i] = nz * e; if (t.saut) vy[i] = 4.2; ko[i] = t.charge ? 0.75 : 0.45; elan[i] = t.charge ? 3.2 : 2.6; coup[i] = ko[i]; M.evts.push(['elan', i]); continue; }
      if (t.tir) { if (ecart < t.tir) { v = 0; if (cd[i] <= 0) { cd[i] = t.c; coup[i] = 0.3; M.tirs.push({ x: x[i] + nx * t.r, z: z[i] + nz * t.r, vx: nx * t.vt, vz: nz * t.vt, c, t: 0, D: d / t.vt, j, zone: t.zone || 0 }); } } }
      else if (ecart < t.p) { v = 0; if (cd[i] <= 0) { cd[i] = t.c; coup[i] = 0.3; if (t.zone) { const n = zone(M, x[i] + nx * (t.r + 0.4), z[i] + nz * (t.r + 0.4), t.zone, t.d * rage, t.k, c); if (n && t.pv > 200) M.evts.push(['lourd', x[j], z[j]]); } else frappe(M, j, t.d * rage, t.k, nx, nz); M.evts.push(['coup', i, j]); } }
      const f = Math.min(1, dt * 7); vx[i] += (nx * v - vx[i]) * f; vz[i] += (nz * v - vz[i]) * f;
    }
    // Corps à corps : on se pousse, chacun selon sa masse. Un élan blesse ce qu'il traverse.
    for (let i = 0; i < N; i++) { if (mort[i] || y[i] > 0.9) continue; const a = M.types[camp[i]]; for (let j = i + 1; j < N; j++) { if (mort[j] || y[j] > 0.9) continue; const b = M.types[camp[j]], R = a.r + b.r, dx = x[j] - x[i]; if (dx > R || dx < -R) continue; const dz = z[j] - z[i]; if (dz > R || dz < -R) continue; const d2 = dx * dx + dz * dz; if (d2 >= R * R) continue; const d = Math.sqrt(d2) || 0.01, nx = dx / d, nz = dz / d, e = (R - d) * 0.5, s = a.m + b.m; x[i] -= nx * e * b.m / s * 2; z[i] -= nz * e * b.m / s * 2; x[j] += nx * e * a.m / s * 2; z[j] += nz * e * a.m / s * 2;
      if (camp[i] !== camp[j]) for (const [p, q, tp, sx, sz] of [[i, j, a, nx, nz], [j, i, b, -nx, -nz]]) if (coup[p] > 0 && ko[p] > 0 && (tp.charge || tp.glisse || tp.saut) && Math.hypot(vx[p], vz[p]) > 3) { frappe(M, q, tp.d * (tp.charge ? 0.55 : 0.5), tp.charge ? 9 : tp.k, sx, sz); if (!tp.charge) { coup[p] = 0; ko[p] = 0.12; } } } }
    // Projectiles.
    for (let k = M.tirs.length - 1; k >= 0; k--) { const s = M.tirs[k], t = M.types[s.c]; s.t += dt; s.x += s.vx * dt; s.z += s.vz * dt; let fini = s.t >= s.D; if (!fini && !s.zone) for (let j = 0; j < N; j++) if (!mort[j] && camp[j] !== s.c && Math.abs(x[j] - s.x) < 0.5 && Math.hypot(x[j] - s.x, z[j] - s.z) < M.types[camp[j]].r + 0.12) { frappe(M, j, t.d * rage, t.k, s.vx / t.vt, s.vz / t.vt); if (t.froid) gel[j] = t.froid + 0.6; M.evts.push(['touche', s.x, s.z, s.c]); fini = 2; break; } if (fini) { if (s.zone) { zone(M, s.x, s.z, s.zone, t.d * rage, t.k, s.c); M.evts.push(['feu', s.x, s.z]); } else if (fini === true) M.evts.push(['touche', s.x, s.z, s.c]); M.tirs.splice(k, 1); } }
    for (let i = 0; i < N; i++) {
      if (mort[i]) continue; vx[i] += ax[i]; vz[i] += az[i]; ax[i] = az[i] = 0; if (dg[i] > 0) { pv[i] -= dg[i]; dg[i] = 0; } if (M.choc[i] > 0) { vy[i] = Math.max(vy[i], Math.min(5, M.choc[i] * 0.5)); ko[i] = Math.max(ko[i], 0.35); M.choc[i] = 0; } // tous les coups du pas comptent en même temps
      const v = Math.hypot(vx[i], vz[i]), lim = 13; if (v > lim) { vx[i] *= lim / v; vz[i] *= lim / v; } x[i] += vx[i] * dt; z[i] += vz[i] * dt; if (ko[i] > 0 && y[i] <= 0) { const q = Math.exp(-(M.types[camp[i]].charge && coup[i] > 0 ? 0.3 : 2.2) * dt); vx[i] *= q; vz[i] *= q; } if (y[i] > 0 || vy[i] > 0) { vy[i] -= 14 * dt; y[i] += vy[i] * dt; if (y[i] <= 0) { y[i] = 0; vy[i] = 0; } }
      const r = Math.hypot(x[i], z[i]); if (r > RAY) { if (ko[i] > 0 || v > M.types[camp[i]].v * 1.25) { if (r > RAY + 0.5) { mort[i] = 2; } } else { x[i] *= RAY / r; z[i] *= RAY / r; } }
      if (pv[i] <= 0 && !mort[i]) mort[i] = 1; if (mort[i]) { M.n[camp[i]]--; M.evts.push(['mort', i, mort[i]]); }
    }
    if (M.fini < 0) { const [p, q] = M.n; if (!p || !q) M.fini = p ? 0 : q ? 1 : M.R() < 0.5 ? 0 : 1; else if (M.t > DUREE) { const s = [0, 0]; for (let i = 0; i < N; i++) if (!mort[i]) s[camp[i]] += pv[i] / (M.types[camp[i]].pv * M.n0[camp[i]]); M.fini = s[0] === s[1] ? (M.R() < 0.5 ? 0 : 1) : s[0] > s[1] ? 0 : 1; M.temps = true; } }
  }
  const reste = (M, c) => { let s = 0; for (let i = 0; i < M.N; i++) if (!M.mort[i] && M.camp[i] === c) s += Math.max(0, M.pv[i]); return s / (M.types[c].pv * M.n0[c]); };
  // Effectif de B qui équilibre na soldats A.
  function egal(a, na, b) { const k = PAIRS[a + '-' + b], q = PAIRS[b + '-' + a]; if (k) return na * T[b].n / k; if (q) return na * q / T[a].n; return T[b].n * na / T[a].n; }

  // ---------- La saison : une suite de combats, quelques erreurs permises ----------
  function cree(r, graine, seul) {
    const R = A.hasard(graine * 71 + 3), total = [5, 8, 12][r.duels], s = { r, graine, R, t: 0, total, no: 0, juste: 0, vies: r.ecart === 2 ? 2 : 3, vies0: r.ecart === 2 ? 2 : 3, serie: 0, record: 0, score: 0, surprises: 0, phase: 'annonce', attente: 0.15, choix1: -1, M: null, evts: [], fin: null, auto: !!seul, objet: null, lache: null, vus: [], bilan: [] };
    const prepare = () => {
      s.no++; const L = TROUPES[r.troupe]; let a, b, g = 0; do { a = R.dans(L); b = R.dans(L); } while ((a === b || s.vus.includes(a + b) || s.vus.includes(b + a)) && g++ < 40); s.vus.push(a + b); if (s.vus.length > 8) s.vus.shift();
      // Écart à l'équilibre : grand au début, plus serré ensuite.
      const av = (s.no - 1) / Math.max(1, total - 1), [e0, e1] = [[0.8, 0.45], [0.55, 0.28], [0.34, 0.14]][r.ecart], ecart = (e0 + (e1 - e0) * av) * R.entre(0.8, 1.2), sens = R() < 0.5 ? 1 : -1; let na = Math.max(1, Math.round(T[a].n * R.entre(0.6, 1.15))); if (a === 'trex') na = 1 + Math.floor(R() * 2.4); let nb = egal(a, na, b) * (sens > 0 ? 1 + ecart : 1 / (1 + ecart)); const q = Math.min(1, 130 / Math.max(na, nb)); if (q < 1) { na = Math.max(1, Math.round(na * q)); nb = egal(a, na, b) * (sens > 0 ? 1 + ecart : 1 / (1 + ecart)); } nb = borne(Math.round(nb), 1, 130);
      if (s.no === 1 && r.troupe === 0) { a = 'poule'; b = 'trex'; na = Math.round(R.entre(72, 126)); nb = 1; s.vus = [a + b]; } // la question qui a donné envie de jouer ouvre la première saison
      s.duel = { a, b, na, nb }; s.gm = Math.floor(R() * 1e9); s.M = melee(A.hasard(s.gm), a, na, b, nb);
      // Le public juge au poids et au nombre : il se trompe souvent.
      const poids = (t, n) => n * Math.pow(T[t].pv * T[t].d, 0.42), pa = poids(a, na), pb = poids(b, nb); s.public = Math.round(borne(100 * Math.pow(pa, 1.5) / (Math.pow(pa, 1.5) + Math.pow(pb, 1.5)) + R.entre(-7, 7), 6, 94));
      s.objet = R.dans(OIDS); s.lache = null; s.choix1 = -1; s.phase = 'devine'; s.temps = 0; s.verite = null; s.evts.push(['duel', s.no]);
    };
    // Vérité du combat, sans objet : sert au pilote automatique et au texte de fin.
    s.sait = () => { if (s.verite == null) { const d = s.duel, m = melee(A.hasard(s.gm), d.a, d.na, d.b, d.nb); while (m.fini < 0) { pas(m, 1 / 60); m.evts.length = 0; } s.verite = m.fini; } return s.verite; };
    s.lacher = (x, z) => {
      const M = s.M, c = s.choix1, o = OBJETS[s.objet]; if (s.lache || s.phase !== 'combat') return; const q = Math.hypot(x, z); if (q > RAY) { x *= RAY / q; z *= RAY / q; } s.lache = { x, z, t: 0, k: s.objet, fait: false }; s.evts.push(['lache', x, z, s.objet, o.r]);
    };
    const effet = (L) => { const M = s.M, c = s.choix1, r0 = OBJETS[L.k].r; L.fait = true; let n = 0; for (let i = 0; i < M.N; i++) { if (M.mort[i]) continue; const dx = M.x[i] - L.x, dz = M.z[i] - L.z, d = Math.hypot(dx, dz) || 0.01, t = M.types[M.camp[i]]; if (d > r0 + t.r) continue; const nous = M.camp[i] === c; if (L.k === 'enclume') { frappe(M, i, 190, 5 * Math.sqrt(t.m), dx / d, dz / d); n++; } else if (L.k === 'banane') { if (!nous) { M.ko[i] = Math.max(M.ko[i], 2.6); M.vy[i] = 2.6; M.dg[i] += t.pv * 0.12; n++; } } else if (L.k === 'gateau') { if (nous) { M.pv[i] = Math.min(t.pv * 1.3, M.pv[i] + t.pv * 0.45); M.vif[i] = 4.5; n++; } } else if (!nous) { const w = Math.hypot(M.x[i], M.z[i]) || 1, f = 13.5 * (1 - d / (r0 + t.r) * 0.3) / Math.pow(t.m, 0.22); M.vx[i] += (dx / d * 0.4 + M.x[i] / w * 0.8) * f; M.vz[i] += (dz / d * 0.4 + M.z[i] / w * 0.8) * f; M.ko[i] = Math.max(M.ko[i], 1.3); M.vy[i] = 5.2; n++; } } s.evts.push(['effet', L.x, L.z, L.k, n]); };
    // Endroit conseillé pour l'objet : là où il touche le plus d'adversaires et le moins des nôtres.
    s.conseille = () => { const M = s.M, c = s.choix1, o = s.objet, r0 = OBJETS[o].r; let m = -1e9, q = [0, 0]; for (let i = 0; i < M.N; i += 1 + (M.N >> 5)) { if (M.mort[i]) continue; const X = M.x[i], Z = M.z[i]; let v = 0; for (let j = 0; j < M.N; j++) { if (M.mort[j]) continue; const d = Math.hypot(M.x[j] - X, M.z[j] - Z), t = M.types[M.camp[j]]; if (d > r0 + t.r) continue; const nous = M.camp[j] === c, p = o === 'enclume' ? Math.min(M.pv[j], 190) / (t.pv * M.n0[M.camp[j]]) : 1 / M.n0[M.camp[j]]; v += o === 'gateau' ? (nous ? p : 0) : nous ? (o === 'enclume' ? -p : 0) : p; if (o === 'vent' && !nous) v += p * 0.6 * Math.hypot(M.x[j], M.z[j]) / RAY; } if (v > m) { m = v; q = [X, Z]; } } return [...q, m]; };
    s.pas = (dt, e) => {
      s.t += dt; const g = e.g;
      if (s.phase === 'annonce') { if ((s.attente -= dt) <= 0) prepare(); return; }
      if (s.phase === 'devine') { s.temps += dt; if (s.temps < 0.35) { s.appui = true; return; } const u = g && g.k === 'pose' ? (g.x < -1.5 ? 0 : g.x > 1.5 ? 1 : -1) : e.b.rouge || e.x < -0.5 ? 0 : e.b.bleu || e.x > 0.5 ? 1 : -1; if (g && u >= 0) s.appui = false; if (u >= 0 && !s.appui) { s.choix1 = u; s.phase = 'depart'; s.attente = 0.9; s.evts.push(['choisi', u]); } s.appui = u >= 0; return; }
      if (s.phase === 'depart') { if ((s.attente -= dt) <= 0) { s.phase = 'combat'; s.evts.push(['go']); s.appui = true; } return; }
      if (s.phase === 'combat') {
        const M = s.M; if (g && g.k === 'pose') s.lacher(g.x, g.z); else if (e.b.lache && !s.appui && !s.lache) { const [x, z] = s.conseille(); s.lacher(x, z); } s.appui = !!e.b.lache;
        if (s.lache && !s.lache.fait && (s.lache.t += dt) > 0.55) effet(s.lache);
        const n = M.evts.length; pas(M, dt); if (M.evts.length > n + 400) M.evts.length = n + 400; if (M.fini < 0) return;
        const c = M.fini, bon = c === s.choix1, cote = s.choix1 ? 100 - s.public : s.public, re = reste(M, c); s.phase = 'bilan'; s.attente = 2.6; let gain = 0, mots = [];
        if (bon) { s.juste++; s.serie++; s.record = Math.max(s.record, s.serie); gain = 100 * Math.min(5, s.serie); if (cote < 42) { gain += 150; s.surprises++; mots.push('Upset! +150'); } if (re < 0.12) { gain += 100; mots.push('Photo finish! +100'); } else if (re > 0.75) { gain += 50; mots.push('Crushing! +50'); } s.score += gain; } else { s.vies--; s.serie = 0; if (re < 0.12) mots.push('So close!'); }
        s.bilan.push(bon ? 1 : 0); s.dernier = { bon, c, gain, mots, reste: re }; s.evts.push(['bilan', bon, c, gain, mots]); return;
      }
      if (s.phase === 'bilan') { if (s.M.t < 60) { const M = s.M; pas(M, dt); } if ((s.attente -= dt) > 0) return; if (s.vies <= 0) return finit(false); if (s.no >= total) return finit(true); prepare(); }
    };
    function finit(g) { const m = total * 100 * 2.2, q = s.score / s.total; s.phase = 'fin'; s.fin = { gagne: g, score: s.score, texte: s.score + ' points', etoiles: !g ? 0 : s.juste === total ? 3 : s.juste >= total - 1 ? 2 : 1, titre: !g ? 'Out of hearts' : s.juste === total ? 'Perfect season!' : 'Season complete!', lignes: [['Right calls', s.juste + ' of ' + (g ? total : s.no)], ['Best streak', s.record], ['Upsets called', s.surprises], ['3 stars', 'no wrong call']] }; }
    s.ranime = () => { s.fin = null; s.vies = Math.max(1, s.vies); if (s.phase === 'fin') { s.phase = 'annonce'; s.attente = 0.4; if (s.no >= total) s.no = total - 1; } };
    s.hud = () => [['Fight', Math.max(1, s.no) + '/' + total], ['Score', s.score], ['Streak', s.serie]];
    const libre = () => s.phase === 'combat' && !s.lache; s.actif = () => s.phase === 'devine' || libre();
    s.libelles = () => { const d = s.duel, nom = (t, n) => n + ' ' + (n > 1 ? T[t].noms : T[t].nom); return s.phase === 'devine' && d ? { rouge: nom(d.a, d.na), bleu: nom(d.b, d.nb), lache: null } : libre() ? { rouge: null, bleu: null, lache: 'Drop: ' + OBJETS[s.objet].nom } : { rouge: null, bleu: null, lache: null }; };
    return s;
  }

  // Pilote automatique : il sait, mais il se trompe parfois ; il lâche l'objet au milieu de la mêlée.
  function ia(s) {
    const b = {}; if (s.phase === 'devine' && s.temps > 1) { const h = A.hasard(s.graine * 13 + s.no * 977)(), v = h < [0.95, 0.88, 0.8][s.r.ecart] ? s.sait() : 1 - s.sait(); b[v ? 'bleu' : 'rouge'] = true; }
    if (s.phase === 'combat' && !s.lache && s.M.t > 1.8 && !s.appui && Math.round(s.M.t * 90) % 12 === 0) { const [, , v] = s.conseille(); if (v > 0.12 || s.M.t > 5) b.lache = true; }
    return { x: 0, y: 0, b };
  }
  A.armees = { T, IDS, OBJETS, RAY, melee, pas, egal, reste };
  A.jeu({ id: 'armees', nom: 'Odd Armies', phrase: '80 chickens or one T-Rex? Call it.', pas: 1 / 60, manette: null,
    reglages: [{ id: 'arene', nom: 'Island', choix: ['Meadow', 'Beach', 'Snow'] }, { id: 'heure', nom: 'Time', choix: ['Day', 'Sunset', 'Night'] }, { id: 'duels', nom: 'Season', choix: ['5 fights', '8 fights', '12 fights'] }, { id: 'ecart', nom: 'Calls', choix: ['Easy', 'Tricky', 'Coin flip'] }, { id: 'troupe', nom: 'Armies', choix: ['Barnyard', 'Fantasy', 'Everyone'] }],
    geste: (s, k, dx, dy, W, H, sol) => k === 'lache' && sol && Math.hypot(dx, dy) < 24 ? { k: 'pose', x: sol[0], z: sol[1] } : null,
    boutons: () => [{ id: 'rouge', nom: 'Red', classe: 'rouge', cle: 'A', touche: ['a', 'ArrowLeft', '1'] }, { id: 'bleu', nom: 'Blue', classe: 'bleu', cle: 'D', touche: ['d', 'ArrowRight', '2'] }, { id: 'lache', nom: 'Drop', cle: 'Space', gros: true, touche: [' ', 'Enter'] }],
    aide: 'Pick the army that will win: tap it, or press A for red and D for blue. During the fight you get one drop: tap the spot, or press Space. Lose all your hearts and the season ends. P pauses.',
    cree, ia, vue: (s, c) => A.vueArmees(s, c) });
})(typeof window !== 'undefined' ? window.Atelier : globalThis.Atelier);
