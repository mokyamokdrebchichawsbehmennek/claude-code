// Rallye : une spéciale tirée d'une graine, un copilote qui annonce les virages, un chrono de référence à battre.
(function (A) {
  'use strict';
  const { borne, mix } = A, DS = 4;
  const SOLS = [
    { nom: 'Terre', mu: 0.86, route: '#a8764a', bord: '#8a6a3c', herbe: ['#6f8a3a', '#86973f'], arbre: ['#c4702a', '#d99a33', '#8f9a3b'], poussiere: '#c39a6c', haut: '#5fa8dc', brume: '#d9e2dc', densite: 1 },
    { nom: 'Neige', mu: 0.56, route: '#8fa3b5', bord: '#c3d2de', herbe: ['#f3f8fb', '#dde8ef'], arbre: ['#3f6b5b', '#4d7a68', '#eef5f8'], poussiere: '#ffffff', haut: '#6ea6d2', brume: '#e6eef4', densite: 1.1 },
    { nom: 'Désert', mu: 0.72, route: '#9c6538', bord: '#c08a52', herbe: ['#dfb277', '#d29d62'], arbre: ['#6f8d4a', '#7d9a52', '#5e7c40'], poussiere: '#e6bf8a', haut: '#4c9fd6', brume: '#f0dcbb', densite: 0.35 },
    { nom: 'Asphalte', mu: 1.12, route: '#54565c', bord: '#b9b7ae', herbe: ['#5f8f45', '#75a052'], arbre: ['#2f6242', '#3a7049', '#4a7d4c'], poussiere: '#d5d8da', haut: '#4c9be0', brume: '#d3e4ee', densite: 0.9 },
    { nom: 'Ville', ville: true, mu: 0.96, route: '#3b3d44', bord: '#c9c4b4', herbe: ['#6a6a6e', '#5c5d63'], arbre: ['#2f6242', '#3a7049', '#4a7d4c'], poussiere: '#aeb6bf', haut: '#4c7bb0', brume: '#c3ccd4', densite: 0 },
  ];
  const HEURES = ['Jour', 'Crépuscule', 'Nuit'], LONG = [1300, 2200, 3600];
  const AUTOS = [{ nom: 'Légère', acc: 8.6, vmax: 44, vire: 1.12 }, { nom: 'Puissante', acc: 12.4, vmax: 57, vire: 0.98 }];
  const RAYONS = [0, 17, 26, 38, 56, 84, 130];
  const COL = [-95, -62, -40, -26, -16, -10];

  function trace(graine, r) {
    const R = A.hasard(graine * 31 + 7), S = SOLS[r.sol], n = Math.round(LONG[r.longueur] / DS) + 60, k = new Float32Array(n), notes = [];
    let i = 26, h = 0;
    while (i < n - 60) {
      let cible, essais = 0; do cible = R.entre(-1.05, 1.05); while (Math.abs(cible - h) < 0.4 && essais++ < 20);
      const ang = Math.abs(cible - h), g = Math.max(1, Math.min(6, Math.round(R.entre(ang > 1.2 ? 1 : 2, 6.4)))), len = Math.max(2, Math.round(ang * RAYONS[g] / DS));
      if (i + len > n - 50) break;
      const c = (cible - h) / (len * DS);
      for (let j = 0; j < len; j++) k[i + j] = c;
      notes.push({ i, fin: i + len, gauche: c > 0, g, long: len * DS > 70 });
      h = cible; i += len + Math.round(R.entre(3, R() < 0.3 ? 38 : 16));
    }
    // Lissage : on entre et on sort des virages en douceur.
    const kl = new Float32Array(n); for (let a = 0; a < n; a++) { let s = 0; for (let d = -2; d <= 2; d++) s += k[borne(a + d, 0, n - 1)]; kl[a] = s / 5; }
    const x = new Float32Array(n), z = new Float32Array(n), cap = new Float32Array(n), y = new Float32Array(n), B = A.bruit(graine), M = S.ville ? 0 : r.sol === 2 ? 0.6 : 1;
    h = 0;
    for (let a = 0; a < n; a++) {
      const d = Math.min(1, a / 25); cap[a] = h; y[a] = d * (B(a / 19, 3) * 8 * M + B(a / 6.5, 9) * 0.75 * M);
      if (a) { x[a] = x[a - 1] + Math.sin(h) * DS; z[a] = z[a - 1] + Math.cos(h) * DS; }
      h += kl[a] * DS;
    }
    const hw = S.ville ? 4.6 : r.sol === 3 ? 4.1 : 3.8, cols = [...COL, -(hw + 1.8), -(hw + 0.35), -hw, 0, hw, hw + 0.35, hw + 1.8, ...COL.map((v) => -v).reverse()], m = cols.length, Y = new Float32Array(n * m);
    for (let a = 0; a < n; a++) for (let c = 0; c < m; c++) {
      const o = cols[c], d = Math.max(0, Math.abs(o) - hw), wx = x[a] + o / Math.cos(cap[a]);
      Y[a * m + c] = S.ville ? 0 : y[a] + (d === 0 ? 0 : d < 0.5 ? -0.05 : d < 2 ? -0.35 : (B(wx / 34, z[a] / 34 + 50) * 9 + 2.5) * Math.min(1, d / 34) + B(wx / 9, z[a] / 9) * Math.min(0.7, d / 14));
    }
    // Arbres, rochers, public : hors de la route, plus serrés au loin.
    const deco = [];
    for (let a = 2; a < n - 1; a++) {
      const q = S.ville ? 0 : Math.floor(R() * 5 * S.densite + R());
      for (let j = 0; j < q; j++) { const c = R() < 0.5 ? -1 : 1, d = hw + 2.6 + Math.pow(R(), 1.6) * 44; deco.push({ a, o: c * d, t: R() < 0.12 ? 1 : 0, e: R.entre(0.75, 1.45), c: Math.floor(R() * 3), rot: R() * 6 }); }
      if (R() < 0.035 || (a > 14 && a < 24) || (a > n - 58 && a < n - 46)) { const c = R() < 0.5 ? -1 : 1; for (let j = 0; j < 3; j++) deco.push({ a, o: c * (hw + 3.2 + j * 0.9), t: 2, e: 1, c: Math.floor(R() * 3), rot: 0 }); }
    }
    const T = { n, x, z, y, cap, k: kl, Y, cols, m, hw, notes, deco, arrivee: n - 52, depart: 18, S };
    for (const d of deco) { d.x = x[d.a] + d.o / Math.cos(cap[d.a]); d.z = z[d.a]; d.y = hauteur(T, d.x, d.z, d.a).y; }
    T.cases = Array.from({ length: n }, () => []); for (const d of deco) T.cases[d.a].push(d);
    return T;
  }
  // Hauteur du sol : exactement celle du maillage affiché, donc les roues ne flottent pas.
  const ici = { y: 0, d: 0, i: 0 };
  function hauteur(T, x, z, i) {
    while (i < T.n - 2 && T.z[i + 1] < z) i++; while (i > 0 && T.z[i] > z) i--;
    const t = borne((z - T.z[i]) / (T.z[i + 1] - T.z[i]), 0, 1), cx = mix(T.x[i], T.x[i + 1], t), d = (x - cx) * Math.cos(mix(T.cap[i], T.cap[i + 1], t));
    const C = T.cols; let c = 0; while (c < T.m - 2 && C[c + 1] < d) c++; const u = borne((d - C[c]) / (C[c + 1] - C[c]), 0, 1), o = i * T.m + c;
    ici.i = i; ici.d = d; ici.y = mix(mix(T.Y[o], T.Y[o + 1], u), mix(T.Y[o + T.m], T.Y[o + T.m + 1], u), t); return ici;
  }

  function cree(r, graine, seul) {
    const T = trace(graine, r), car = AUTOS[r.auto], S = T.S;
    const s = { T, r, x: T.x[T.depart], z: T.z[T.depart], y: 0, vy: 0, a: T.cap[T.depart], w: 0, vx: 0, vz: 0, dir: 0, i: T.depart, d: 0, vf: 0, vl: 0, air: 0, saut: 0, t: -2.2, penalite: 0, chocs: 0, bloque: 0, dernier: 0, evts: [], fin: null, ref: 0, fantome: [] };
    s.y = hauteur(T, s.x, s.z, s.i).y; const lat = S.mu * 9.8 * 1.55;
    s.vmaxVirage = (k) => Math.sqrt(lat * 0.82 / Math.max(0.0005, Math.abs(k)));
    s.vitesseSure = (marge) => { let v = 99; const f = S.mu * 9.8 * 0.95, N = Math.min(T.n - 1, s.i + 34); for (let j = s.i + 1; j < N; j++) { const c = s.vmaxVirage(T.k[j]) * marge, d = (j - s.i) * DS - 3; v = Math.min(v, Math.sqrt(c * c + 2 * f * Math.max(0, d))); } return v; };
    s.remet = () => { const i = Math.max(T.depart, s.i - 1); s.x = T.x[i]; s.z = T.z[i]; s.a = T.cap[i]; s.vx = s.vz = s.vy = s.w = 0; s.y = hauteur(T, s.x, s.z, i).y; s.penalite += 3; s.bloque = 0; s.evts.push(['remise']); };
    s.pas = (dt, e) => {
      s.t += dt; if (s.t < 0) return;
      const sa = Math.sin(s.a), ca = Math.cos(s.a); let vf = s.vx * sa + s.vz * ca, vl = -s.vx * ca + s.vz * sa;
      s.dir += borne(borne(e.x || 0, -1, 1) - s.dir, -6 * dt, 6 * dt);
      const hors = Math.abs(s.d) > T.hw + 0.4, sol = s.air < 0.12, main = !!e.b.main, frein = !!e.b.frein || (r.aide === 0 && !s.auto && vf > s.vitesseSure(1.1));
      s.freine = frein;
      if (sol) {
        const wm = 2.2 * car.vire / (1 + (vf / 34) * (vf / 34)) * (main ? 1.45 : 1), wc = -s.dir * Math.min(Math.abs(vf) / 6.5, wm) * Math.sign(vf || 1);
        s.w += (wc - s.w) * Math.min(1, 9 * dt); s.a += s.w * dt;
        const adh = lat * (hors ? 0.72 : 1) * (main ? 0.42 : 1), usure = 1 - Math.min(0.25, s.chocs * 0.04);
        if (frein) vf -= Math.sign(vf) * Math.min(Math.abs(vf), S.mu * 9.8 * 1.25 * dt); else vf += car.acc * usure * Math.min(1, S.mu + 0.22) * Math.max(0, 1 - vf / car.vmax) * dt * (main ? 0.25 : 1);
        vf -= vf * (hors ? 0.62 : 0.02) * dt;
        const na = Math.sin(s.a), nc = Math.cos(s.a), vx = sa * vf - ca * vl, vz = ca * vf + sa * vl; vf = vx * na + vz * nc; vl = -vx * nc + vz * na;
        vl += borne(-vl * 9 * dt, -adh * dt, adh * dt); s.vx = na * vf - nc * vl; s.vz = nc * vf + na * vl;
      }
      s.x += s.vx * dt; s.z += s.vz * dt;
      // En ville, des glissières bordent la rue : on frotte et on repart, sans traverser les immeubles.
      if (S.ville) { const p = hauteur(T, s.x, s.z, s.i), L = T.hw + 1.9; if (Math.abs(p.d) > L) { const c = Math.sign(p.d), h = T.cap[p.i], nx = Math.cos(h) * c, nz = -Math.sin(h) * c, e = Math.abs(p.d) - L; s.x -= nx * e; s.z -= nz * e; const vn = s.vx * nx + s.vz * nz; if (vn > 0) { s.vx -= nx * vn * 1.25; s.vz -= nz * vn * 1.25; s.vx *= 0.985; s.vz *= 0.985; if (vn > 5) { s.chocs++; s.evts.push(['choc', Math.min(1, vn / 18)]); } } } }
      const av = s.y, h = hauteur(T, s.x, s.z, s.i); s.i = h.i; s.d = h.d;
      s.vy -= 17 * dt; s.y += s.vy * dt;
      if (s.y <= h.y) { if (s.saut > 0.28) s.evts.push(['choc', Math.min(1, s.saut)]); s.vy = borne((h.y - av) / dt, -14, 9); s.y = h.y; s.saut = 0; } else if (s.y - h.y > 0.12) s.saut += dt;
      s.air = s.y - h.y; s.vf = vf; s.vl = vl;
      for (let a = Math.max(0, s.i - 1); a <= Math.min(T.n - 1, s.i + 2); a++) for (const o of T.cases[a]) {
        if (o.t === 2) continue; const dx = s.x - o.x, dz = s.z - o.z, q = Math.hypot(dx, dz), rr = 1 + 0.42 * o.e;
        if (q < rr && s.air < 2) { const nx = dx / (q || 1), nz = dz / (q || 1), vn = s.vx * nx + s.vz * nz; s.x = o.x + nx * rr; s.z = o.z + nz * rr; if (vn < 0) { s.vx -= nx * vn * 1.35; s.vz -= nz * vn * 1.35; s.vx *= 0.7; s.vz *= 0.7; if (vn < -5) { s.chocs++; s.evts.push(['choc', Math.min(1, -vn / 20)]); } } }
      }
      s.bloque = Math.abs(vf) < 1.5 || Math.abs(A.angle(s.a - T.cap[s.i])) > 2 ? s.bloque + dt : 0;
      if (s.bloque > 2.5 || Math.abs(s.d) > 42) s.remet();
      if (seul && s.t - s.dernier >= 0.1) { s.dernier += 0.1; s.fantome.push(s.x, s.y, s.z, s.a); }
      if (s.i >= T.arrivee) {
        const c = s.t + s.penalite, q = s.ref ? c / s.ref : 1; s.chrono = c;
        s.fin = { gagne: q <= 1.3, titre: q <= 1 ? 'Meilleur temps !' : q <= 1.12 ? 'Belle spéciale' : 'Arrivée', score: c, moins: true, texte: temps(c), etoiles: q <= 1 ? 3 : q <= 1.12 ? 2 : q <= 1.3 ? 1 : 0, lignes: [['Référence', temps(s.ref)], ['Chocs', s.chocs], ['Pénalités', '+' + s.penalite + ' s']] };
      }
    };
    s.auto = !!seul;
    if (!seul) { const p = A.simule('rallye', graine, r, 400); s.ref = p.chrono || 400; s.fantome = p.fantome; }
    s.note = () => T.notes.find((n) => n.fin > s.i + 1 && (n.i - s.i) * DS < s.vf * 3 + 28);
    s.hud = () => [['Chrono', temps(Math.max(0, s.t) + s.penalite)], ['À battre', temps(s.ref)], ['km/h', Math.round(Math.abs(s.vf) * 3.6)]];
    s.avance = () => borne((s.i - T.depart) / (T.arrivee - T.depart), 0, 1);
    return s;
  }
  const temps = (t) => Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0').replace('.', ',');

  function ia(s) {
    const T = s.T, L = 7 + Math.max(0, s.vf) * 0.4, j = Math.min(T.n - 1, s.i + Math.max(2, Math.round(L / DS))), cible = Math.atan2(T.x[j] - s.x, T.z[j] - s.z);
    return { x: borne(-A.angle(cible - s.a) * 2.8, -1, 1), y: 0, b: { frein: s.vf > s.vitesseSure(0.97) } };
  }

  // ---------- Affichage ----------
  function voiture(c1, c2) {
    const b = A.boite, noir = '#17181b', verre = '#26323c', P = [
      [A.profil([[-2, 0.32], [2.02, 0.32], [2.08, 0.62], [1.95, 0.8], [0.95, 0.95], [-1.95, 1.0], [-2.08, 0.7]], 1.72), c1],
      [A.profil([[0.95, 0.94], [0.2, 1.44], [-1.05, 1.46], [-1.75, 0.98]], 1.42), verre], [b(1.36, 0.07, 1.25), c1, 0, 1.48, -0.42],
      [b(0.5, 0.02, 1.1), c2, 0, 0.93, 1.35, 0.13], [b(1.74, 0.16, 3.0), c2, 0, 0.58, 0], [b(1.6, 0.05, 0.38), noir, 0, 1.55, -1.95], [b(0.06, 0.5, 0.25), noir, 0.6, 1.3, -1.92], [b(0.06, 0.5, 0.25), noir, -0.6, 1.3, -1.92],
      [b(0.56, 0.44, 0.02), '#ffffff', 0, 0.62, 2.09], [b(0.4, 0.14, 0.06), '#fff6cf', 0.62, 0.7, 2.03], [b(0.4, 0.14, 0.06), '#fff6cf', -0.62, 0.7, 2.03], [b(0.34, 0.14, 0.05), '#ff2a1a', 0.62, 0.82, -2.06], [b(0.34, 0.14, 0.05), '#ff2a1a', -0.62, 0.82, -2.06],
      [A.tube(0.13, 0.13, 0.1, 8), '#fff6cf', 0.3, 0.98, 1.72, 1.57], [A.tube(0.13, 0.13, 0.1, 8), '#fff6cf', -0.3, 0.98, 1.72, 1.57], [b(1.9, 0.1, 0.1), noir, 0, 0.3, 1.9]];
    return P;
  }
  function modele(c1, c2, opt = {}) {
    const g = new THREE.Group(), caisse = new THREE.Mesh(A.fusion(voiture(c1, c2)), A.matiere({ metal: 0.25, rugueux: 0.3, ...opt })); g.add(caisse); g.roues = [];
    const geo = () => A.fusion([[A.tube(0.36, 0.36, 0.26, 12), '#1b1b1d', 0, 0, 0, 0, 0, 1.5708], [A.tube(0.2, 0.2, 0.28, 6), '#e8e8e4', 0, 0, 0, 0, 0, 1.5708]]);
    for (const [x, z] of [[0.8, 1.28], [-0.8, 1.28], [0.8, -1.25], [-0.8, -1.25]]) { const p = new THREE.Group(), w = new THREE.Mesh(geo(), A.matiere(opt)); p.position.set(x, 0.36, z); p.add(w); g.add(p); g.roues.push([p, w]); }
    g.rotation.order = 'YXZ'; if (!opt.transparent) g.traverse((m) => { if (m.isMesh) m.castShadow = true; }); g.caisse = caisse; return g;
  }

  function vue(s, canvas) {
    const T = s.T, S = T.S, nuit = s.r.heure === 2, soir = s.r.heure === 1, ville = !!S.ville;
    const V = A.scene(canvas, ville && nuit ? { brume: '#1a1330', haut: '#070510', soleil: [0.4, 0.7, 0.6], teinte: '#8fb0e8', force: 0.3, ambiance: 0.4, sol: '#2a2438', lueur: '#5f7090', loin: 420, pres: 30, flou: 0.7, pres2: 13, miroir: true, air: { densite: 0.0036, force: 0.05, voile: 0.6, gamme: [1.5, 0.7, 1.7], soleil: 0.12, teinte: [0.6, 0.8, 1.4], disque: 0, etoiles: 0.15, expo: 1.15, seuil: 1.1, fumee: 0.15, ambiance: 0.03, allume: 1.05 } } : nuit ? { brume: '#0d1a2b', haut: '#04070f', soleil: [0.4, 0.7, 0.6], teinte: '#8fb0e8', force: 0.34, ambiance: 0.5, sol: '#1c2430', lueur: '#5f7090', loin: 420, pres: 30, flou: 0.8, pres2: 13, air: { densite: 0.0022, force: 0.02, voile: 0.5, soleil: 0.16, teinte: [0.6, 0.8, 1.3], disque: 1, etoiles: 0.5, expo: 1.5, fumee: 0.12, ambiance: 0.01 } } : soir ? { brume: '#f0a878', haut: '#5a5f9e', soleil: [0.75, 0.28, 0.6], teinte: '#ffc089', force: 1.15, ambiance: 0.6, sol: '#7a5548', lueur: '#ffd9a0', loin: 520, pres: 70, flou: 0.8, pres2: 13, miroir: ville, air: { allume: 0.9, densite: 0.0011, brume: 0.8, force: 1, soleil: 4.2, expo: 0.72, gamme: [1.25, 0.72, 0.85], fumee: 0.6 } } : { brume: S.brume, haut: S.haut, soleil: [0.55, 0.75, -0.25], loin: 560, pres: 90, sol: S.bord, flou: 0.8, pres2: 13, miroir: ville, air: { densite: 0.0011, expo: 0.72, chaud: 0.7, soleil: s.r.sol === 1 ? 2 : 2.8 } });
    const c = new THREE.Color(), BLOC = 50, blocs = [], q = new THREE.Matrix4(), pos = new THREE.Vector3(), qt = new THREE.Quaternion(), ec = new THREE.Vector3(), eul = new THREE.Euler(), R = A.hasard(5), B = A.bruit(77);
    const mat = A.matiere({ flatShading: true }), matSol = V.belle ? A.matiere({ detail: ville ? 'mouille' : 'grain', rugueux: s.r.sol === 1 ? 0.55 : 0.92 }) : mat, geoA = s.r.sol === 2
      ? A.fusion([[A.tube(0.3, 0.36, 2.6, 7), '#ffffff', 0, 1.3], [A.tube(0.18, 0.18, 0.9, 6), '#ffffff', 0.55, 1.5, 0, 0, 0, 1.2], [A.tube(0.17, 0.17, 0.9, 6), '#ffffff', 0.9, 2.0]])
      : s.r.sol === 0 ? A.fusion([[A.tube(0.16, 0.26, 2.2, 6), '#5b4433', 0, 1.1], [A.boule(1.55, 1), '#ffffff', 0, 3.4], [A.boule(1.05, 1), '#e9e9e9', 0.9, 2.8, 0.4], [A.boule(0.95, 1), '#f4f4f4', -0.8, 2.9, -0.4]])
        : A.fusion([[A.tube(0.18, 0.26, 1.4, 6), '#5b4433', 0, 0.7], [A.cone(1.7, 2.6), '#d8d8d8', 0, 2.2], [A.cone(1.35, 2.3), '#ececec', 0, 3.5], [A.cone(0.95, 2.0), '#ffffff', 0, 4.8]]);
    const geoR = A.fusion([[A.boule(0.9), s.r.sol === 1 ? '#c9d4dc' : s.r.sol === 2 ? '#b87a4b' : '#8b8a84', 0, 0.35]]), geoP = A.fusion([[A.boite(0.42, 0.75, 0.26), '#ffffff', 0, 0.95], [A.boite(0.34, 0.6, 0.22), '#2b3440', 0, 0.3], [A.boule(0.19, 1), '#d9a27d', 0, 1.52], [A.boite(0.1, 0.6, 0.12), '#ffffff', 0.28, 1.35, 0, 0, 0, -0.4]]);
    const habits = ['#e0281b', '#f4f4f0', '#1f6fd0'];
    for (let b = 0; b * BLOC < T.n - 1; b++) {
      const a0 = b * BLOC, a1 = Math.min(T.n - 1, a0 + BLOC), L = a1 - a0 + 1, P = [], C = [], I = [], g = new THREE.Group();
      for (let a = a0; a <= a1; a++) for (let k = 0; k < T.m; k++) {
        const o = T.cols[k], d = Math.abs(o), x = T.x[a] + o / Math.cos(T.cap[a]); P.push(x, T.Y[a * T.m + k], T.z[a]);
        if (d <= T.hw) c.set(S.route).multiplyScalar(o === 0 && s.r.sol !== 3 ? 1.07 : 0.96 + R() * 0.05); else if (d < T.hw + 0.5) c.set(S.bord); else c.set(S.herbe[0]).lerp(ec2(S.herbe[1]), B(x / 14, T.z[a] / 14) * 0.5 + 0.5);
        C.push(c.r, c.g, c.b);
      }
      for (let a = 0; a < L - 1; a++) for (let k = 0; k < T.m - 1; k++) { const p = a * T.m + k; I.push(p, p + T.m, p + 1, p + 1, p + T.m, p + T.m + 1); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals();
      const sol = new THREE.Mesh(geo, matSol); sol.receiveShadow = true; sol.userData.horsMiroir = true; g.add(sol);
      const D = T.deco.filter((d) => d.a >= a0 && d.a < a1);
      [geoA, geoR, geoP].forEach((ge, t) => {
        const l = D.filter((d) => d.t === t); if (!l.length) return; const im = new THREE.InstancedMesh(ge, mat, l.length); im.frustumCulled = false; im.castShadow = t !== 1;
        l.forEach((d, i) => { const e = t === 2 ? 1 : d.e; q.compose(pos.set(d.x, d.y - 0.1, d.z), qt.setFromEuler(eul.set(0, t === 2 ? T.cap[d.a] + (d.o > 0 ? -1.57 : 1.57) : d.rot, 0)), ec.set(e, e * (t === 1 ? 0.8 : 1), e)); im.setMatrixAt(i, q); im.setColorAt(i, c.set(t === 0 ? S.arbre[d.c] : t === 1 ? '#ffffff' : habits[d.c])); }); g.add(im);
      });
      V.scene.add(g); blocs.push(g);
    }
    function ec2(h) { return new THREE.Color(h); }
    // Piquets rouges et blancs au bord de la route : elle reste lisible sur la neige, le sable et la nuit.
    if (ville) cite(V, T, s.r.heure); else { const l = []; for (let a = 4; a < T.n - 4; a += 5) for (const c of [-1, 1]) l.push([a, c * (T.hw + 1)]); const pi = new THREE.InstancedMesh(A.fusion([[A.boite(0.12, 0.75, 0.12), '#d9241a', 0, 0.37], [A.boite(0.13, 0.4, 0.13), '#ffffff', 0, 0.92]]), A.matiere(), l.length); pi.frustumCulled = false; l.forEach(([a, d], i) => { const x = T.x[a] + d / Math.cos(T.cap[a]); q.compose(pos.set(x, hauteur(T, x, T.z[a], a).y, T.z[a]), qt.setFromEuler(eul.set(0, T.cap[a], 0)), ec.set(1, 1, 1)); pi.setMatrixAt(i, q); }); V.scene.add(pi); }
    // Portiques de départ et d'arrivée, avec un damier.
    for (const [a, coul] of [[T.depart + 3, '#e0281b'], [T.arrivee, '#141414']]) {
      const M = [], w = T.hw + 1.2; for (const x of [-w, w]) M.push([A.boite(0.5, 5, 0.5), '#f4f4f0', x, 2.5]);
      for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) M.push([A.boite(w * 2 / 14, 0.55, 0.3), (i + j) % 2 ? '#ffffff' : coul, -w + (i + 0.5) * w * 2 / 14, 4.6 + j * 0.55]);
      const p = new THREE.Mesh(A.fusion(M), A.matiere()); p.position.set(T.x[a], T.y[a], T.z[a]); p.rotation.y = T.cap[a]; p.castShadow = true; V.scene.add(p);
    }
    const auto = modele('#e0281b', '#ffffff'); V.scene.add(auto);
    const fant = s.fantome.length ? modele('#ffffff', '#bfe3ff', { transparent: true, opacity: 0.32, depthWrite: false }) : null; if (fant) V.scene.add(fant);
    if (s.r.heure) { const ph = new THREE.SpotLight('#fff0c8', nuit ? 2.6 : 0.8, 95, 0.55, 0.6, 1); ph.position.set(0, 1.4, 1.6); ph.target.position.set(0, -1.6, 30); auto.add(ph, ph.target); if (ville) for (const x of [-0.62, 0.62]) { const g = new THREE.CylinderGeometry(0.1, 1.7, 13, 16, 1, true); g.translate(0, -6.5, 0); g.rotateX(-Math.PI / 2 - 0.06); const f = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float z,b;void main(){z=position.z/13.;vec4 p=modelViewMatrix*vec4(position,1.);b=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float z,b;void main(){gl_FragColor=vec4(vec3(1.,.93,.75)*b*b*.16*pow(max(0.,1.-z),2.),1.);}' })); f.position.set(x, 0.72, 2.05); auto.add(f); } }
    const stop = new THREE.PointLight('#ff2010', 0, 9); stop.position.set(0, 0.9, -2.6); auto.add(stop);
    let camA = s.a, cy = s.y, roule = 0, sec = 0, annonce = null, tour = 0, penche = 0, tangue = 0;
    const parle = (n) => { try { if (!A.son.actif || !window.speechSynthesis || s.auto || A.demo) return; const u = new SpeechSynthesisUtterance((n.gauche ? 'Gauche ' : 'Droite ') + n.g + (n.long ? ' long' : '')); u.lang = 'fr-FR'; u.rate = 1.35; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* pas de voix ici */ } };
    return Object.assign(V, {
      maj(dt) {
        const ch = s.i / BLOC; blocs.forEach((g, b) => { g.visible = b >= Math.floor(ch) - 1 && b <= ch + (nuit ? 1.6 : 2.6); });
        auto.position.set(s.x, s.y, s.z); const av = hauteur(T, s.x + Math.sin(s.a) * 1.4, s.z + Math.cos(s.a) * 1.4, s.i).y, ar = hauteur(T, s.x - Math.sin(s.a) * 1.4, s.z - Math.cos(s.a) * 1.4, s.i).y;
        tangue += ((s.air > 0.12 ? borne(-s.vy * 0.03, -0.25, 0.3) : -Math.atan2(av - ar, 2.8)) - tangue) * Math.min(1, dt * 12); penche += (borne(s.w * s.vf * 0.0035, -0.09, 0.09) - penche) * Math.min(1, dt * 8);
        auto.rotation.set(tangue, s.a, 0); auto.caisse.rotation.z = penche; tour += s.vf * dt / 0.36; auto.roues.forEach(([p, w], i) => { w.rotation.x = tour; if (i < 2) p.rotation.y = -s.dir * 0.45; }); stop.intensity = s.freine ? 1.6 : 0;
        if (fant) { const f = Math.max(0, s.t) * 10, i = Math.floor(f) * 4, F = s.fantome; if (i + 7 < F.length) { const u = f % 1; fant.visible = true; fant.position.set(mix(F[i], F[i + 4], u), mix(F[i + 1], F[i + 5], u), mix(F[i + 2], F[i + 6], u)); fant.rotation.y = F[i + 3] + A.angle(F[i + 7] - F[i + 3]) * u; if (fant.position.distanceTo(auto.position) < 5) fant.visible = false; } else fant.visible = false; }
        const sx = Math.sin(s.a), cx = Math.cos(s.a), gliss = Math.abs(s.vl);
        roule += dt * (Math.abs(s.vf) * (s.r.sol === 3 ? 0.1 : 1.1) + gliss * 5); while (roule > 1.4) { roule -= 1.4; if (s.air < 0.2) for (const c of [-0.8, 0.8]) V.fumee.jette(s.x - sx * 1.6 + cx * c, s.y + 0.25, s.z - cx * 1.6 - sx * c, { couleur: S.poussiere, de: 0.6, a: 3 + gliss * 0.3, vie: 0.9, force: Math.min(0.5, 0.12 + gliss * 0.05), vy: 1.2, ecart: 0.7, vx: s.vx * 0.2, vz: s.vz * 0.2 }); }
        V.fumee.maj(dt);
        for (const [k, f] of s.evts.splice(0)) { if (k === 'choc') { sec = Math.max(sec, f); A.son.souffle(500, 0.3, 0.3 * f); for (let i = 0; i < 8; i++) V.fumee.jette(s.x, s.y + 0.4, s.z, { couleur: S.poussiere, ecart: 4, a: 3, vie: 0.7 }); } else { camA = s.a; cy = s.y; } }
        camA += A.angle(s.a - s.vl * 0.012 * -1 - camA) * Math.min(1, dt * 5.5); cy += (s.y - cy) * Math.min(1, dt * 9); sec *= Math.exp(-6 * dt);
        const rec = 7 + s.vf * 0.035, tr = V.calme ? 0 : sec * 0.5; V.cam.position.set(s.x - Math.sin(camA) * rec + (Math.random() - 0.5) * tr, Math.max(cy + 2.9, hauteur(T, s.x - Math.sin(camA) * rec, s.z - Math.cos(camA) * rec, s.i).y + 1.2) + (Math.random() - 0.5) * tr, s.z - Math.cos(camA) * rec);
        const fov = (V.W < V.H ? 74 : 60) + Math.min(12, s.vf * 0.22); if (Math.abs(fov - V.cam.fov) > 0.2) { V.cam.fov = fov; V.cam.updateProjectionMatrix(); } V.cam.lookAt(s.x + Math.sin(camA) * 7, cy + 1.2, s.z + Math.cos(camA) * 7);
        V.dessine(s.x + sx * 12, s.y, s.z + cx * 12);
        if (!A.demo) { const reg = (Math.abs(s.vf) % 13) / 13; A.son.moteur(55 + reg * 70 + s.vf * 1.4, 0.07 + (gliss > 4 ? 0.02 : 0)); const n = s.note(); if (n && n !== annonce) { annonce = n; parle(n); } }
      },
      plan(g, W, H) {
        const n = s.note(), cxx = W / 2, y0 = Math.max(118, H * 0.17);
        if (s.t < 0) { g.font = '800 84px "Saira Condensed",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 8; const t = String(Math.ceil(-s.t)); g.strokeText(t, cxx, H * 0.4); g.fillText(t, cxx, H * 0.4); }
        if (n) {
          const C = ['', '#e0281b', '#e0281b', '#f07a1a', '#f2b90f', '#5a9b2e', '#5a9b2e'][n.g], w = 118, h = 66, x = cxx - w / 2; g.fillStyle = C; rond(g, x, y0 - h / 2, w, h, 10); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
          g.save(); g.translate(n.gauche ? x + 36 : x + w - 36, y0); if (n.gauche) g.scale(-1, 1); g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#fff'; const f = (7 - n.g) / 6; g.beginPath(); g.moveTo(-9, 22); g.lineTo(-9, 4); const ex = -9 + 22 * (0.45 + f * 0.55), ey = -20 + f * 18; g.quadraticCurveTo(-9, ey, ex, ey); g.stroke(); g.beginPath(); g.moveTo(ex - 8, ey - 9); g.lineTo(ex + 2, ey); g.lineTo(ex - 8, ey + 9); g.stroke(); g.restore();
          g.fillStyle = '#fff'; g.font = '800 50px "Saira Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n.g, n.gauche ? x + w - 32 : x + 32, y0 + 3); g.textBaseline = 'alphabetic';
        }
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, W, 5); g.fillStyle = '#e0281b'; g.fillRect(0, 0, W * s.avance(), 5);
      },
    });
  }
  // Une ville entière en six formes répétées : immeubles, corniches, enseignes, lampadaires, faisceaux, glissières.
  function cite(V, T, heure) {
    const R = A.hasard(91), o = new THREE.Object3D(), c = new THREE.Color(), nuit = heure === 2, HDR = V.belle, liste = [], ens = [], lampes = [], rails = [];
    const libre = (x, z, r, a) => { for (let i = Math.max(0, a - 30); i < Math.min(T.n, a + 30); i++) if (Math.hypot(T.x[i] - x, T.z[i] - z) < r + T.hw + 3.4) return false; return true; }, lieu = (a, d) => [T.x[a] + d * Math.cos(T.cap[a]), T.z[a] - d * Math.sin(T.cap[a])];
    for (let a = 1; a < T.n - 1; a += 3) for (const s of [-1, 1]) for (const rang of [0, 1, 2]) {
      const l = R.entre(9, 15), p = R.entre(9, 14), ray = Math.hypot(l, p) / 2, d = T.hw + 3.6 + ray + rang * R.entre(17, 22), [x, z] = lieu(a, d * s); if (!libre(x, z, ray, a) || liste.some((b) => Math.abs(b.z - z) < 32 && Math.hypot(b.x - x, b.z - z) < (b.ray + ray) * 0.78)) continue;
      const h = R.entre(9, 20) + rang * R.entre(6, 22) + (R() < 0.08 ? 24 : 0); liste.push({ x, z, l, p, h, ray, rot: T.cap[a] });
      if (!rang && R() < 0.8) { const w = R() < 0.6; ens.push({ x: x - Math.cos(T.cap[a]) * s * (p / 2 * 0 + l / 2 + (w ? 0.7 : 0.15)), z: z + Math.sin(T.cap[a]) * s * (l / 2 + (w ? 0.7 : 0.15)), y: R.entre(4.5, Math.max(5, Math.min(h - 3, 11))), t: w ? [1.3, R.entre(2.5, 5), 0.25] : [0.2, R.entre(0.8, 1.5), R.entre(3, 6)], rot: T.cap[a], n: Math.floor(R() * 5) }); }
    }
    for (let a = 5; a < T.n - 3; a += 7) { const s = (a / 7 | 0) % 2 ? 1 : -1, [x, z] = lieu(a, s * (T.hw + 2.5)); lampes.push({ x, z, s, rot: T.cap[a] }); }
    for (let a = 1; a < T.n - 2; a++) for (const s of [-1, 1]) { const [x, z] = lieu(a, s * (T.hw + 2.9)), [x2, z2] = lieu(a + 1, s * (T.hw + 2.9)); rails.push([(x + x2) / 2, (z + z2) / 2, Math.atan2(x2 - x, z2 - z), Math.hypot(x2 - x, z2 - z)]); }
    const pose = (geo, mat, L, f, hm) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, L.length)); m.frustumCulled = false; if (hm) m.userData.horsMiroir = true; L.forEach((e, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); f(e, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); V.scene.add(m); return m; }, eclat = (h, k) => { c.set(h); if (HDR) c.convertSRGBToLinear().multiplyScalar(k); return c; };
    const murs = ['#a0583f', '#b9835a', '#7d8794', '#c2a27c', '#8a4a44', '#9a92a6', '#d08a63'], neons = ['#ff2e88', '#22d3ff', '#ffb02e', '#9b5cff', '#3dffa2'];
    const bo = new THREE.BoxGeometry(1, 1, 1); bo.translate(0, 0.5, 0); const blanc = (g) => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; }; blanc(bo);
    const im = pose(bo, A.matiere({ detail: 'facade', rugueux: 0.85 }), liste, (b, i, m) => { o.position.set(b.x, 0, b.z); o.rotation.y = b.rot; o.scale.set(b.l, b.h, b.p); m.setColorAt(i, c.set(R.dans(murs))); }); im.castShadow = im.receiveShadow = true;
    pose(bo, A.matiere({ rugueux: 0.9 }), liste, (b, i, m) => { o.position.set(b.x, b.h, b.z); o.rotation.y = b.rot; o.scale.set(b.l + 0.7, 0.6, b.p + 0.7); m.setColorAt(i, c.set('#54545c')); });
    pose(blanc(new THREE.BoxGeometry(1, 1, 1)), new THREE.MeshBasicMaterial({ vertexColors: true }), ens, (e, i, m) => { o.position.set(e.x, e.y, e.z); o.rotation.y = e.rot; o.scale.set(...e.t); m.setColorAt(i, eclat(neons[e.n], nuit ? 3.4 : 1.6)); });
    pose(A.fusion([[A.tube(0.07, 0.1, 6, 6), '#33363c', 0, 3], [A.boite(1.9, 0.09, 0.09), '#33363c', 0.9, 6], [A.boite(0.7, 0.1, 0.3), '#33363c', 1.7, 5.98]]), A.matiere(), lampes, (l) => { o.position.set(l.x, 0, l.z); o.rotation.y = l.rot + (l.s > 0 ? Math.PI : 0); });
    pose(A.fusion([[A.boite(0.14, 0.32, 1), '#c9ced4', 0, 0.62], [A.boite(0.1, 0.7, 0.1), '#7a7f86', 0, 0.35]]), A.matiere({ metal: 0.6, rugueux: 0.4 }), rails, ([x, z, a, l]) => { o.position.set(x, 0, z); o.rotation.y = a; o.scale.z = l; });
    if (!heure) return;
    pose(blanc(new THREE.BoxGeometry(0.62, 0.05, 0.24)), new THREE.MeshBasicMaterial({ vertexColors: true }), lampes, (l, i, m) => { o.position.set(l.x - Math.cos(l.rot) * l.s * 1.7, 5.9, l.z + Math.sin(l.rot) * l.s * 1.7); o.rotation.y = l.rot; m.setColorAt(i, eclat('#ffcf8a', 9)); });
    // Lumière dans l'air : cônes additifs, plus denses au centre et près de la lampe ; halo posé au sol.
    const mc = (fs) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: (HDR ? 1 : 1.4) * (nuit ? 1 : 0.45) } }, vertexShader: 'varying vec3 q,n,e;void main(){q=position;vec4 w=instanceMatrix*vec4(position,1.);n=mat3(instanceMatrix)*normal;e=cameraPosition-(modelMatrix*w).xyz;gl_Position=projectionMatrix*modelViewMatrix*w;}', fragmentShader: 'varying vec3 q,n,e;uniform float k;void main(){' + fs + '}' });
    const co = new THREE.CylinderGeometry(0.22, 2.7, 5.9, 20, 1, true); co.translate(0, 2.95, 0); pose(co, mc('float b=pow(abs(dot(normalize(vec3(n.x,0.,n.z)),normalize(vec3(e.x,0.,e.z)))),1.8);float h=q.y/5.9;gl_FragColor=vec4(vec3(1.,.72,.42)*b*(.05+.3*h*h)*k*smoothstep(1.5,9.,length(e)),1.);'), lampes, (l) => { o.position.set(l.x - Math.cos(l.rot) * l.s * 1.7, 0, l.z + Math.sin(l.rot) * l.s * 1.7); });
    const di = new THREE.CircleGeometry(5.5, 28); di.rotateX(-Math.PI / 2); pose(di, mc('float r=length(q.xz)/5.5;gl_FragColor=vec4(vec3(1.,.68,.36)*pow(max(0.,1.-r),2.)*.32*k,1.);'), lampes, (l) => { o.position.set(l.x - Math.cos(l.rot) * l.s * 1.7, 0.03, l.z + Math.sin(l.rot) * l.s * 1.7); }, true);
  }
  function rond(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  A.jeu({ id: 'rallye', nom: 'Rallye', phrase: 'Une spéciale, un copilote, un chrono à battre.', pas: 1 / 120, manette: 'x',
    reglages: [{ id: 'sol', nom: 'Terrain', choix: SOLS.map((s) => s.nom) }, { id: 'heure', nom: 'Heure', choix: HEURES }, { id: 'longueur', nom: 'Longueur', choix: ['Courte', 'Moyenne', 'Longue'] }, { id: 'auto', nom: 'Voiture', choix: AUTOS.map((a) => a.nom) }, { id: 'aide', nom: 'Freinage', choix: ['Assisté', 'Manuel'], fixe: true }],
    boutons: () => [{ id: 'frein', nom: 'Frein', touche: ['ArrowDown', 's'] }, { id: 'main', nom: 'Frein à main', touche: [' '] }],
    aide: 'Flèches ou boutons pour tourner, la voiture accélère seule. Le chiffre du copilote va de 1 (épingle) à 6 (presque droit). Frein à main : Espace.',
    cree, ia, vue });
})(globalThis.Atelier);
