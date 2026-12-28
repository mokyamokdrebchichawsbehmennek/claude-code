// Combat aérien : trois époques, des vagues d'ennemis, des ailiers. Même pilote automatique pour tous les avions.
(function (A) {
  'use strict';
  const { borne, mix } = A, RAYON = 2600;
  const EPOQUES = [
    { nom: '1917', v: 46, vire: 1.15, tangue: 0.95, pv: 60, portee: 330, cad: 0.1, deg: 7, obus: 230, missiles: 0, camp: ['#c8a25a', '#c22f22'], taille: 1 },
    { nom: '1944', v: 82, vire: 0.98, tangue: 0.85, pv: 85, portee: 480, cad: 0.075, deg: 8, obus: 380, missiles: 0, camp: ['#5d7a52', '#7d8894'], taille: 1.15 },
    { nom: 'Jets', v: 128, vire: 0.86, tangue: 0.78, pv: 100, portee: 620, cad: 0.055, deg: 7, obus: 560, missiles: 6, camp: ['#8fa3b3', '#8a7a5e'], taille: 1.5 },
  ];
  const LIEUX = ['Archipel', 'Fjords', 'Canyon'];
  const NIVEAUX = [{ nom: 'Facile', vire: 0.72, tir: 0.055, degats: 0.45, visee: 0.75 }, { nom: 'Normal', vire: 0.86, tir: 0.045, degats: 0.7, visee: 0.88 }, { nom: 'As', vire: 1, tir: 0.036, degats: 1, visee: 1 }];
  const ENN = [4, 8, 14], AIL = [0, 2, 4];
  // Relief à bruit d'érosion : les octaves fines s'effacent sur les pentes, les crêtes restent vives et les vallées lisses.
  const COTE = 193, MONDE = RAYON * 2.5;
  function relief(B, lieu) {
    const G = new Float32Array(COTE * COTE), e = 0.02;
    for (let j = 0; j < COTE; j++) for (let i = 0; i < COTE; i++) {
      const X = (i / (COTE - 1) - 0.5) * MONDE, Z = (j / (COTE - 1) - 0.5) * MONDE; let x = X / 900, z = Z / 900, a = 1, h = 0, dx = 0, dz = 0;
      for (let o = 0; o < 6; o++) { const n = B(x, z), gx = (B(x + e, z) - n) / e, gz = (B(x, z + e) - n) / e; dx += gx * a; dz += gz * a; h += a * (o ? (0.62 - Math.abs(n)) : n * 1.35 + 0.1) / (1 + 0.42 * (dx * dx + dz * dz)); a *= 0.5; const q = x * 1.6 - z * 1.2; z = x * 1.2 + z * 1.6 + 7.3; x = q + 3.1; }
      const ile = B(X / 1500 + 9, Z / 1500 + 4) * 0.55, bord = Math.max(0, Math.hypot(X, Z) / RAYON - 0.75) * 1.3; if (lieu === 2) { const q = Math.max(0, h * 0.8 + 0.12), m = q * 4.2, f = m - Math.floor(m), t = f * f * f * f; G[j * COTE + i] = 6 + Math.min(300, (Math.floor(m) + t) * 58); continue; } h = h + ile * (lieu ? 0.5 : 1) - (lieu ? 0.12 : 0.42) - bord * (lieu ? 0.7 : 1); G[j * COTE + i] = h > 0 ? 360 * Math.tanh(Math.pow(h, 1.25) * (lieu ? 270 : 230) / 360) : Math.max(-60, h * 110);
    }
    return G;
  }
  const NOIRE = { couleur: '#2b2826', de: 3, a: 15, vie: 1.3, force: 0.75 }, GRISE = { couleur: '#6d6a68', de: 1.2, a: 8, vie: 1.1, force: 0.5 }, VAPEUR = { couleur: '#ffffff', de: 0.2, a: 0.42, vie: 0.6, force: 0.42, pas: 0.03 }, MISSILE = { couleur: '#f4f2ee', de: 0.9, a: 6, vie: 1.25, force: 0.75 }, AILE = [[4.2, 1], [5, 0.3], [5, -2.8]];
  const dirDe = (p, o) => { const c = Math.cos(p.p); o.x = Math.sin(p.a) * c; o.y = Math.sin(p.p); o.z = Math.cos(p.a) * c; return o; };

  function cree(r, graine) {
    const E = EPOQUES[r.epoque], N = NIVEAUX[r.niveau], R = A.hasard(graine * 17 + 3), B = A.bruit(graine + 40);
    const s = { r, E, N, R, avions: [], balles: [], missiles: [], evts: [], t: 0, reste: ENN[r.ennemis], total: ENN[r.ennemis], abattus: 0, tires: 0, touches: 0, fin: null, vague: 1, verrou: 0, verrouSur: null };
    s.grille = relief(B, r.lieu || 0); s.sol = (x, z) => { const u = borne((x / MONDE + 0.5) * (COTE - 1), 0, COTE - 1.001), v = borne((z / MONDE + 0.5) * (COTE - 1), 0, COTE - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, G = s.grille, q = j * COTE + i, h = (G[q] * (1 - a) + G[q + 1] * a) * (1 - b) + (G[q + COTE] * (1 - a) + G[q + COTE + 1] * a) * b; return h > 0 ? h : 0; };
    const ajoute = (camp, x, y, z, a, joueur) => { const p = { id: s.avions.length, camp, x, y, z, a, p: 0, b: 0, v: E.v, pv: joueur ? 100 : E.pv * (camp ? 1 : 1.1), max: joueur ? 100 : E.pv, joueur, recharge: R() * 0.5, mort: 0, vrille: 0, vrilleRepos: 0, turbo: 1, humeur: 0, jx: 0, jy: 0, cible: null, miss: joueur ? E.missiles : 0, mrep: 6 + R() * 8, dx: 0, dy: 0 }; s.avions.push(p); return p; };
    const J = s.joueur = ajoute(0, 0, 330, -700, 0, true);
    for (let i = 0; i < AIL[r.ailiers]; i++) ajoute(0, (i % 2 ? -1 : 1) * (38 + 26 * (i >> 1)), 325, -740 - 24 * (i >> 1), 0);
    s.lache = () => { const n = Math.min(s.reste, Math.min(4, 2 + s.vague)), ca = J.a + R.entre(-0.7, 0.7); s.reste -= n; for (let i = 0; i < n; i++) { const x = borne(J.x + Math.sin(ca) * 1150 + (i - n / 2) * 60, -RAYON, RAYON), z = borne(J.z + Math.cos(ca) * 1150, -RAYON, RAYON); ajoute(1, x, Math.max(260, s.sol(x, z) + 160) + R() * 120, z, ca + Math.PI); } s.evts.push(['vague', s.vague++, n]); };
    s.lache();
    const vivants = (c) => s.avions.filter((p) => !p.mort && p.camp === c), u = { x: 0, y: 0, z: 0 }, w = { x: 0, y: 0, z: 0 };
    s.vivants = vivants;
    const avance = (p, q) => { const d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), t = d / E.obus; dirDe(q, w); return { x: q.x + w.x * q.v * t, y: q.y + w.y * q.v * t, z: q.z + w.z * q.v * t, d }; };
    s.avance = avance;
    const ecart = (p, c) => { const dx = c.x - p.x, dy = c.y - p.y, dz = c.z - p.z, d = Math.hypot(dx, dz); return { ya: A.angle(Math.atan2(dx, dz) - p.a), pi: Math.atan2(dy, d) - p.p }; };
    s.ecart = ecart;

    // Décision d'un pilote : poursuivre, dégager, éviter le sol.
    s.pilote = (p, dt) => {
      const e = { x: 0, y: 0, feu: false, vrille: false, missile: false, turbo: false };
      if (!p.cible || p.cible.mort || (p.humeur -= dt) < -4) { let m = null, md = 1e9; for (const q of s.avions) if (!q.mort && q.camp !== p.camp) { let d = Math.hypot(q.x - p.x, q.z - p.z); if (q.joueur && s.avions.filter((o) => !o.mort && o.camp === 1 && o.cible === q && o !== p).length >= 2) d += 900; if (d < md) { md = d; m = q; } } p.cible = m; p.humeur = 0; }
      const q = p.cible, bas = p.y - s.sol(p.x + Math.sin(p.a) * p.v * 1.4, p.z + Math.cos(p.a) * p.v * 1.4);
      // Quelqu'un dans la queue ? On casse la trajectoire.
      let suivi = null; for (const o of s.avions) if (!o.mort && o.camp !== p.camp) { const d = Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z); if (d < 230) { const k = ecart(o, p); if (Math.abs(k.ya) < 0.22 && Math.abs(k.pi) < 0.22) suivi = o; } }
      if (q) {
        const c = avance(p, q), k = ecart(p, c);
        if (c.d < 55) { e.x = k.ya > 0 ? 1 : -1; e.y = 0.7; }
        else { e.x = borne(-k.ya * 2.6, -1, 1); e.y = borne(k.pi * 3.2, -1, 1); }
        e.feu = c.d < E.portee * 0.8 && Math.abs(k.ya) < 0.05 + 6 / c.d && Math.abs(k.pi) < 0.05 + 6 / c.d; e.turbo = c.d > 700;
        if (p.miss > 0 && s.verrou >= 1 && p.joueur) e.missile = true;
      }
      if (suivi && !e.feu) { p.jx -= dt; if (p.jx <= 0) { p.jx = 0.7 + R() * 0.9; p.jy = R() < 0.5 ? -1 : 1; } e.x = p.jy; e.y = borne(e.y + (p.jy > 0 ? 0.6 : -0.3), -1, 1); if (R() < dt * 0.35) e.vrille = true; }
      const loin = Math.hypot(p.x, p.z); if (loin > RAYON * 0.95) { const k = ecart(p, { x: 0, y: 380, z: 0 }); if (Math.abs(k.ya) > 0.5) { e.x = borne(-k.ya * 2, -1, 1); e.y = 0.1; } }
      if (bas < 75) e.y = 1; else if (p.y > 900) e.y = Math.min(e.y, -0.4);
      return e;
    };
    const touche = (p, deg, par) => {
      if (p.mort || p === J && s.t < (s.abri || 0)) return; p.pv -= deg; s.evts.push(['touche', p]);
      if (p.pv <= 0) { p.mort = 0.001; s.evts.push(['abattu', p]); if (p.camp === 1) { if (par === J) { s.abattus++; J.pv = Math.min(100, J.pv + 12); } s.evts.push(['score', par === J]); } }
    };
    const bouge = (p, e, dt) => {
      if (p.mort) { p.mort += dt; p.p = Math.max(-1.2, p.p - dt * 0.7); p.b += dt * 3.2; dirDe(p, u); p.x += u.x * p.v * dt; p.y += u.y * p.v * dt; p.z += u.z * p.v * dt; if (p.mort < 90 && p.y <= s.sol(p.x, p.z)) { p.mort = 99; s.evts.push(['crash', p]); } return; }
      const k = p.joueur ? 1.12 : p.camp ? N.vire : 0.92;
      p.dx += (borne(e.x, -1, 1) - p.dx) * Math.min(1, dt * 7); p.dy += (borne(e.y, -1, 1) - p.dy) * Math.min(1, dt * 7);
      p.b += (p.dx * 1.2 - p.b) * Math.min(1, dt * 4.5); p.a -= Math.sin(p.b) / 0.932 * E.vire * k * dt; p.a = A.angle(p.a);
      p.p = borne(p.p + p.dy * E.tangue * k * dt, -1.1, 1.1); if (Math.abs(e.y) < 0.08) p.p *= Math.exp(-0.55 * dt);
      const tb = e.turbo && p.turbo > 0.02; p.turbo = borne(p.turbo + (tb ? -0.3 : 0.12) * dt, 0, 1); p.boost = tb;
      p.v += (E.v * (tb ? 1.42 : 1) * (1 - Math.sin(p.p) * 0.28) * (p.joueur ? 1.04 : p.camp ? 0.95 : 1) - p.v) * Math.min(1, dt * 1.3);
      p.vrilleRepos -= dt; if (e.vrille && p.vrilleRepos <= 0) { p.vrille = 0.75; p.vrilleRepos = 3.5; p.vs = p.dx >= 0 ? 1 : -1; if (p.joueur) s.evts.push(['vrille']); }
      if (p.vrille > 0) { p.vrille -= dt; const cx = -Math.cos(p.a) * p.vs, cz = Math.sin(p.a) * p.vs; p.x += cx * 42 * dt; p.z += cz * 42 * dt; }
      dirDe(p, u); p.x += u.x * p.v * dt; p.y += u.y * p.v * dt; p.z += u.z * p.v * dt;
      if (p.y > 1000) { p.y = 1000; p.p = Math.min(p.p, 0); } const h = s.sol(p.x, p.z);
      // Aide au relief : on redresse avant de toucher ; seul un piqué franc s'écrase.
      if (p.y < h + 26 && p.p < 0.25) p.p += (p.joueur ? 1.5 : 2.6) * dt; if (p.y < h + 2) { if (p.joueur) { p.pv = 0; touche(p, 1, null); } else p.y = h + 2; }
      p.recharge -= dt;
      if (e.feu && p.recharge <= 0) {
        p.recharge = E.cad * (p.joueur ? 1 : 1.7); if (p.joueur) s.tires++; dirDe(p, u); let bx = u.x, by = u.y, bz = u.z;
        // Aide à la visée : si le nez est presque sur l'avance, les balles y vont.
        for (const q of s.avions) if (!q.mort && q.camp !== p.camp) { const c = avance(p, q); if (c.d > E.portee * 1.15) continue; const kk = ecart(p, c); if (Math.hypot(kk.ya * Math.cos(p.p), kk.pi) < (p.joueur ? 0.075 : N.tir)) { bx = (c.x - p.x) / Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z); by = (c.y - p.y) / c.d; bz = (c.z - p.z) / c.d; const n = Math.hypot(bx, by, bz); bx /= n; by /= n; bz /= n; break; } }
        const di = p.joueur ? 0.006 : 0.016 + (1 - N.visee) * 0.05, c = (p.cote = -(p.cote || 1)) * 1.6; bx += (R() - 0.5) * di; by += (R() - 0.5) * di; bz += (R() - 0.5) * di;
        s.balles.push({ x: p.x - Math.cos(p.a) * c, y: p.y, z: p.z + Math.sin(p.a) * c, vx: bx * E.obus, vy: by * E.obus, vz: bz * E.obus, t: E.portee * 1.15 / E.obus, par: p }); s.evts.push(['tir', p]);
      }
      if (E.missiles) {
        p.mrep -= dt; const tire = p.joueur ? e.missile && p.miss > 0 && s.verrou >= 1 && p.mrep <= 0 : p.camp === 1 && s.r.niveau > 0 && p.mrep <= 0 && p.cible && !p.cible.mort && Math.abs(ecart(p, p.cible).ya) < 0.25 && s.missiles.filter((m) => m.cible === p.cible).length < 1;
        if (tire) { const q = p.joueur ? s.verrouSur : p.cible; dirDe(p, u); s.missiles.push({ n: s.nm = (s.nm || 0) + 1, x: p.x, y: p.y - 2, z: p.z, dx: u.x, dy: u.y, dz: u.z, v: p.v + 40, t: 6, cible: q, par: p }); if (p.joueur) { p.miss--; p.mrep = 0.8; } else p.mrep = 11 + R() * 9; s.evts.push(['missile', p, q]); }
      }
    };
    s.pas = (dt, e) => {
      s.t += dt; for (const p of s.avions) bouge(p, p.mort ? null : p.joueur ? { x: e.x || 0, y: e.y || 0, feu: !!e.b.feu, vrille: !!e.b.vrille, missile: !!e.b.missile, turbo: !!e.b.turbo } : s.pilote(p, dt), dt);
      if (E.missiles && !J.mort) { let m = null, md = 1e9; for (const q of vivants(1)) { const c = Math.hypot(q.x - J.x, q.y - J.y, q.z - J.z), k = ecart(J, q), an = Math.hypot(k.ya, k.pi); if (c < 1000 && an < 0.32 && an * c < md) { md = an * c; m = q; } } if (m && m === s.verrouSur) { const v = s.verrou; s.verrou = Math.min(1, s.verrou + dt / 0.9); if (v < 1 && s.verrou >= 1) s.evts.push(['verrou']); } else { s.verrou = 0; s.verrouSur = m; } }
      for (const b of s.balles) {
        b.t -= dt; const ax = b.x, ay = b.y, az = b.z; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < s.sol(b.x, b.z)) { b.t = 0; continue; }
        const L = E.obus * E.obus * dt * dt;
        for (const q of s.avions) { if (q.mort || q.camp === b.par.camp || q.vrille > 0.1) continue; const f = borne(((q.x - ax) * (b.x - ax) + (q.y - ay) * (b.y - ay) + (q.z - az) * (b.z - az)) / L, 0, 1), d = Math.hypot(ax + (b.x - ax) * f - q.x, ay + (b.y - ay) * f - q.y, az + (b.z - az) * f - q.z); if (d < (b.par.joueur ? 7 : 5) * E.taille) { b.t = 0; if (b.par.joueur) s.touches++; touche(q, E.deg * (q.joueur ? N.degats * 0.5 : b.par.joueur ? 1 : 0.45), b.par); break; } }
      }
      s.balles = s.balles.filter((b) => b.t > 0);
      for (const m of s.missiles) {
        m.t -= dt; m.v = Math.min(E.v * 2.5, m.v + 160 * dt); const q = m.cible; if (q && !q.mort) { if (q.vrille > 0.2 && R() < dt * 5) m.cible = null; const dx = q.x - m.x, dy = q.y - m.y, dz = q.z - m.z, d = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, (m.par.joueur ? 3 : 1.7) * dt); m.dx += (dx / d - m.dx) * k; m.dy += (dy / d - m.dy) * k; m.dz += (dz / d - m.dz) * k; const n = Math.hypot(m.dx, m.dy, m.dz) || 1; m.dx /= n; m.dy /= n; m.dz /= n; if (d < 14) { m.t = 0; touche(q, m.par.joueur ? 130 : 32 * N.degats + 8, m.par); s.evts.push(['explose', m]); } }
        m.x += m.dx * m.v * dt; m.y += m.dy * m.v * dt; m.z += m.dz * m.v * dt; if (m.y < s.sol(m.x, m.z)) { m.t = 0; s.evts.push(['explose', m]); }
      }
      s.missiles = s.missiles.filter((m) => m.t > 0);
      const v = vivants(1).length; if (v <= 1 && s.reste > 0) s.lache();
      if (!s.issue && (J.mort || (!v && !s.reste))) { s.issue = s.t; s.gagne = !J.mort; } if (s.issue && s.t > s.issue + 2.4 || s.t > 480) {
        const pr = s.tires ? Math.round(s.touches / s.tires * 100) : 0, g = !!s.gagne, sc = s.abattus * 100 + (g ? Math.max(0, Math.round(300 - s.t)) + Math.round(J.pv) * 2 : 0);
        s.fin = { gagne: g, titre: g ? 'Ciel dégagé' : 'Avion perdu', score: sc, texte: sc + ' points', etoiles: g ? 1 + (J.pv >= 50) + (s.abattus >= s.total / 2) : 0, lignes: [['Abattus', s.abattus + ' sur ' + s.total], ['Précision', pr + ' %'], ['État de l’avion', Math.max(0, Math.round(J.pv)) + ' %']] };
      }
    };
    // Reprendre après une défaite : avion à 60 %, de l'altitude, trois secondes à l'abri.
    s.ranime = () => { Object.assign(J, { mort: 0, pv: 60, p: 0, b: 0, vrille: 0, y: Math.max(340, s.sol(J.x, J.z) + 160) }); s.missiles = s.missiles.filter((m) => m.cible !== J); s.issue = 0; s.fin = null; s.abri = s.t + 3; };
    s.hud = () => { const l = [['Ennemis', vivants(1).length + s.reste], ['Avion', Math.max(0, Math.round(J.pv)) + ' %'], ['Altitude', Math.round(J.y) + ' m']]; if (E.missiles) l.push(['Missiles', J.miss]); return l; };
    return s;
  }
  const ia = (s) => { if (s.joueur.mort) return { x: 0, y: 0, b: {} }; const e = s.pilote(s.joueur, s.dtIa || 1 / 120); return { x: e.x, y: e.y, b: e }; };

  // ---------- Avions : nez vers +z ----------
  function avion(ep, camp) {
    const b = A.boite, t = A.tube, [c0, c1] = EPOQUES[ep].camp, c = camp ? c1 : c0, coc = camp ? '#1a1a1a' : '#1f55b8', cen = camp ? '#f2f2f2' : '#ffffff', P = [], q = Math.PI / 2;
    const cocarde = (x, y, z, r) => { P.push([t(r, r, 0.03, 14), coc, x, y, z], [t(r * 0.6, r * 0.6, 0.04, 12), cen, x, y + 0.005, z]); if (!camp) P.push([t(r * 0.28, r * 0.28, 0.05, 10), '#d8261c', x, y + 0.01, z]); };
    if (ep === 0) {
      P.push([t(0.62, 0.32, 5.2, 18), c, 0, 0, -0.6, q], [t(0.66, 0.66, 0.9, 18), '#3a3a3c', 0, 0, 2.2, q], [t(0.12, 0.2, 0.4, 6), '#b58b4c', 0, 0, 2.85, q]);
      for (const y of camp ? [1.35, 0.35, -0.5] : [1.25, -0.4]) { P.push([b(camp ? 7.6 : 8.6, 0.09, 1.35), c, 0, y, 1.0]); }
      const h = camp ? 1.4 : 1.3; for (const x of [-3, 3]) for (const z of [0.6, 1.4]) P.push([b(0.07, 1.75, 0.07), '#6b4a2a', x, 0.42, z]); cocarde(3.1, h, 1, 0.5); cocarde(-3.1, h, 1, 0.5);
      P.push([b(2.8, 0.07, 0.9), c, 0, 0.1, -3], [b(0.07, 1.1, 0.9), cen, 0, 0.6, -3.1], [b(1.7, 0.06, 0.06), '#333333', 0, -1.35, 1.3], [t(0.36, 0.36, 0.14, 18), '#222222', 0.8, -1.35, 1.3, 0, 0, q], [t(0.36, 0.36, 0.14, 18), '#222222', -0.8, -1.35, 1.3, 0, 0, q], [b(0.06, 1, 0.06), '#6b4a2a', 0.6, -0.9, 1.3], [b(0.06, 1, 0.06), '#6b4a2a', -0.6, -0.9, 1.3], [A.boule(0.24, 1), '#7a5634', 0, 0.75, -0.2]);
    } else if (ep === 1) {
      const ventre = camp ? '#c9d3da' : '#b9c4b4'; P.push([t(0.62, 0.22, 5.4, 18), c, 0, 0, -1.4, q], [t(0.5, 0.64, 2.4, 18), c, 0, 0, 2.4, q], [A.cone(0.46, 0.9, 18), camp ? '#e8c91e' : '#c9281d', 0, 0, 4.0, q], [b(0.8, 0.3, 3.4), ventre, 0, -0.5, 0.8]);
      P.push([A.plaque(camp ? [[0, 1.7], [4.9, 1.1], [4.9, 0], [0, -0.7]] : [[0, 1.7], [2.8, 1.5], [4.7, 0.9], [5.2, 0.3], [4.6, -0.3], [0, -0.8]], 0.14), c, 0, -0.25, 0.2], [A.plaque(camp ? [[0, 1.7], [0, -0.7], [-4.9, 0], [-4.9, 1.1]] : [[0, 1.7], [0, -0.8], [-4.6, -0.3], [-5.2, 0.3], [-4.7, 0.9], [-2.8, 1.5]], 0.14), c, 0, -0.25, 0.2]);
      cocarde(3.4, -0.17, 0.6, 0.55); cocarde(-3.4, -0.17, 0.6, 0.55); P.push([A.profil([[1.3, 0.5], [0.7, 1.05], [-0.4, 1.08], [-1.5, 0.45]], 0.7), '#23323e'], [A.plaque([[-1.7, -3.9], [-1.6, -3.1], [0, -2.8], [1.6, -3.1], [1.7, -3.9]], 0.1), c, 0, 0.15, 0], [A.profil([[-2.6, 0.1], [-3.4, 1.4], [-4.1, 1.4], [-4.1, 0.05]], 0.1), camp ? '#e8c91e' : '#c9281d'], [b(0.12, 0.12, 0.9), '#222222', 2.1, -0.25, 1.9], [b(0.12, 0.12, 0.9), '#222222', -2.1, -0.25, 1.9]);
    } else {
      const f = camp ? '#6e6049' : '#74889a'; P.push([A.cone(0.55, 3.2, 18), f, 0, 0, 5.2, q], [t(0.55, 0.85, 3.4, 18), c, 0, 0, 1.95, q], [b(1.9, 0.9, 5), c, 0, -0.05, -1.7], [A.profil([[3.6, 0.4], [2.6, 1.02], [1.2, 1.0], [0, 0.45]], 0.7), '#2a3b2e' === f ? f : '#20303c']);
      P.push([A.plaque([[0.8, 1.8], [5, -2.4], [5, -3.2], [0.8, -3]], 0.14), c, 0, 0, 0], [A.plaque([[-0.8, 1.8], [-0.8, -3], [-5, -3.2], [-5, -2.4]], 0.14), c, 0, 0, 0], [A.plaque([[0.8, -3.5], [2.9, -5], [2.9, -5.6], [0.8, -5]], 0.1), f, 0, 0, 0], [A.plaque([[-0.8, -3.5], [-0.8, -5], [-2.9, -5.6], [-2.9, -5]], 0.1), f, 0, 0, 0]);
      for (const x of [-0.85, 0.85]) P.push([A.profil([[-2.6, 0.3], [-4, 2.3], [-4.8, 2.3], [-4.6, 0.3]], 0.12), camp ? '#b3382a' : f, x, 0, 0], [t(0.42, 0.5, 0.9, 18), '#2b2b2e', x * 0.55, 0, -4.5, q], [b(0.16, 0.16, 2.2), '#eeeeee', x * 4.6, -0.25, -1.4]); cocarde(3.4, 0.09, -1.9, 0.5); cocarde(-3.4, 0.09, -1.9, 0.5);
    }
    const g = new THREE.Group(), m = new THREE.Mesh(A.fusion(P), A.matiere({ detail: ep ? 'metal' : 'grain', metal: [0, 0.55, 0.7][ep], rugueux: [0.8, 0.45, 0.38][ep] })); m.castShadow = m.receiveShadow = true; g.add(m); g.rotation.order = 'YXZ'; g.scale.setScalar(EPOQUES[ep].taille);
    if (ep < 2) { const h = new THREE.Mesh(new THREE.CircleGeometry(ep ? 1.7 : 1.5, 20), new THREE.MeshBasicMaterial({ color: '#dfe6ea', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); h.position.z = ep ? 3.7 : 3.0; g.add(h); }
    else for (const x of [-0.47, 0.47]) { const f = new THREE.Mesh(A.cone(0.36, 3, 8), new THREE.MeshBasicMaterial({ color: A.image && A.image.belle() ? new THREE.Color(9, 3.6, 0.9) : '#ffb35c', transparent: true, opacity: 0.8 })); f.rotation.x = -q; f.position.set(x, 0, -6.2); g.add(f); (g.flammes = g.flammes || []).push(f); }
    return g;
  }

  const CIELS = [
    { nom: 'Matin', brume: '#cfe3ee', haut: '#2f7fc8', soleil: [0.5, 0.6, 0.7], mer: '#2f7ea6', teinte: '#fff3da', nuage: '#ffffff', eau: '#0b4a66', air: { densite: 0.00011, expo: 0.62, chaud: 0.6 }, nuages: { bas: 450, haut: 820, couvert: 0.41 } },
    { nom: 'Couchant', brume: '#f3a676', haut: '#4d4c8e', soleil: [-0.3, 0.1, 0.95], mer: '#5b5b86', teinte: '#ffb27a', nuage: '#ffd9c0', lueur: '#ffcf8a', eau: '#1d3c55', air: { densite: 0.00015, brume: 0.42, force: 0.72, soleil: 3.8, expo: 0.62, seuil: 3, gamme: [1.3, 0.62, 0.82], teinte: [1.1, 0.72, 0.62] }, nuages: { bas: 430, haut: 820, couvert: 0.47 } },
    { nom: 'Orage', brume: '#8d9aa3', haut: '#424d57', soleil: [0.3, 0.8, -0.2], mer: '#3d5560', teinte: '#c9d6dc', nuage: '#c3cbd0', force: 0.6, lueur: '#5b666e', eau: '#173540', air: { densite: 0.00042, voile: 0.92, force: 0.62, soleil: 0.8, disque: 0, expo: 0.8 }, nuages: { bas: 400, haut: 900, couvert: 0.6 } },
  ];
  function vue(s, canvas) {
    const K = CIELS[s.r.ciel], V = A.scene(canvas, { ...K, loin: 3000, pres: 500, pres2: 24 * s.E.taille + 24, flou: 0.9, sol: '#7d8f7a', ombre: 60, particules: 900, lueur: K.lueur || '#ffffff' }), S = V.scene, R = A.hasard(9), E = s.E;
    const mer = new THREE.Mesh(new THREE.CircleGeometry(4200, 40), new THREE.MeshLambertMaterial({ color: K.mer })); mer.rotation.x = -Math.PI / 2; mer.position.y = -1.5; if (A.image) A.image.climat(s.r.lieu || 0); if (V.belle) { mer.geometry.dispose(); mer.material.dispose(); const m2 = A.image.mer(s.grille, COTE, MONDE, K.eau); m2.position.y = 0; S.add(m2); } else S.add(mer);
    const n = COTE - 1, L = MONDE, geo = new THREE.PlaneGeometry(L, L, n, n); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, C = [], c = new THREE.Color(), d = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const h = s.grille[i]; p.setY(i, V.belle ? h : h > 0 ? h : -9); c.set(s.r.lieu === 2 ? (h < 40 ? '#d9a066' : h < 120 ? '#c07a4a' : '#a85f3a') : s.r.lieu === 1 && h > 90 ? '#eef3f6' : h < 7 ? '#e3cf98' : h < 60 ? '#6d9a4c' : h < 130 ? '#7f8d5a' : h < 220 ? '#8d8578' : '#f2f5f8').lerp(d.set('#4d7a3e'), s.r.lieu !== 2 && h > 7 && h < 70 ? R() * 0.45 : 0); C.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals(); S.add(new THREE.Mesh(geo, A.matiere(V.belle ? { detail: 'relief' } : { flatShading: true })));
    // Nuages : boules écrasées, une seule forme répétée.
    const gn = A.fusion([[A.boule(1, 1), '#ffffff'], [A.boule(0.75, 1), '#ffffff', 1.1, -0.1, 0.1], [A.boule(0.7, 1), '#f4f6f8', -1.05, -0.15, -0.1], [A.boule(0.5, 1), '#f4f6f8', 1.85, -0.25, 0], [A.boule(0.55, 1), '#ffffff', 0.3, 0.1, 0.8]]), nu = new THREE.InstancedMesh(gn, new THREE.MeshLambertMaterial({ vertexColors: true, color: K.nuage, emissive: K.nuage, emissiveIntensity: 0.32, transparent: true, opacity: 0.93 }), 70), o = new THREE.Object3D(); nu.frustumCulled = false;
    for (let i = 0; i < 70; i++) { const e = R.entre(28, 85); o.position.set(R.entre(-RAYON, RAYON), R.entre(380, 780), R.entre(-RAYON, RAYON)); o.scale.set(e * 1.5, e * 0.5, e); o.rotation.y = R() * 6; o.updateMatrix(); nu.setMatrixAt(i, o.matrix); } if (!V.belle) S.add(nu); else { gn.dispose(); nu.material.dispose(); }
    const NB = 420, trace = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.28, 9), new THREE.MeshBasicMaterial({ color: V.belle ? new THREE.Color(9, 5.5, 1.6) : '#fff2a8' }), NB); trace.frustumCulled = false; S.add(trace);
    const gm = A.fusion([[A.tube(0.18, 0.18, 2.6, 6), '#f4f4f4', 0, 0, 0, Math.PI / 2], [A.cone(0.18, 0.5, 6), '#d8261c', 0, 0, 1.5, Math.PI / 2], [A.boite(0.9, 0.04, 0.4), '#bbbbbb', 0, 0, -1.1]]), mis = new THREE.InstancedMesh(gm, A.matiere(), 24); mis.frustumCulled = false; S.add(mis);
    const M = [], cib = new THREE.Vector3(), pc = new THREE.Vector3(), u = { x: 0, y: 0, z: 0 }; let ca = s.joueur.a, cp = 0, roulis = 0, sec = 0, fum = 0, annonce = null, tAnn = 0, rouge = 0, init = false; const croix = [];
    const pr = new THREE.Vector3(); V.projette = (x, y, z) => { pr.set(x, y, z).project(V.cam); return { x: (pr.x * 0.5 + 0.5) * V.W, y: (0.5 - pr.y * 0.5) * V.H, devant: pr.z < 1 }; };
    const boum = (x, y, z, k = 1) => { for (let i = 0; i < 12 * k; i++) V.fumee.jette(x, y, z, { couleur: i % 3 ? '#ff9a3c' : '#fff0b0', ecart: 24 * k, de: 9 * k, a: 2, vie: 0.5 + Math.random() * 0.4, force: 0.95 }); for (let i = 0; i < 10 * k; i++) V.fumee.jette(x, y, z, { couleur: '#33302e', ecart: 13 * k, de: 5, a: 24 * k, vie: 1.8, force: 0.6, vy: 6 }); const dd = Math.hypot(x - s.joueur.x, y - s.joueur.y, z - s.joueur.z); A.son.boum(0.5 / (1 + dd / 250)); };
    // Première partie : trois gestes appris en jouant, jamais de page à lire.
    let lecon = A.garde.lit('lecon-ciel', 0), tenu = 0;
    const LECONS = ['Manette ou flèches : incline ton avion', 'Amène le viseur blanc sur le cercle jaune, maintiens Feu', 'Appuie sur Vrille pour esquiver les tirs'];
    const guide = (g, W, H) => {
      if (lecon >= 3) return; const J = s.joueur; tenu = [Math.abs(J.b) > 0.45, s.touches > 2, J.vrille > 0][lecon] ? tenu + 1 : 0; if (tenu > [35, 1, 1][lecon]) { lecon++; tenu = 0; A.garde.ecrit('lecon-ciel', lecon); A.son.note(660, 990, 0.25, 0.12); if (lecon >= 3) return; }
      let px = Math.min(22, W * 0.05); g.font = `600 ${px}px Saira,sans-serif`; const mots = LECONS[lecon].split(' '), L = ['']; for (const m of mots) { const e = L[L.length - 1]; if (g.measureText(e + ' ' + m).width > W - 60) L.push(m); else L[L.length - 1] = e ? e + ' ' + m : m; }
      const w = Math.max(...L.map((x) => g.measureText(x).width)) + 32, h = L.length * px * 1.35 + 18, y = H * 0.29; g.fillStyle = 'rgba(255,255,255,.94)'; g.fillRect(W / 2 - w / 2, y, w, h); g.fillStyle = '#d9241a'; g.fillRect(W / 2 - w / 2, y, w * (lecon + 0.35) / 3, 5); g.fillStyle = '#17181a'; g.textAlign = 'center'; L.forEach((x, i) => g.fillText(x, W / 2, y + 12 + px * (0.9 + i * 1.35)));
    };
    return Object.assign(V, {
      maj(dt) {
        const J = s.joueur; tAnn -= dt; rouge *= Math.exp(-4 * dt);
        for (const [k, x, y] of s.evts.splice(0)) {
          if (k === 'tir') { if (x.joueur) A.son.souffle(E.missiles ? 2600 : 1700, 0.07, 0.13); }
          else if (k === 'touche') { V.fumee.jette(x.x, x.y, x.z, { couleur: '#ffe08a', de: 4, a: 1, vie: 0.18, force: 1 }); if (x.joueur) { rouge = 1; sec = Math.max(sec, 0.5); A.son.souffle(700, 0.12, 0.25); } else croix.push(0.16); }
          else if (k === 'abattu') { boum(x.x, x.y, x.z); if (x.camp === 1) { annonce = 'Avion abattu'; tAnn = 1.6; } }
          else if (k === 'crash') { boum(x.x, x.y + 3, x.z, 1.6); } else if (k === 'explose') boum(x.x, x.y, x.z, 0.8);
          else if (k === 'vague') { annonce = x === 1 ? y + ' ennemis en vue' : 'Vague ' + x + ' : ' + y + ' ennemis'; tAnn = 2.4; } else if (k === 'verrou') A.son.note(1300, 1300, 0.16, 0.1, 'square'); else if (k === 'missile') { A.son.souffle(3000, 0.8, x.joueur ? 0.3 : 0.12); if (y && y.joueur) { annonce = 'Missile ! Fais une vrille'; tAnn = 1.8; A.son.note(900, 600, 0.5, 0.12, 'square'); } } else if (k === 'vrille') A.son.souffle(1200, 0.5, 0.15);
        }
        fum += dt; const pousse = fum > 0.035; if (pousse) fum = 0;
        s.avions.forEach((q, i) => {
          const m = M[i] || (M[i] = avion(s.r.epoque, q.camp), S.add(M[i]), M[i]); m.visible = q.mort <= 90; if (!m.visible) return;
          m.position.set(q.x, q.y, q.z); m.rotation.set(-q.p, q.a, q.b + (q.vrille > 0 ? (0.75 - q.vrille) / 0.75 * Math.PI * 2 * q.vs : 0)); if (m.flammes) m.flammes.forEach((f) => { f.scale.y = (q.boost ? 1.7 : 0.8) + Math.random() * 0.25; });
          // Fumée des avions touchés, filets de vapeur au bout des ailes dans les virages serrés.
          if (q.mort || q.pv < q.max * 0.45) { V.rubans.suit('f' + i, q.x, q.y, q.z, q.mort ? NOIRE : GRISE); if (pousse && q.mort) { dirDe(q, u); V.fumee.jette(q.x - u.x * 2, q.y - u.y * 2, q.z - u.z * 2, { couleur: '#ff9a3c', de: 5 + Math.random() * 3, a: 1, vie: 0.16, force: 0.8, vx: u.x * q.v, vy: u.y * q.v, vz: u.z * q.v, ecart: 3 }); } }
          if (!q.mort && Math.abs(q.b) > 0.6 && Math.hypot(q.x - J.x, q.z - J.z) < 500) { m.updateMatrix(); for (const c of [-1, 1]) { pc.set(c * AILE[s.r.epoque][0], 0, AILE[s.r.epoque][1]).applyMatrix4(m.matrix); V.rubans.suit('a' + i + c, pc.x, pc.y, pc.z, VAPEUR); } }
        });
        let k = 0; for (const b of s.balles) { if (k >= NB) break; o.position.set(b.x, b.y, b.z); o.scale.set(1, 1, 1); o.rotation.set(0, 0, 0); o.lookAt(b.x + b.vx, b.y + b.vy, b.z + b.vz); o.updateMatrix(); trace.setMatrixAt(k++, o.matrix); } trace.count = k; trace.instanceMatrix.needsUpdate = true;
        k = 0; for (const b of s.missiles) { if (k >= 24) break; o.position.set(b.x, b.y, b.z); o.scale.setScalar(1.6); o.lookAt(b.x + b.dx, b.y + b.dy, b.z + b.dz); o.updateMatrix(); mis.setMatrixAt(k++, o.matrix); V.rubans.suit('m' + b.n, b.x - b.dx * 2, b.y - b.dy * 2, b.z - b.dz * 2, MISSILE); } mis.count = k; mis.instanceMatrix.needsUpdate = true;
        V.fumee.maj(dt); V.rubans.maj(dt); for (let i = croix.length - 1; i >= 0; i--) if ((croix[i] -= dt) < 0) croix.splice(i, 1);
        if (!init) { ca = J.a; cp = J.p; init = true; } ca += A.angle(J.a - ca) * Math.min(1, dt * 4); cp += (J.p - cp) * Math.min(1, dt * 4); roulis += (J.b * 0.42 - roulis) * Math.min(1, dt * 4); sec *= Math.exp(-5 * dt);
        const rec = (V.W < V.H ? 30 : 23) * E.taille + (J.v - E.v) * 0.12, tr = V.calme ? 0 : sec; pc.set(J.x - Math.sin(ca) * Math.cos(cp) * rec, J.y - Math.sin(cp) * rec + 5.5 * E.taille, J.z - Math.cos(ca) * Math.cos(cp) * rec); pc.y = Math.max(pc.y, s.sol(pc.x, pc.z) + 4);
        V.cam.position.copy(pc); V.cam.position.x += (Math.random() - 0.5) * tr; V.cam.position.y += (Math.random() - 0.5) * tr; V.cam.up.set(0, 1, 0); cib.set(J.x + Math.sin(ca) * Math.cos(cp) * 90, J.y + Math.sin(cp) * 90 + 3, J.z + Math.cos(ca) * Math.cos(cp) * 90); V.cam.lookAt(cib); if (!V.calme) V.cam.rotateZ(-roulis);
        V.cam.updateMatrixWorld(); V.dessine(J.x, J.y, J.z); if (!A.demo) A.son.moteur(s.r.epoque === 0 ? 62 + J.v * 0.4 : s.r.epoque === 1 ? 80 + J.v * 0.35 : 150 + J.v * 0.5, J.mort ? 0 : 0.055);
      },
      plan(g, W, H) {
        const J = s.joueur; if (J.mort) { return; } dirDe(J, u); const v = V.projette(J.x + u.x * 260, J.y + u.y * 260, J.z + u.z * 260);
        g.lineWidth = 2.5; g.strokeStyle = '#ffffff'; g.globalAlpha = 0.9; g.beginPath(); g.arc(v.x, v.y, 15, 0, A.TAU); g.stroke(); g.fillStyle = '#fff'; g.fillRect(v.x - 1.5, v.y - 1.5, 3, 3);
        if (croix.length) { g.strokeStyle = '#ff3b2a'; g.lineWidth = 3; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(v.x + a * 9, v.y + b * 9); g.lineTo(v.x + a * 19, v.y + b * 19); g.stroke(); } } g.globalAlpha = 1;
        for (const q of s.avions) {
          if (q.mort || q.joueur) continue; const e = V.projette(q.x, q.y, q.z), d = Math.hypot(q.x - J.x, q.y - J.y, q.z - J.z), dans = e.devant && e.x > 12 && e.x < W - 12 && e.y > 60 && e.y < H - 20;
          if (dans) {
            if (!q.camp) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(e.x - 5, e.y - 16); g.lineTo(e.x, e.y - 11); g.lineTo(e.x + 5, e.y - 16); g.stroke(); continue; }
            const t = borne(2600 / d, 9, 34), ver = s.verrouSur === q && E.missiles && J.miss; g.strokeStyle = '#ff3b2a'; g.lineWidth = ver && s.verrou >= 1 ? 4 : 2; const k = t * 0.45; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(e.x + a * t, e.y + b * (t - k)); g.lineTo(e.x + a * t, e.y + b * t); g.lineTo(e.x + a * (t - k), e.y + b * t); g.stroke(); } if (ver) { g.beginPath(); g.arc(e.x, e.y, t + 7, -1.57, -1.57 + A.TAU * s.verrou); g.stroke(); }
            g.fillStyle = '#ff3b2a'; g.fillRect(e.x - t, e.y + t + 5, t * 2 * borne(q.pv / q.max, 0, 1), 3); g.font = '600 13px Saira,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(Math.round(d) + ' m', e.x, e.y - t - 7); g.fillText(Math.round(d) + ' m', e.x, e.y - t - 7);
            if (d < E.portee * 1.1) { const c = s.avance(J, q), l = V.projette(c.x, c.y, c.z); if (l.devant) { g.strokeStyle = '#ffe45c'; g.lineWidth = 3; g.beginPath(); g.arc(l.x, l.y, 9, 0, A.TAU); g.stroke(); } }
          } else if (q.camp) { const k = s.ecart(J, q), a = Math.atan2(-k.pi * 1.2, -k.ya), rx = Math.min(W * 0.4, 330), ry = H * 0.26; g.save(); g.translate(W / 2 + Math.cos(a) * rx, H * 0.46 + Math.sin(a) * ry); g.rotate(a); g.fillStyle = '#ff3b2a'; g.beginPath(); g.moveTo(13, 0); g.lineTo(-7, -9); g.lineTo(-7, 9); g.fill(); g.restore(); }
        }
        if (rouge > 0.03) { const f = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.65); f.addColorStop(0, 'rgba(210,20,10,0)'); f.addColorStop(1, `rgba(210,20,10,${rouge * 0.55})`); g.fillStyle = f; g.fillRect(0, 0, W, H); }
        const loin = Math.hypot(J.x, J.z) > RAYON; if (loin) { annonce = 'Fais demi-tour, le combat est derrière toi'; tAnn = 0.5; }
        if (tAnn > 0 && annonce) { g.globalAlpha = Math.min(1, tAnn * 2); g.font = `800 ${Math.min(34, W * 0.07)}px "Saira Condensed",sans-serif`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(annonce, W / 2, H * 0.25); g.fillStyle = '#fff'; g.fillText(annonce, W / 2, H * 0.25); g.globalAlpha = 1; }
        guide(g, W, H); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, W, 5); g.fillStyle = J.pv < 35 ? '#ff3b2a' : '#ffffff'; g.fillRect(0, 0, W * borne(J.pv / 100, 0, 1), 5);
      },
    });
  }

  A.jeu({ id: 'ciel', nom: 'Combat aérien', phrase: 'Trois époques, des vagues d’ennemis, tes ailiers.', pas: 1 / 90, manette: 'xy',
    reglages: [{ id: 'epoque', nom: 'Époque', choix: EPOQUES.map((e) => e.nom), defaut: 1 }, { id: 'ciel', nom: 'Ciel', choix: CIELS.map((c) => c.nom) }, { id: 'ennemis', nom: 'Ennemis', choix: ENN.map(String) }, { id: 'ailiers', nom: 'Ailiers', choix: ['Seul', '2', '4'], defaut: 1 }, { id: 'niveau', nom: 'Niveau', choix: NIVEAUX.map((n) => n.nom) }, { id: 'lieu', nom: 'Lieu', choix: LIEUX }],
    boutons: (r) => [{ id: 'feu', nom: 'Feu', touche: [' '], gros: true }, ...(r.epoque === 2 ? [{ id: 'missile', nom: 'Missile', touche: ['e', 'Enter'] }] : []), { id: 'vrille', nom: 'Vrille', touche: A.anglais ? ['q'] : ['a'] }, { id: 'turbo', nom: 'Turbo', touche: ['Shift'] }],
    aide: 'Manette ou flèches pour piloter, vers le haut pour monter. Place le viseur sur le cercle jaune : c’est là que l’ennemi sera quand tes balles arriveront. Une vrille esquive balles et missiles. Clavier : Espace, E, A, Maj.',
    cree, ia, vue });
})(globalThis.Atelier);
