// Wild Boules : la pétanque, avec des boules qui font n'importe quoi. On tire en arrière, on lâche ; après chaque mène on gagne une boule spéciale.
// Règle vraie : la boule la plus proche du but tient le point, celui qui ne le tient pas joue, premier à 13 (ou 7).
// Le terrain est plat pour les chocs ; les bosses sont une pente qui pousse. x à gauche, z vers le fond, y la hauteur au-dessus du sol.
(function (A) {
  'use strict';
  const { borne } = A, G = 9.8, R0 = 0.13, RJ = 0.075, RP = 0.095, LARG = 2.1, FOND = 12.2, DT = 1 / 120, MU = 1.9;
  const TYPES = {
    fer: { nom: 'Steel', d: 'A good old boule.', r: R0, m: 1 },
    aimant: { nom: 'Magnet', d: 'Once still, it pulls the jack to itself.', r: R0, m: 1 },
    bombe: { nom: 'Bomb', d: 'Blows everything away on contact. Does not score.', r: R0, m: 1 },
    glace: { nom: 'Ice', d: 'Slides and slides. Hits hard at long range.', r: R0, m: 1.3 },
    triple: { nom: 'Triplets', d: 'Splits into three small boules. Each one can score.', r: R0, m: 1 },
    geante: { nom: 'Giant', d: 'Five times heavier. Nothing stands in its way.', r: 0.25, m: 5 },
    miel: { nom: 'Honey', d: 'Stops dead where it lands.', r: R0, m: 1.6 },
    or: { nom: 'Gold', d: 'If it scores, your points for the round are doubled.', r: R0, m: 1 },
  };
  const CARTES = ['aimant', 'bombe', 'glace', 'triple', 'geante', 'miel', 'or', 'plus'], PLUS = { nom: 'Extra boule', d: 'One more steel boule, every round.' };

  // ---------- Le terrain : quelques bosses et creux ----------
  function terrain(R, n) {
    const l = []; for (let i = 0; i < [2, 5, 8][n]; i++) l.push([R.entre(-1.7, 1.7), R.entre(3.2, 10.8), R.entre(0.55, 1.1), R.entre(0.04, 0.085) * (R() < 0.5 ? -1 : 1) * [0.55, 1, 1.25][n]]);
    const f = (x, z) => { let h = 0; for (const [a, b, s, k] of l) h += k * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (s * s)); return h; };
    f.pente = (x, z, o) => { let gx = 0, gz = 0; for (const [a, b, s, k] of l) { const e = k * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (s * s)) * -2 / (s * s); gx += e * (x - a); gz += e * (z - b); } o[0] = gx; o[1] = gz; return o; };
    f.liste = l; return f;
  }

  // ---------- Physique ----------
  const boule = (c, g, x, z) => ({ c, g, x, z, y: TYPES[g] ? TYPES[g].r : RJ, vx: 0, vy: 0, vz: 0, r: TYPES[g] ? TYPES[g].r : RJ, m: TYPES[g] ? TYPES[g].m : 0.18, sol: true, touche: 0, act: 0, fait: false, mort: false, mode: 0 });
  // Vitesse de départ pour tomber à D mètres. Pointer : haut et doux. Tirer : tendu et rapide.
  function part(c, g, a, p, mode) { const D = 2.2 + p * 9.3, T = mode ? 0.34 + D * 0.026 : 0.62 + D * 0.045, b = boule(c, g, 0, 0.1), v = D / T; b.y = 0.75; b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; b.vy = (b.r - 0.75) / T + G * T / 2; b.sol = false; b.mode = mode; return b; }
  const PE = [0, 0];
  function explose(M, b, ev) { b.mort = true; for (const o of M.b) { if (o === b || o.mort) continue; const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz) || 0.01; if (d > 1.5) continue; const f = 5.6 * (1 - d / 1.5) / Math.sqrt(Math.max(0.6, o.m)); o.vx += dx / d * f; o.vz += dz / d * f; o.vy += f * 0.55; o.sol = false; } if (ev) ev.push(['boum', b.x, b.z]); }
  // Un pas. Renvoie vrai tant que quelque chose bouge.
  function avance(M, dt, ev) {
    const B = M.b; let vif = false; const but = B[0];
    for (let i = 0; i < B.length; i++) {
      const b = B[i]; if (b.mort) continue; const v2 = b.vx * b.vx + b.vz * b.vz;
      if (!b.sol) {
        b.vy -= G * dt; b.y += b.vy * dt;
        if (b.y <= b.r && b.vy < 0) {
          b.y = b.r; const dur = -b.vy; if (ev && dur > 0.8) ev.push(['pose', b.x, b.z, dur, b.g]);
          if (b.c >= 0 && !b.touche) { b.touche = 1; if (b.g === 'miel') { b.vx = b.vy = b.vz = 0; b.sol = true; } else { const k = b.g === 'glace' ? 0.52 : b.mode ? 0.42 : 0.4; b.vx *= k; b.vz *= k; if (b.g === 'triple') { const v = Math.hypot(b.vx, b.vz) || 1, nx = b.vz / v, nz = -b.vx / v; for (const s of [-1, 1]) { const o = boule(b.c, 'petite', b.x + nx * s * 0.21, b.z + nz * s * 0.21); Object.assign(o, { r: RP, m: 0.55, y: RP, vx: b.vx + nx * s * 0.75, vz: b.vz + nz * s * 0.75, touche: 1, vient: b.vient }); B.push(o); } b.r = b.y = RP; b.m = 0.55; b.g = 'petite'; if (ev) ev.push(['divise', b.x, b.z]); } } }
          if (dur > 1.3 && b.g !== 'miel') b.vy = dur * 0.24; else { b.vy = 0; b.sol = true; }
        }
      } else if (b.cale && v2 === 0) { /* calée : rien à calculer */ } else {
        b.cale = false; M.H.pente(b.x, b.z, PE); const mu = MU * (b.g === 'glace' ? 0.36 : b.c < 0 ? 1.15 : 1), v = Math.sqrt(v2), px = -G * PE[0] * 0.9, pz = -G * PE[1] * 0.9;
        if (v < 0.03 && Math.hypot(px, pz) < mu) { b.vx = b.vz = 0; b.cale = true; } else { b.vx += px * dt; b.vz += pz * dt; const w = Math.hypot(b.vx, b.vz), f = Math.min(w, mu * dt); if (w > 0) { b.vx -= b.vx / w * f; b.vz -= b.vz / w * f; } }
      }
      b.x += b.vx * dt; b.z += b.vz * dt;
      // Les planches du bord.
      const L = LARG - b.r; if (Math.abs(b.x) > L && b.y < 0.5) { const s = Math.sign(b.x); b.x = s * L; if (b.vx * s > 0) { if (ev && Math.abs(b.vx) > 0.6) ev.push(['bois', b.x, b.z, Math.abs(b.vx)]); b.vx *= -0.45; } } if (b.z > FOND - b.r) { b.z = FOND - b.r; if (b.vz > 0) { if (ev && b.vz > 0.6) ev.push(['bois', b.x, b.z, b.vz]); b.vz *= -0.35; } } if (b.z < 0.2 && b.vz < 0) { b.z = 0.2; b.vz *= -0.3; }
      const bouge = !b.sol || b.vx * b.vx + b.vz * b.vz > 0.0004; if (bouge) vif = true;
      // Pouvoirs qui attendent l'arrêt.
      if (!bouge && b.touche && !b.fait) { if (b.g === 'aimant') { b.act += dt; const dx = b.x - but.x, dz = b.z - but.z, d = Math.hypot(dx, dz); if (d < 2.3 && d > b.r + but.r + 0.012 && b.act < 1.5) { but.vx += dx / d * 5.2 * dt; but.vz += dz / d * 5.2 * dt; vif = true; if (ev && !b.dit) { b.dit = 1; ev.push(['aimant', b.x, b.z]); } } else b.fait = true; } else if (b.g === 'bombe') { b.act += dt; vif = true; if (b.act > 0.45) explose(M, b, ev); } else b.fait = true; }
    }
    for (let i = 0; i < B.length; i++) { const a = B[i]; if (a.mort) continue; for (let j = i + 1; j < B.length; j++) {
      const b = B[j]; if (b.mort) continue; const dx = b.x - a.x, dz = b.z - a.z, R = a.r + b.r; if (dx > R || dx < -R || dz > R || dz < -R) continue; const dy = b.y - a.y, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R * R) continue;
      const d = Math.sqrt(d2) || 0.001, nx = dx / d, ny = dy / d, nz = dz / d, M2 = a.m + b.m, e = R - d; a.x -= nx * e * b.m / M2; a.z -= nz * e * b.m / M2; b.x += nx * e * a.m / M2; b.z += nz * e * a.m / M2;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz; if (vn >= 0) continue; vif = true;
      if (a.g === 'bombe' && a.c >= 0 && a.vient) { explose(M, a, ev); break; } if (b.g === 'bombe' && b.vient) { explose(M, b, ev); continue; }
      const colle = a.g === 'miel' || b.g === 'miel', J = -(1 + (colle ? 0.05 : 0.82)) * vn / (1 / a.m + 1 / b.m); a.vx -= J * nx / a.m; a.vz -= J * nz / a.m; b.vx += J * nx / b.m; b.vz += J * nz / b.m; if (!a.sol || !b.sol || Math.abs(ny) > 0.3) { a.vy -= J * ny / a.m; b.vy += J * ny / b.m; if (a.vy > 0.4) a.sol = false; if (b.vy > 0.4) b.sol = false; }
      if (colle) { a.vx *= 0.35; a.vz *= 0.35; b.vx *= 0.35; b.vz *= 0.35; }
      if (ev) ev.push(['choc', (a.x + b.x) / 2, (a.z + b.z) / 2, -vn, a.c < 0 || b.c < 0]);
      const t = a.vient ? a : b.vient ? b : null, u = t === a ? b : a; if (t && u.c >= 0 && u.c !== t.c && !t.cible && -vn > 1.5) t.cible = { b: u, x: u.x, z: u.z };
    } }
    return vif;
  }
  const dist = (b, j) => Math.max(0, Math.hypot(b.x - j.x, b.z - j.z) - b.r - j.r);
  // Qui tient le point, et combien de boules comptent.
  function compte(B) {
    const j = B[0]; let d0 = 99, d1 = 99, b0 = null, b1 = null; for (let i = 1; i < B.length; i++) { const b = B[i]; if (b.mort || b.g === 'bombe') continue; const d = dist(b, j); if (b.c === 0) { if (d < d0) { d0 = d; b0 = b; } } else if (d < d1) { d1 = d; b1 = b; } }
    if (!b0 && !b1) return { c: -1, n: 0, d: 99, d0, d1, b: null, or: false }; const c = d0 <= d1 ? 0 : 1, lim = c ? d0 : d1; let n = 0, or = false; for (let i = 1; i < B.length; i++) { const b = B[i]; if (!b.mort && b.g !== 'bombe' && b.c === c && dist(b, j) < lim) { n++; if (b.g === 'or') or = true; } } return { c, n, d: Math.min(d0, d1), d0, d1, b: c ? b1 : b0, or };
  }

  // ---------- La partie ----------
  function cree(r, graine, seul) {
    const R = A.hasard(graine * 53 + 9), H = terrain(R, r.sol), but = r.points ? 13 : 7, s = { r, graine, R, H, M: { b: [boule(-1, 'but', 0, 8)], H }, but, t: 0, phase: 'annonce', attente: 1.3, camp: 0, points: [0, 0], sacs: [['fer', 'fer', 'fer'], ['fer', 'fer', 'fer']], reste: [[], []], main: 0, mode: 0, a: 0, p: 0.55, mene: 0, carreaux: 0, meilleur: 99, evts: [], fin: null, choix: null, auto: !!seul, tours: 0, premier: 0, appui: false, bascule: false, change: false, info: null, historique: [] };
    if (r.depart) { s.sacs[0][0] = R.dans(['bombe', 'triple', 'geante', 'aimant']); if (r.rival) s.sacs[1][0] = R.dans(['glace', 'miel', 'or', 'triple']); }
    const mene = () => { s.mene++; s.M.b = [boule(-1, 'but', R.entre(-1.0, 1.0), R.entre(6.6, 9.6))]; s.reste = [s.sacs[0].slice(), s.sacs[1].slice()]; s.camp = s.premier; s.main = 0; s.phase = 'annonce'; s.attente = 1.1; s.info = null; s.evts.push(['mene', s.mene]); vise(); };
    const vise = () => { const j = s.M.b[0]; s.a = s.a0 = Math.atan2(j.x, j.z) * 0.6; s.p = 0.45; s.mode = 0; };
    const suivant = () => { const k = compte(s.M.b); s.info = k; const [x, y] = s.reste; if (!x.length && !y.length) { s.phase = 'mesure'; s.attente = 1.9; const n = k.n * (k.or ? 2 : 1); s.gain = { c: k.c, n, or: k.or }; s.evts.push(['mesure', k.c, n, k.or]); return; } let c = k.c < 0 ? (s.M.b.length > 1 ? 1 - s.camp : s.premier) : 1 - k.c; if (!s.reste[c].length) c = 1 - c; if (c !== s.camp) s.evts.push(['tour', c]); s.camp = c; s.main = Math.min(s.main, s.reste[c].length - 1); s.phase = 'vise'; s.attente = c ? 0.95 : 0; s.plan = null; vise(); };
    const lance = (a, p, m, i) => { const l = s.reste[s.camp], g = l.splice(borne(i, 0, l.length - 1), 1)[0], b = part(s.camp, g, borne(a, -0.42, 0.42), borne(p, 0, 1), m); s.avant = compte(s.M.b); for (const o of s.M.b) o.vient = false; b.vient = true; s.vole = b; s.M.b.push(b); s.phase = 'vol'; s.tv = 0; s.main = 0; s.tours++; s.evts.push(['lance', s.camp, m, g]); };
    s.lance = lance;
    s.pas = (dt, e) => {
      s.t += dt; const g = e.g;
      if (s.phase === 'annonce') { if ((s.attente -= dt) <= 0) { const a = s.camp; suivant(); if (s.mene === 1 && !s.M.b[1]) s.camp = a; } return; }
      if (s.phase === 'vise') {
        if (s.camp === 1) { if (!s.plan) { if (!s.tete) s.tete = reflechit(s, 1, [0.13, 0.055, 0.018][r.rival], r.rival); const y = s.tete.next(); if (y.done) { s.plan = y.value; s.tete = null; } s.attente -= dt; if (s.plan) s.attente = Math.max(s.attente, 0.45); return; } const q = s.plan; s.mode = q.m; s.main = q.i; const k = Math.min(1, dt * 5); s.a += (q.a - s.a) * k; s.p += (q.p - s.p) * k; if ((s.attente -= dt) <= 0) lance(q.a, q.p, q.m, q.i); return; }
        const l = s.reste[0]; if (e.b.mode && !s.bascule) { s.mode = 1 - s.mode; s.evts.push(['mode']); } s.bascule = !!e.b.mode; if (e.b.change && !s.change && l.length > 1) { s.main = (s.main + 1) % l.length; s.evts.push(['change']); } s.change = !!e.b.change;
        if (e.x) s.a = borne(s.a - e.x * dt * 0.32, -0.42, 0.42); if (e.y) s.p = borne(s.p + e.y * dt * 0.42, 0, 1);
        if (g && g.k === 'vise') { s.a = borne(g.a, -0.42, 0.42); s.p = borne(g.p, 0, 1); }
        if (g && g.k === 'tir') lance(g.a, g.p, g.m == null ? s.mode : g.m, g.i == null ? s.main : g.i); else if (e.b.lance && !s.appui) lance(s.a, s.p, s.mode, s.main); s.appui = !!e.b.lance; return;
      }
      s.appui = !!e.b.lance;
      if (s.phase === 'vol') {
        let vif = false; for (let q = dt; q > 1e-6; q -= DT) vif = avance(s.M, Math.min(q, DT), s.evts) || vif; s.tv += dt; if (vif && s.tv < 14) return;
        const b = s.vole, c = b.cible; for (const o of s.M.b) { o.vx = o.vy = o.vz = 0; o.sol = true; }
        const k = compte(s.M.b); s.historique.push([s.camp, k.c]);
        // Le carreau : on chasse la boule adverse et on prend sa place. Un point tout de suite.
        if (c && !b.mort && Math.hypot(b.x - c.x, b.z - c.z) < 0.5 && Math.hypot(c.b.x - c.x, c.b.z - c.z) > 0.7) { s.points[s.camp]++; if (!s.camp) s.carreaux++; s.evts.push(['carreau', s.camp, b.x, b.z]); }
        if (!b.mort && b.g !== 'bombe' && s.camp === 0) s.meilleur = Math.min(s.meilleur, dist(b, s.M.b[0]));
        if (k.c >= 0) s.evts.push(['point', k.c, k.d, k.c !== s.avant.c]); s.phase = 'repos'; s.attente = 0.75; s.info = k; if (Math.max(...s.points) >= but) return finit(); return;
      }
      if (s.phase === 'repos') { if ((s.attente -= dt) <= 0) suivant(); return; }
      if (s.phase === 'mesure') {
        if ((s.attente -= dt) > 0) return; const k = s.gain; if (k.c >= 0) { s.points[k.c] += k.n; s.premier = k.c; } if (Math.max(...s.points) >= but || s.mene >= 14) return finit();
        // La récompense : une boule de plus dans le sac. Le rival en gagne une aussi, à partir de la deuxième mène.
        const L = CARTES.slice(), c = []; while (c.length < 3) { const x = L.splice(Math.floor(R() * L.length), 1)[0]; if (x === 'plus' && s.sacs[0].length > 4) continue; c.push(x); } s.choix = c; s.phase = 'choix'; if (s.mene % [3, 2, 1][r.rival] === 0) { const x = R.dans(['aimant', 'glace', 'triple', 'geante', 'miel', 'or', 'bombe']); prend(1, x); s.rivalGagne = x; } else s.rivalGagne = null; return;
      }
      if (s.phase === 'choix' && g && g.k === 'choix' && s.choix[g.i]) { prend(0, s.choix[g.i]); s.evts.push(['prend', s.choix[g.i]]); s.choix = null; mene(); }
    };
    function prend(c, g) { const l = s.sacs[c]; if (g === 'plus') return l.push('fer'); const i = l.indexOf('fer'); if (i >= 0) l[i] = g; else { l.shift(); l.push(g); } }
    // Reprendre après une défaite : le rival recule de deux points et une nouvelle mène commence.
    s.ranime = () => { s.fin = null; if (s.phase !== 'fin') return; s.points[1] = Math.min(s.points[1], but - 2); mene(); };
    s.titreChoix = () => { const k = s.gain, n = k.n; return (k.c < 0 ? 'No points' : (k.c ? 'Rival +' : 'You +') + n) + '. Pick a wild boule' + (s.rivalGagne ? ' (rival gets ' + TYPES[s.rivalGagne].nom + ')' : ''); };
    s.carte = (g) => g === 'plus' ? PLUS : TYPES[g];
    function finit() {
      const [x, y] = s.points, g = x > y, m = x - y; s.phase = 'fin';
      s.fin = { gagne: g, score: Math.max(0, x * 100 + (g ? m * 50 : 0) + s.carreaux * 150), texte: x + ' – ' + y, etoiles: !g ? 0 : m >= Math.ceil(but * 0.62) ? 3 : m >= Math.ceil(but * 0.3) ? 2 : 1, titre: g ? (y === 0 ? 'Clean sheet!' : 'You win!') : -m > but / 2 ? 'Rival wins' : 'So close!', lignes: [['Rounds', s.mene], ['Carreaux', s.carreaux], ['Closest boule', s.meilleur < 90 ? Math.round(s.meilleur * 100) + ' cm' : '–'], ['3 stars', 'win by ' + Math.ceil(but * 0.62)]] };
    }
    s.libelles = () => ({ mode: s.mode ? 'Roll' : 'Shoot' }); s.actif = () => s.phase === 'vise' && s.camp === 0;
    s.hud = () => [['You', s.points[0]], ['Rival', s.points[1]], ['First to', but]];
    s.trajet = (n = 400) => { const g = s.reste[s.camp][s.main] || 'fer', b = part(s.camp, g, s.a, s.p, s.mode), M = { b: [boule(-1, 'but', 9, -9), b], H }, l = [[b.x, b.y, b.z, 0]]; for (let i = 0; i < n; i++) { const v = avance(M, DT); if (i % 4 === 3) l.push([b.x, b.y, b.z, b.touche]); if (!v || b.mort) break; } return l; };
    mene(); s.evts.length = 0; s.evts.push(['mene', 1]); return s;
  }

  // ---------- L'adversaire réfléchit : il essaie des lancers dans sa tête, garde le meilleur, puis sa main tremble ----------
  function essaie(s, c, a, p, m, g) {
    const M = { H: s.H, b: s.M.b.map((o) => ({ ...o, cible: null, vient: false })) }, b = part(c, g, a, p, m); b.vient = true; M.b.push(b); for (let i = 0; i < 700; i++) if (!avance(M, 1 / 80)) break;
    const k = compte(M.b), sg = k.c === c ? 1 : -1, moi = c ? k.d1 : k.d0, lui = c ? k.d0 : k.d1; let v = k.c < 0 ? 0 : sg * k.n * (k.or ? 1.7 : 1); v -= Math.min(3, moi) * 0.35; v += Math.min(3, lui) * 0.15; const t = b.cible; if (t && !b.mort && Math.hypot(b.x - t.x, b.z - t.z) < 0.47 && Math.hypot(t.b.x - t.x, t.b.z - t.z) > 0.7) v += 0.8; return v;
  }
  // La réflexion est étalée sur plusieurs pas : pas d'à-coup sur un téléphone.
  function* reflechit(s, c, main, niveau) {
    const R = A.hasard(s.graine * 97 + s.tours * 31 + c * 7 + s.mene * 1009), j = s.M.b[0], l = s.reste[c]; let m0 = null; const garde = (a, p, m, i) => { const v = essaie(s, c, a, p, m, l[i]); if (!m0 || v > m0.v) m0 = { v, a, p, m, i }; };
    const vus = new Set(), n = [7, 10, 13][niveau]; for (let i = 0; i < l.length; i++) { const g = l[i]; if (vus.has(g)) continue; vus.add(g); const a = Math.atan2(j.x, j.z), D = Math.hypot(j.x, j.z); for (let q = 0; q < n; q++) for (const da of [-0.03, 0, 0.03]) { garde(a + da, borne((D * (0.4 + 0.62 * q / (n - 1)) - 2.2) / 9.3, 0, 1), 0, i); yield; } if (niveau || c === 0) for (const o of s.M.b) if (o.c === 1 - c && !o.mort && dist(o, j) < 1.4) { const e = Math.atan2(o.x, o.z), d = Math.hypot(o.x, o.z); for (const k of [-0.35, -0.15, 0, 0.12]) { garde(e, borne((d + k - 2.2) / 9.3, 0, 1), 1, i); yield; } } }
    for (let q = 0; q < 8 + niveau * 6; q++) { garde(m0.a + R.entre(-0.02, 0.02), borne(m0.p + R.entre(-0.03, 0.03), 0, 1), m0.m, m0.i); yield; }
    const N = () => R() + R() + R() + R() - 2; return { a: m0.a + N() * main * 0.42, p: borne(m0.p + N() * main * 0.62, 0, 1), m: m0.m, i: m0.i };
  }
  // Pilote automatique du joueur : une bonne main, sans être parfaite.
  function ia(s) {
    if (s.phase === 'choix') { const o = ['triple', 'plus', 'or', 'aimant', 'miel', 'geante', 'bombe', 'glace']; let i = 0; s.choix.forEach((x, k) => { if (o.indexOf(x) < o.indexOf(s.choix[i])) i = k; }); return { x: 0, y: 0, b: {}, g: { k: 'choix', i } }; }
    if (s.phase === 'vise' && s.camp === 0) { if (!s.ideal) { if (!s.idee) s.idee = reflechit(s, 0, 0.035, 1); const y = s.idee.next(); if (y.done) { s.ideal = y.value; s.idee = null; s.pret = s.t; } return { x: 0, y: 0, b: {} }; } if (s.t - s.pret < 0.8) { const q = s.ideal; return { x: 0, y: 0, b: {}, g: { k: 'vise', a: s.a + (q.a - s.a) * 0.06, p: s.p + (q.p - s.p) * 0.06 } }; } const q = s.ideal; s.pret = s.ideal = null; return { x: 0, y: 0, b: {}, g: { k: 'tir', a: q.a, p: q.p, m: q.m, i: q.i } }; }
    return { x: 0, y: 0, b: {} };
  }
  A.boules = { TYPES, LARG, FOND, dist, compte };
  A.jeu({ id: 'boules', nom: 'Wild Boules', phrase: 'Closest to the jack wins. Bring a bomb.', pas: 1 / 90, manette: null,
    reglages: [{ id: 'lieu', nom: 'Place', choix: ['Village', 'Harbor', 'Lavender'] }, { id: 'heure', nom: 'Time', choix: ['Noon', 'Sunset', 'Night'] }, { id: 'rival', nom: 'Rival', choix: ['Rookie', 'Regular', 'Legend'] }, { id: 'sol', nom: 'Ground', choix: ['Smooth', 'Bumpy', 'Wild'] }, { id: 'depart', nom: 'First bag', choix: ['Steel', 'One wild boule'] }, { id: 'points', nom: 'First to', choix: ['7 points', '13 points'] }],
    // Le geste : tirer en arrière n'importe où, comme un lance-pierre, puis lâcher.
    geste: (s, k, dx, dy, W, H) => { const p = borne(dy / (H * 0.4), 0, 1), a = borne((s.a0 || 0) + dx / Math.min(W, 700) * 0.62, -0.42, 0.42); return k === 'tire' ? { k: 'vise', a, p } : p > 0.05 ? { k: 'tir', a, p } : null; },
    couleur: { fer: '#b9c0c8', aimant: '#d9352b', bombe: '#26262b', glace: '#7fd8f2', triple: '#f2c230', geante: '#7a8590', miel: '#e8952a', or: '#ffcf3f', plus: '#b9c0c8' },
    boutons: () => [{ id: 'mode', nom: 'Shoot', cle: 'S', touche: ['s', 'Shift'] }, { id: 'change', nom: 'Swap boule', cle: 'E', touche: ['e', 'Tab'] }, { id: 'lance', nom: 'Throw', cle: 'Space', gros: true, touche: [' ', 'Enter'] }],
    aide: 'Drag back anywhere and release to throw, or aim with the arrows and press Space. Roll to land close to the orange jack; Shoot to knock rivals away. Swap picks another boule from your bag. After each round, pick a wild boule. P pauses.',
    cree, ia, vue: (s, c) => A.vueBoules(s, c) });
})(typeof window !== 'undefined' ? window.Atelier : globalThis.Atelier);
