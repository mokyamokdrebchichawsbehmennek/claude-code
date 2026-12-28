// Batailles : jusqu'à 2 000 soldats, trois époques, régiments, moral, ordres. Tableaux typés et grille : rien n'est créé pendant le combat.
(function (A) {
  'use strict';
  const { borne } = A, INF = 0, TIR = 1, CHOC = 2;
  // pv, v (m/s), p portée, d dégâts, c cadence (s), r rayon, prix, eclat (zone), n par régiment
  const EPOQUES = [
    { nom: 'Antiquité', renfort: 'Catapultes', moral: 0.34, camps: ['#c9291c', '#2f7a4d'], types: [{ nom: 'Légionnaires', pv: 82, v: 2.8, p: 1.7, d: 16, c: 1, r: 0.5, prix: 1, n: 48 }, { nom: 'Archers', pv: 42, v: 2.9, p: 62, d: 15, c: 2.6, r: 0.5, prix: 1.1, n: 36, arc: 1 }, { nom: 'Cavaliers', pv: 140, v: 7.6, p: 2.3, d: 36, c: 1.1, r: 0.95, prix: 1.7, n: 20 }] },
    { nom: 'Napoléon', renfort: 'Grande batterie', moral: 0.4, camps: ['#2347a6', '#c9291c'], types: [{ nom: 'Fusiliers', pv: 70, v: 2.7, p: 50, d: 33, c: 4, r: 0.5, prix: 1, n: 48, poudre: 1 }, { nom: 'Canons', pv: 150, v: 1.5, p: 170, d: 52, c: 7.5, r: 1.1, prix: 13, n: 4, eclat: 4.2, poudre: 2 }, { nom: 'Hussards', pv: 140, v: 8.2, p: 2.3, d: 40, c: 1.1, r: 0.95, prix: 1.25, n: 20 }] },
    { nom: 'XXe siècle', renfort: 'Barrage', moral: 0.25, camps: ['#6c7a3c', '#77808a'], types: [{ nom: 'Fantassins', pv: 64, v: 3.1, p: 72, d: 12.5, c: 1.1, r: 0.5, prix: 1, n: 30, poudre: 1 }, { nom: 'Mortiers', pv: 80, v: 1.8, p: 165, d: 58, c: 6, r: 0.9, prix: 8, n: 4, eclat: 5, arc: 1, poudre: 1 }, { nom: 'Chars', pv: 900, v: 4.6, p: 105, d: 95, c: 4.6, r: 2.1, prix: 32, n: 3, eclat: 3, poudre: 2, blinde: 1 }] },
  ];
  // Pierre, feuille, ciseaux : l'infanterie arrête le choc, le choc balaie le tir, le tir use l'infanterie.
  const BONUS = [[[1, 1.25, 1.3], [1.05, 1, 0.65], [0.95, 2, 1]], [[1, 1.2, 1.2], [1.25, 1, 0.8], [1.1, 2.2, 1]], [[1, 1.5, 0.5], [1.3, 1, 0.9], [1, 1.5, 1]]];
  const COMPO = [{ nom: 'Équilibrée', p: [0.55, 0.22, 0.23] }, { nom: 'Mur', p: [0.82, 0.1, 0.08] }, { nom: 'Pluie', p: [0.45, 0.45, 0.1] }, { nom: 'Charge', p: [0.4, 0.08, 0.52] }];
  const FORME = ['Ligne', 'Coin', 'Deux ailes'], TERRAIN = ['Plaine', 'Colline', 'Vallée'], TAILLE = [150, 350, 600, 1000], RAPPORT = [0.8, 1, 1.25];
  const CEL = 5, GX = 72, GZ = 72, X0 = -GX * CEL / 2, Z0 = -GZ * CEL / 2;

  const plan = (r, graine) => { const R = A.hasard(graine * 13 + 5); return { compo: r.miroir ? r.compo : Math.floor(R() * 4), forme: r.miroir ? r.forme : Math.floor(R() * 3) }; };
  function cree(r, graine) {
    const E = EPOQUES[r.epoque], Y = E.types, R = A.hasard(graine * 29 + 11), B = A.bruit(graine), adv = plan(r, graine);
    const sol = (x, z) => B(x / 60, z / 60) * 2 + (r.terrain === 1 ? 13 * Math.exp(-(x * x / 2600 + z * z / 1500)) : r.terrain === 2 ? 14 * (1 - Math.exp(-(x * x) / 5200)) : 0);
    const compte = (compo, val) => compo.p.map((p, t) => Math.max(t === INF ? 1 : 0, Math.round(p * val / Y[t].prix)));
    const armees = [compte(COMPO[r.compo], TAILLE[r.taille]), compte(COMPO[adv.compo], TAILLE[r.taille] * (r.miroir ? 1 : RAPPORT[r.rapport]))], N = armees[0].concat(armees[1]).reduce((a, b) => a + b, 0);
    const F = () => new Float32Array(N), s = { r, E, N, sol, adv, armees, x: F(), z: F(), px: F(), pz: F(), pv: F(), face: F(), rech: F(), mort: F(), coup: F(), type: new Uint8Array(N), camp: new Uint8Array(N), reg: new Uint16Array(N), etat: new Uint8Array(N), cib: new Int32Array(N).fill(-1), slotX: F(), slotZ: F(), regs: [], tirs: [], evts: [], t: 0, fin: null, ordre: 'charge', salves: 3, vivants: [0, 0], depart: [0, 0], obus: [] };
    // Déploiement : chaque armée est découpée en régiments, puis rangée selon sa formation.
    const file = [[], []];
    for (let c = 0; c < 2; c++) {
      const forme = c ? adv.forme : r.forme, sens = c ? -1 : 1, lots = [[], [], []];
      for (let t = 0; t < 3; t++) for (let n = armees[c][t]; n > 0; n -= Y[t].n) lots[t].push(Math.min(n, Y[t].n));
      const pose = (t, n, x, z) => { const g = { id: s.regs.length, camp: c, t, n0: n, n, x, z, cap: c ? Math.PI : 0, moral: 1, fuite: false, but: null, flanc: 0, cx: x, cz: z, h: 0 }; s.regs.push(g); const col = Math.max(1, Math.ceil(Math.sqrt(n * (t === INF ? 2.6 : 2.2)))), e = Y[t].r * 2.5; for (let i = 0; i < n; i++) { const a = i % col, b = Math.floor(i / col); file[c].push([g.id, t, (a - (Math.min(col, n) - 1) / 2) * e, -b * e * 1.1]); } };
      const largeur = (t) => Math.ceil(Math.sqrt(Y[t].n * 2.4)) * Y[t].r * 2.5 + 3.5;
      const rang = (t, L, z0) => { const w = largeur(t), max = Math.max(1, Math.floor(250 / w)); L.forEach((n, i) => { const li = Math.floor(i / max), nb = Math.min(max, L.length - li * max), k = i % max - (nb - 1) / 2; let z = z0 + li * 13; if (forme === 1) z += Math.abs(k) * 7; pose(t, n, k * w * sens, -z * sens); }); return Math.ceil(L.length / max) * 13; };
      let z = 62; const zi = rang(INF, lots[INF], z); rang(TIR, lots[TIR], z + zi + 6);
      const w = largeur(CHOC), front = Math.min(125, Math.max(lots[INF].length, 1) * largeur(INF) / 2) + w * 0.7;
      lots[CHOC].forEach((n, i) => { const cote = i % 2 ? 1 : -1, k = i >> 1, q = r.epoque === 2; if (forme === 2 || !q) pose(CHOC, n, cote * Math.min(155, front + (k % 2) * w + (forme === 2 ? 14 : 0)) * sens, -(z + Math.floor(k / 2) * 15) * sens); else pose(CHOC, n, cote * (k + 0.5) * w * sens, -(z - 14) * sens); });
    }
    // Les deux camps sont mêlés dans les tableaux : personne ne joue toujours en premier.
    let i = 0; for (let a = 0; a < Math.max(file[0].length, file[1].length); a++) for (const c of [0, 1]) { const f = file[c][a]; if (!f) continue; const g = s.regs[f[0]], ca = Math.cos(g.cap), sa = Math.sin(g.cap); s.slotX[i] = f[2]; s.slotZ[i] = f[3]; s.reg[i] = f[0]; s.type[i] = f[1]; s.camp[i] = c; s.pv[i] = Y[f[1]].pv; s.x[i] = s.px[i] = g.x + f[2] * ca + f[3] * sa; s.z[i] = s.pz[i] = g.z - f[2] * sa + f[3] * ca; s.face[i] = g.cap; s.rech[i] = R() * Y[f[1]].c; s.depart[c]++; i++; }
    s.vivants = s.depart.slice();
    const tete = new Int32Array(GX * GZ * 2), suite = new Int32Array(N), cel = (x, z) => borne(Math.floor((x - X0) / CEL), 0, GX - 1) + borne(Math.floor((z - Z0) / CEL), 0, GZ - 1) * GX;
    const range = () => { tete.fill(-1); for (let k = 0; k < N; k++) if (s.etat[k] === 0) { const c = cel(s.x[k], s.z[k]) * 2 + s.camp[k]; suite[k] = tete[c]; tete[c] = k; } };
    const proche = (k, max) => {
      const c = cel(s.x[k], s.z[k]), cx = c % GX, cz = (c / GX) | 0, e = 1 - s.camp[k], A0 = Math.ceil(max / CEL); let m = -1, md = max * max;
      for (let a = 0; a <= A0; a++) { if (m >= 0 && (a - 1) * CEL * (a - 1) * CEL > md) break; for (let dz = -a; dz <= a; dz++) { const zz = cz + dz; if (zz < 0 || zz >= GZ) continue; const pas = Math.abs(dz) === a ? 1 : 2 * a || 1; for (let dx = -a; dx <= a; dx += pas) { const xx = cx + dx; if (xx < 0 || xx >= GX) continue; for (let q = tete[(xx + zz * GX) * 2 + e]; q >= 0; q = suite[q]) { const ux = s.x[q] - s.x[k], uz = s.z[q] - s.z[k], d = ux * ux + uz * uz; if (d < md) { md = d; m = q; } } } } }
      return m;
    };
    const blesse = (k, d, par) => { if (s.etat[k] === 1) return; s.pv[k] -= d; if (s.pv[k] <= 0) { s.etat[k] === 0 && s.vivants[s.camp[k]]--; s.etat[k] = 1; s.mort[k] = s.t; const g = s.regs[s.reg[k]]; g.n--; g.pertes = (g.pertes || 0) + 1; s.evts.push(['mort', k]); } };
    const zone = (x, z, ray, d, camp, type) => { const n = Math.ceil(ray / CEL) + 1, c = cel(x, z), cx = c % GX, cz = (c / GX) | 0; for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) { const xx = cx + dx, zz = cz + dz; if (xx < 0 || zz < 0 || xx >= GX || zz >= GZ) continue; for (let c2 = 0; c2 < 2; c2++) { if (camp === c2) continue; for (let q = tete[(xx + zz * GX) * 2 + c2]; q >= 0;) { const su = suite[q], u = Math.hypot(s.x[q] - x, s.z[q] - z); if (u < ray + Y[s.type[q]].r) blesse(q, d * (1 - 0.5 * u / (ray + 2)) * BONUS[r.epoque][type][s.type[q]] * (0.7 + R() * 0.6)); q = su; } } } };
    s.salve = () => { if (s.salves <= 0 || s.t < (s.prochaine || 0)) return; let m = null; for (const g of s.regs) if (g.camp === 1 && g.n > 0 && !g.fuite && (!m || g.n * Y[g.t].prix > m.n * Y[m.t].prix)) m = g; if (!m) return; s.salves--; s.prochaine = s.t + 3; for (let q = 0; q < 6; q++) s.obus.push({ x: m.cx + (R() - 0.5) * 16, z: m.cz + (R() - 0.5) * 12, t: s.t + 1.3 + q * 0.16 }); s.evts.push(['salve', m.cx, m.cz]); };
    s.pas = (dt, e) => {
      const b = e.b || {}; for (const o of ['charge', 'tenir', 'flanc', 'repli']) if (b[o]) s.ordre = o; if (b.salve && !s.avSalve) s.salve(); s.avSalve = b.salve;
      s.t += dt; s.px.set(s.x); s.pz.set(s.z); range();
      for (const g of s.regs) { g.cx = g.cz = 0; g.vus = 0; } for (let k = 0; k < N; k++) if (s.etat[k] === 0) { const g = s.regs[s.reg[k]]; g.cx += s.x[k]; g.cz += s.z[k]; g.vus++; }
      for (const g of s.regs) if (g.vus) { g.cx /= g.vus; g.cz /= g.vus; }
      for (const g of s.regs) {
        if (g.n <= 0 || g.fuite) continue; const T = Y[g.t], ordre = g.camp === 0 ? s.ordre : 'charge';
        // Moral : pertes du régiment, puis panique communicative des voisins.
        let peur = 0; for (const o of s.regs) if (o.camp === g.camp && o.fuite && s.t - o.h < 6 && Math.hypot(o.cx - g.cx, o.cz - g.cz) < 45) peur += 0.05; g.moral = g.n / g.n0 - Math.min(0.15, peur);
        if (g.moral < E.moral && !T.blinde && R() < dt * 0.55) { g.fuite = true; g.h = s.t; s.evts.push(['fuite', g.cx, g.cz, g.camp]); for (let k = 0; k < N; k++) if (s.reg[k] === g.id && s.etat[k] === 0) { s.etat[k] = 2; s.vivants[g.camp]--; } continue; }
        let m = null, md = 1e9; for (const o of s.regs) if (o.camp !== g.camp && o.n > 0 && !o.fuite && o.vus) { let d = Math.hypot(o.cx - g.cx, o.cz - g.cz); d /= Math.sqrt(BONUS[r.epoque][g.t][o.t] || 1); if (d < md) { md = d; m = o; } } g.but = m; if (!m) continue;
        const d = Math.hypot(m.cx - g.cx, m.cz - g.cz); let bx = m.cx, bz = m.cz, stop = T.p > 10 ? T.p * 0.72 : 1; const sens = g.camp ? -1 : 1;
        if (ordre === 'tenir') { stop = 999; } else if (ordre === 'repli') { bx = g.cx; bz = -150; stop = 5; }
        else if (g.t === CHOC && !g.flanc && (ordre === 'flanc' || ordre === 'charge' && (g.camp ? adv.forme : r.forme) === 2) && r.epoque < 2) { const c = Math.sign(g.x || 1); bx = c * 120; bz = m.cz + sens * 12; stop = 0; if (Math.abs(g.cz - bz) < 25 || d < 24) g.flanc = 1; }
        const ux = bx - g.x, uz = bz - g.z, u = Math.hypot(ux, uz), avance = ordre === 'repli' ? u > stop : d > stop && ordre !== 'tenir'; const v = T.v * 0.82;
        if (avance && u > 1 && Math.hypot(g.cx - g.x, g.cz - g.z) < 13) { g.x += ux / u * v * dt; g.z += uz / u * v * dt; } const cap = ordre === 'repli' ? (g.camp ? 0 : Math.PI) : Math.atan2(m.cx - g.cx, m.cz - g.cz); g.cap += borne(A.angle(cap - g.cap), -0.7 * dt, 0.7 * dt);
      }
      const tour = Math.round(s.t / dt);
      for (let j = 0; j < N; j++) {
        const k = tour & 1 ? N - 1 - j : j; if (s.etat[k] === 1) continue; const T = Y[s.type[k]], g = s.regs[s.reg[k]], c = s.camp[k]; let vx = 0, vz = 0;
        if (s.etat[k] === 2) { const u = c ? 1 : -1; vz = u * T.v * 1.15; vx = Math.sin(k) * 0.8; s.x[k] += vx * dt; s.z[k] += vz * dt; s.face[k] = Math.atan2(vx, vz); if (Math.abs(s.z[k]) > 178) { s.etat[k] = 1; s.mort[k] = -99; } continue; }
        s.rech[k] -= dt; const ordre = c ? 'charge' : s.ordre, melee = T.p < 5, vue = melee ? (ordre === 'tenir' ? 7 : ordre === 'repli' ? 3 : 15) : T.p; let q = s.cib[k];
        if (q >= 0 && s.etat[q] !== 0) q = -1; if ((tour + k) % 12 === 0 || q < 0 && (tour + k) % 4 === 0) q = proche(k, vue); s.cib[k] = q;
        let d = 1e9; if (q >= 0) { const ux = s.x[q] - s.x[k], uz = s.z[q] - s.z[k]; d = Math.hypot(ux, uz) || 0.01; const po = T.p + Y[s.type[q]].r; if (d <= po) { s.face[k] += A.angle(Math.atan2(ux, uz) - s.face[k]) * Math.min(1, dt * 8); if (s.rech[k] <= 0 && ordre !== 'repli') frappe(k, q, d, T, ordre); } else if (melee) { const v = T.v * (s.type[k] === CHOC ? 1.35 : 1.12); vx = ux / d * v; vz = uz / d * v; } else q = -1; }
        if (q < 0 || (!melee && ordre !== 'tenir')) { const ca = Math.cos(g.cap), sa = Math.sin(g.cap), tx = g.x + s.slotX[k] * ca + s.slotZ[k] * sa - s.x[k], tz = g.z - s.slotX[k] * sa + s.slotZ[k] * ca - s.z[k], u = Math.hypot(tx, tz); if (u > 0.5) { const v = Math.min(T.v * 1.1, u * 1.6); vx = tx / u * v; vz = tz / u * v; } }
        // Corps à corps : on s'écarte des voisins, sans jamais se traverser.
        const cc = cel(s.x[k], s.z[k]), fx = (s.x[k] - X0) / CEL - (cc % GX) > 0.5 ? 1 : -1, fz = (s.z[k] - Z0) / CEL - ((cc / GX) | 0) > 0.5 ? GX : -GX; let px = 0, pz = 0, nb = 0;
        for (let h = 0; h < 4; h++) { const ce = cc + (h & 1 ? fx : 0) + (h & 2 ? fz : 0); if (ce < 0 || ce >= GX * GZ) continue; for (let e2 = 0; e2 < 2; e2++) for (let o = tete[ce * 2 + e2]; o >= 0; o = suite[o]) { if (o === k || nb > 14) continue; const ux = s.x[k] - s.x[o], uz = s.z[k] - s.z[o], rr = (T.r + Y[s.type[o]].r) * 0.98, dd = ux * ux + uz * uz; if (dd < rr * rr) { const w = Math.sqrt(dd) || 0.01, m = Y[s.type[o]].r / (T.r + Y[s.type[o]].r), f = (rr - w) / w * m; px += (dd ? ux : (k & 1 ? 0.1 : -0.1)) * f; pz += uz * f; nb++; } } }
        const pe = borne((sol(s.x[k] + vx * 0.3, s.z[k] + vz * 0.3) - sol(s.x[k], s.z[k])) * 0.35, -0.2, 0.35), fr = nb > 3 ? 0.75 : 1; s.x[k] = borne(s.x[k] + vx * (1 - pe) * fr * dt + borne(px, -0.12, 0.12), -176, 176); s.z[k] = borne(s.z[k] + vz * (1 - pe) * fr * dt + borne(pz, -0.12, 0.12), -176, 176);
        if ((vx || vz) && (d > T.p + 1.5 || !melee) && (vx * vx + vz * vz > 0.4)) s.face[k] += A.angle(Math.atan2(vx, vz) - s.face[k]) * Math.min(1, dt * 6);
      }
      for (const o of s.tirs) { o.t -= dt; if (o.t > 0) continue; if (o.eclat) { zone(o.x1, o.z1, o.eclat, o.d, o.camp, o.type); s.evts.push(['impact', o.x1, o.z1, o.eclat]); } else if (o.q >= 0 && s.etat[o.q] !== 1) blesse(o.q, o.d); }
      s.tirs = s.tirs.filter((o) => o.t > 0);
      for (const o of s.obus) if (s.t >= o.t && !o.f) { o.f = 1; zone(o.x, o.z, 6.5, 95, 0, TIR); s.evts.push(['impact', o.x, o.z, 8]); } s.obus = s.obus.filter((o) => !o.f);
      const [a, z] = s.vivants; if (!s.issue && (!a || !z || s.t > 260)) { s.issue = s.t; } if (s.issue && s.t > s.issue + 2.5) {
        const va = a / s.depart[0], vz2 = z / s.depart[1], g = s.gagne = va > vz2, re = Math.round(va * 100), sc = g ? Math.round(re * 10 * RAPPORT[r.miroir ? 1 : r.rapport] + Math.max(0, 200 - s.t)) : 0; s.fin = { gagne: g, titre: g ? (re >= 60 ? 'Victoire éclatante' : 'Victoire') : 'Armée en déroute', score: sc, texte: sc + ' points', etoiles: g ? 1 + (re >= 40) + (re >= 65) : 0, lignes: [['Encore debout', a + ' sur ' + s.depart[0]], ['En face', z + ' sur ' + s.depart[1]], ['Durée', Math.round(s.t) + ' s']] };
      }
    };
    function frappe(k, q, d, T, ordre) {
      s.rech[k] = T.c * (0.85 + R() * 0.3) * (ordre === 'tenir' && T.p > 5 ? 0.8 : 1); s.coup[k] = s.t; const haut = borne((sol(s.x[k], s.z[k]) - sol(s.x[q], s.z[q])) * 0.03, -0.2, 0.2), ab = s.camp[q] === 0 && s.ordre === 'tenir' && s.type[q] === INF && T.p < 5 ? 0.75 : 1, dg = T.d * (0.75 + R() * 0.5) * (1 + haut) * ab;
      if (T.p < 5) { const dos = Math.abs(A.angle(s.face[k] - s.face[q])) < 1 ? 1.35 : 1; s.tirs.push({ t: 0.12, d: dg * dos * BONUS[r.epoque][s.type[k]][s.type[q]], q, muet: 1 }); return; }
      const vol = d / (T.eclat ? 75 : T.arc ? 42 : 160), er = T.eclat ? d * 0.035 : 0, x1 = s.x[q] + (R() - 0.5) * er * 2, z1 = s.z[q] + (R() - 0.5) * er * 2;
      const o = { t: vol, vol, x0: s.x[k], z0: s.z[k], x1, z1, arc: T.arc || (T.eclat ? 0.3 : 0), eclat: T.eclat, camp: s.camp[k], type: s.type[k], d: 0, q: -1, gros: !!T.eclat }; s.tirs.push(o);
      if (T.eclat) o.d = dg; else if (R() < 0.92 - 0.5 * d / T.p) { o.q = q; o.d = dg * BONUS[r.epoque][s.type[k]][s.type[q]]; }
      s.evts.push(['tir', k]);
    }
    s.hud = () => [['Ton armée', s.vivants[0]], ['En face', s.vivants[1]], [E.renfort, s.salves]];
    return s;
  }
  const ia = (s) => ({ x: 0, y: 0, b: { salve: s.t > 9 && Math.floor(s.t) % 7 === 0 && !s.avSalve } });

  // ---------- Figurines : une forme par type et par camp ----------
  function figurine(ep, t, camp) {
    const b = A.boite, u = A.tube, C = EPOQUES[ep].camps[camp], peau = '#d9a27d', P = [], q = Math.PI / 2, cl = ['#e8e4da', '#3a3f46'][camp];
    const homme = (y, z = 0) => { P.push([b(0.2, 0.75, 0.22), ep === 1 ? '#f2f0ea' : ep === 2 ? C : '#7a5a3c', -0.14, y + 0.38, z], [b(0.2, 0.75, 0.22), ep === 1 ? '#f2f0ea' : ep === 2 ? C : '#7a5a3c', 0.14, y + 0.38, z], [b(0.58, 0.68, 0.34), C, 0, y + 1.08, z], [A.boule(0.19, 1), peau, 0, y + 1.62, z]); };
    const cheval = () => { const r = camp ? '#4a3527' : '#8b5e3c'; P.push([b(0.55, 0.62, 1.7), r, 0, 1.05, 0], [b(0.3, 0.8, 0.42), r, 0, 1.6, 0.92, 0.5], [b(0.26, 0.32, 0.62), r, 0, 1.98, 1.24, 0.35], [b(0.1, 0.5, 0.16), '#241a14', 0, 1.2, -0.92]); for (const x of [-0.19, 0.19]) for (const z of [-0.65, 0.65]) P.push([b(0.15, 0.8, 0.17), r, x, 0.4, z]); P.push([b(0.6, 0.08, 0.6), C, 0, 1.39, -0.1], [b(0.5, 0.66, 0.34), C, 0, 1.78, -0.1], [A.boule(0.19, 1), peau, 0, 2.3, -0.1]); };
    if (ep === 0) {
      if (t === CHOC) { cheval(); P.push([u(0.2, 0.22, 0.2, 7), '#d8b04a', 0, 2.42, -0.1], [b(0.05, 0.05, 2.4), '#5b4028', 0.36, 1.85, 0.7]); }
      else { homme(0); P.push([u(0.12, 0.23, 0.22, 7), camp ? '#8d9196' : '#d8b04a', 0, 1.78, 0]); if (t === INF) P.push(camp ? [u(0.42, 0.42, 0.08, 10), C, -0.3, 1.05, 0.32, q] : [b(0.62, 0.95, 0.08), C, -0.22, 1.0, 0.34], [u(0.09, 0.09, 0.12, 6), '#d8b04a', -0.24, 1.02, 0.4, q], camp ? [b(0.05, 2.1, 0.05), '#6b4a2a', 0.36, 1.3, 0.2, 0.25] : [b(0.06, 0.06, 0.7), '#dfe3e6', 0.36, 1.05, 0.5], ...(camp ? [] : [[b(0.07, 0.2, 0.4), '#c9291c', 0, 1.96, 0]])); else P.push([b(0.05, 1.3, 0.07), '#6b4a2a', -0.3, 1.2, 0.42], [b(0.16, 0.5, 0.14), '#6b4a2a', 0.1, 1.3, -0.26]); }
    } else if (ep === 1) {
      if (t === CHOC) { cheval(); P.push([u(0.2, 0.18, 0.36, 7), '#1c1c1e', 0, 2.5, -0.1], [b(0.06, 0.26, 0.06), cl, 0, 2.78, -0.1], [b(0.04, 0.06, 0.95), '#dfe3e6', 0.36, 2.05, 0.4, -0.4]); }
      else if (t === TIR) P.push([u(0.17, 0.25, 1.9, 9), '#b58b3a', 0, 0.85, 0.35, q - 0.12], [u(0.62, 0.62, 0.1, 12), '#5b4028', 0.5, 0.62, 0, 0, 0, q], [u(0.62, 0.62, 0.1, 12), '#5b4028', -0.5, 0.62, 0, 0, 0, q], [b(0.3, 0.2, 1.7), '#5b4028', 0, 0.45, -0.9, -0.25], [b(0.4, 0.68, 0.3), C, 0.95, 1.08, -0.5], [b(0.34, 0.75, 0.2), '#f2f0ea', 0.95, 0.38, -0.5], [A.boule(0.18, 1), peau, 0.95, 1.6, -0.5], [u(0.19, 0.17, 0.3, 7), '#1c1c1e', 0.95, 1.82, -0.5]);
      else { homme(0); P.push([u(0.2, 0.17, 0.36, 7), '#1c1c1e', 0, 1.9, 0], [b(0.06, 0.16, 0.06), camp ? '#ffffff' : '#c9291c', 0, 2.12, 0.1], [b(0.1, 0.7, 0.36), '#ffffff', 0.13, 1.08, 0.01, 0, 0, 0.5], [b(0.07, 0.07, 1.5), '#5b4028', 0.24, 1.25, 0.42], [b(0.03, 0.03, 0.4), '#dfe3e6', 0.24, 1.28, 1.3]); }
    } else if (t === CHOC) { const s = camp ? '#565d66' : '#4c572b'; P.push([A.profil([[-2.3, 0.7], [-2.1, 1.35], [1.6, 1.35], [2.5, 0.95], [2.2, 0.55], [-2.0, 0.45]], 1.9), C], [A.profil([[-2.4, 0.35], [-2.1, 0.95], [2.1, 0.95], [2.5, 0.55], [2.0, 0], [-2.0, 0]], 0.5), '#26272a', 1.1], [A.profil([[-2.4, 0.35], [-2.1, 0.95], [2.1, 0.95], [2.5, 0.55], [2.0, 0], [-2.0, 0]], 0.5), '#26272a', -1.1], [u(0.75, 0.9, 0.6, 9), s, 0, 1.62, -0.2], [u(0.1, 0.12, 2.7, 7), s, 0, 1.68, 1.7, q], [u(0.25, 0.25, 0.14, 8), '#26272a', 0.3, 1.98, -0.4], [b(0.5, 0.4, 0.03), camp ? '#ffffff' : '#ffffff', 0.97, 1.1, -1, 0, q]); }
    else if (t === TIR) { homme(0, -0.7); P.push([u(0.13, 0.15, 1.3, 8), '#3b3d40', 0, 0.7, 0.5, 0.55], [u(0.4, 0.45, 0.08, 9), '#3b3d40', 0, 0.06, 0.2], [A.boule(0.25, 1), C, 0, 1.72, -0.7], [b(0.5, 0.3, 0.4), '#5b4a2e', 0.8, 0.16, -0.2]); }
    else { homme(0); P.push([A.boule(0.25, 1), camp ? '#5a626b' : '#55632f', 0, 1.7, 0], [b(0.4, 0.42, 0.2), camp ? '#4c4338' : '#8a7a4c', 0, 1.15, -0.27], [b(0.07, 0.09, 1.0), '#4a3522', 0.2, 1.22, 0.4]); }
    return A.fusion(P);
  }

  function vue(s, canvas) {
    const { r, E, N } = s, K = r.terrain === 2 ? { brume: '#dfe0d2', haut: '#5b93c4', herbe: ['#8d9a52', '#a3a35d'] } : { brume: '#d6e4e6', haut: '#4f97d3', herbe: ['#6f9447', '#87a552'] };
    const V = A.scene(canvas, { ...K, soleil: [0.45, 0.62, -0.6], loin: 900, pres: 190, sol: '#6b7a45', ombre: 120, finesse: 0.5, particules: 1100, air: { densite: 0.0008, expo: 0.72, chaud: 0.7, soleil: 2.8 } }), S = V.scene, R = A.hasard(4), B = A.bruit(8), o = new THREE.Object3D(), c = new THREE.Color();
    const geo = new THREE.PlaneGeometry(900, 900, 90, 90); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, C = [], ca = new THREE.Color(K.herbe[0]), cb = new THREE.Color(K.herbe[1]);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), l = Math.max(0, Math.hypot(x, z) - 215); p.setY(i, s.sol(x, z) + Math.min(46, l * 0.16) * (0.75 + B(x / 80, z / 80) * 0.5)); c.copy(ca).lerp(cb, B(x / 38, z / 38) * 0.5 + 0.5); if (Math.abs(x - 40 * B(z / 90, 2)) < 6) c.lerp(new THREE.Color('#b79a68'), 0.6); C.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals(); const terre = new THREE.Mesh(geo, A.matiere(V.belle ? { detail: 'grain', rugueux: 0.95 } : { flatShading: true })); terre.receiveShadow = true; S.add(terre);
    const ga = A.fusion([[A.tube(0.4, 0.6, 3, 6), '#5b4433', 0, 1.5], [A.boule(3, 1), '#4f7c3c', 0, 5], [A.boule(2.1, 1), '#5d8a45', 1.6, 4, 0.8], [A.boule(1.9, 1), '#46703a', -1.5, 4.2, -0.6]]), arb = new THREE.InstancedMesh(ga, A.matiere({ flatShading: true }), 320); arb.frustumCulled = false; { let k = 0; const H = (x, z) => s.sol(x, z) + Math.min(46, Math.max(0, Math.hypot(x, z) - 215) * 0.16) * (0.75 + B(x / 80, z / 80) * 0.5); while (k < 320) { const a = R() * 6.283, d = 190 + R() * 170, x = Math.cos(a) * d, z = Math.sin(a) * d; o.position.set(x, H(x, z) - 0.4, z); o.rotation.set(0, R() * 6, 0); o.scale.setScalar(0.8 + R() * 1.1); o.updateMatrix(); arb.setMatrixAt(k++, o.matrix); } } S.add(arb);
    const mail = [], idx = new Int32Array(N); for (let c2 = 0; c2 < 2; c2++) for (let t = 0; t < 3; t++) { const n = s.armees[c2][t]; if (!n) { mail.push(null); continue; } const m = new THREE.InstancedMesh(figurine(r.epoque, t, c2), A.matiere(), n); m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); S.add(m); mail.push(m); } { const n = new Int32Array(6); for (let k = 0; k < N; k++) idx[k] = n[s.camp[k] * 3 + s.type[k]]++; }
    // Un drapeau par régiment : on lit la bataille de loin.
    const drap = [0, 1].map((c2) => { const n = s.regs.filter((g) => g.camp === c2).length, m = new THREE.InstancedMesh(A.fusion([[A.tube(0.06, 0.06, 5, 5), '#4a3522', 0, 2.5], [A.boite(0.06, 1.1, 1.7), E.camps[c2], 0, 4.4, -0.88], [A.boite(0.08, 0.36, 1.7), '#ffffff', 0, 4.4, -0.88]]), A.matiere(), Math.max(1, n)); m.frustumCulled = false; S.add(m); return m; });
    const NT = 700, trait = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 1), new THREE.MeshBasicMaterial({ color: r.epoque === 0 ? '#3a2a1c' : '#ffe9a0' }), NT); trait.frustumCulled = false; S.add(trait);
    const boulet = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 1), new THREE.MeshLambertMaterial({ color: '#1c1c1e' }), 80); boulet.frustumCulled = false; S.add(boulet);
    let az = 0.55, el = V.W < V.H ? 0.62 : 0.42, dist = 0, libre = 0, fx = 0, fz = 0, sec = 0, msg = null, tm = 0, couche = new Uint8Array(N), pret = false; const M = o.matrix;
    return Object.assign(V, {
      glisse(dx, dy) { az -= dx * 0.006; el = borne(el + dy * 0.004, 0.12, 1.35); libre = 8; }, zoom(k) { dist = borne(dist * k, 22, 330); libre = 8; },
      maj(dt, al) {
        tm -= dt; let sons = 0;
        for (const [k, a, b, e] of s.evts.splice(0)) {
          if (k === 'tir') { const T = E.types[s.type[a]]; if (T.poudre) { const g = T.poudre > 1, l = g ? 2.6 : 1.4, y = s.sol(s.x[a], s.z[a]) + 1.3; if (g || Math.random() < (r.epoque === 1 ? 0.7 : 0.3)) V.fumee.jette(s.x[a] + Math.sin(s.face[a]) * l, y, s.z[a] + Math.cos(s.face[a]) * l, { couleur: '#f3f0ea', de: 0.8, a: g ? 8 : 3.6, vie: r.epoque === 1 ? 2.6 : 0.9, force: g ? 0.7 : 0.42, vx: Math.sin(s.face[a]) * 3, vz: Math.cos(s.face[a]) * 3, vy: 0.5, ecart: 0.4 }); if (g || Math.random() < 0.3) V.fumee.jette(s.x[a] + Math.sin(s.face[a]) * l, y, s.z[a] + Math.cos(s.face[a]) * l, { couleur: '#ffd36b', de: g ? 3 : 1.2, a: 0.4, vie: 0.09, force: 1 }); if (sons++ < 3) g ? A.son.boum(0.16) : A.son.souffle(2200, 0.09, 0.07); } else if (sons++ < 1) A.son.souffle(3500, 0.08, 0.025); }
          else if (k === 'impact') { const y = s.sol(a, b); for (let i = 0; i < 5; i++) V.fumee.jette(a, y + 0.6, b, { couleur: i % 2 ? '#6b5238' : '#4a3b2c', de: 1.4, a: e * 1.5, vie: 1.3, force: 0.65, vy: 6, ecart: 4 }); V.fumee.jette(a, y + 1, b, { couleur: '#ffb04a', de: e * 1.1, a: 1, vie: 0.16, force: 1 }); if (e > 6) sec = Math.max(sec, 0.7); if (sons++ < 3) A.son.boum(e > 6 ? 0.4 : 0.18); }
          else if (k === 'mort') { if (sons++ < 1) A.son.souffle(900, 0.08, 0.03); if (E.types[s.type[a]].blinde) for (let i = 0; i < 7; i++) V.fumee.jette(s.x[a], s.sol(s.x[a], s.z[a]) + 1.5, s.z[a], { couleur: i % 3 ? '#25211f' : '#ff9a3c', de: 2, a: 8, vie: 2.4, force: 0.7, vy: 5, ecart: 1.5 }); }
          else if (k === 'fuite') { msg = e ? 'Un régiment ennemi fuit' : 'Un de tes régiments fuit'; tm = 2; A.son.note(e ? 440 : 330, e ? 660 : 220, 0.35, 0.09); } else if (k === 'salve') { msg = E.renfort + ' !'; tm = 1.6; A.son.note(300, 240, 0.4, 0.1, 'square'); }
        }
        let sx = 0, sz = 0, nn = 0, et = 0;
        for (let k = 0; k < N; k++) {
          const m = mail[s.camp[k] * 3 + s.type[k]], T = E.types[s.type[k]]; if (s.etat[k] === 1) { if (couche[k] === 2) continue; const u = s.t - s.mort[k]; if (u > 90) { o.position.set(0, -50, 0); o.scale.setScalar(0.001); couche[k] = 2; } else { const f = Math.min(1, u / 0.45), x = s.x[k], z = s.z[k]; o.position.set(x, s.sol(x, z) + (T.blinde ? -0.1 * f : 0.12 * f), z); o.rotation.set(T.blinde ? 0.06 : -1.5 * f * f, s.face[k], T.blinde ? 0.12 : k & 1 ? 0.3 * f : -0.3 * f, 'YXZ'); o.scale.setScalar(1); if (f >= 1) couche[k] = 2; } o.updateMatrix(); m.setMatrixAt(idx[k], M); if (T.blinde && couche[k] === 2) m.setColorAt && (m.setColorAt(idx[k], c.set('#3a3634')), m.instanceColor.needsUpdate = true); continue; }
          const x = s.px[k] + (s.x[k] - s.px[k]) * al, z = s.pz[k] + (s.z[k] - s.pz[k]) * al, vv = Math.hypot(s.x[k] - s.px[k], s.z[k] - s.pz[k]) * 30, ph = s.t * (s.type[k] === CHOC ? 11 : 9) + k * 1.7, bou = T.blinde ? 0 : Math.min(1, vv / 2) * Math.abs(Math.sin(ph)) * (s.type[k] === CHOC ? 0.28 : 0.13), cp = s.t - s.coup[k], el2 = cp < 0.3 && s.t > 0.5 ? Math.sin(cp / 0.3 * Math.PI) : 0;
          o.position.set(x + Math.sin(s.face[k]) * el2 * (T.p < 5 ? 0.4 : -0.12), s.sol(x, z) + bou, z + Math.cos(s.face[k]) * el2 * (T.p < 5 ? 0.4 : -0.12)); o.rotation.set((T.p < 5 ? 0.32 : -0.06) * el2, s.face[k], T.blinde ? 0 : Math.sin(ph) * 0.05 * Math.min(1, vv), 'YXZ'); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(idx[k], M); if (s.etat[k] === 0) { sx += x; sz += z; nn++; et += Math.abs(z) + Math.abs(x) * 0.4; }
        }
        for (const m of mail) if (m) m.instanceMatrix.needsUpdate = true;
        const nd = [0, 0]; for (const g of s.regs) { const ok = g.n > 0 && !g.fuite && g.vus; o.position.set(g.cx, ok ? s.sol(g.cx, g.cz) + 0.6 : -60, g.cz); o.rotation.set(0, g.cap + 0.5 + Math.sin(s.t * 3 + g.id) * 0.12, 0); o.scale.setScalar(1.25); o.updateMatrix(); drap[g.camp].setMatrixAt(nd[g.camp]++, M); } drap.forEach((d) => { d.instanceMatrix.needsUpdate = true; });
        let nt = 0, nb = 0; for (const f of s.tirs) { if (f.muet) continue; const u = 1 - f.t / f.vol, D = Math.hypot(f.x1 - f.x0, f.z1 - f.z0), h = f.arc ? D * 0.22 * f.arc : 0, y = (w) => s.sol(f.x0, f.z0) * (1 - w) + s.sol(f.x1, f.z1) * w + 1.4 + 4 * h * w * (1 - w), px = f.x0 + (f.x1 - f.x0) * u, pz = f.z0 + (f.z1 - f.z0) * u; o.position.set(px, y(u), pz); if (f.gros) { if (nb < 80) { o.scale.setScalar(1); o.updateMatrix(); boulet.setMatrixAt(nb++, M); } } else if (nt < NT) { const w = Math.min(1, u + 0.03); o.scale.set(1, 1, f.arc ? 1.1 : 3); o.lookAt(f.x0 + (f.x1 - f.x0) * w + 0.001, y(w), f.z0 + (f.z1 - f.z0) * w); o.updateMatrix(); trait.setMatrixAt(nt++, M); } } trait.count = nt; boulet.count = nb; trait.instanceMatrix.needsUpdate = boulet.instanceMatrix.needsUpdate = true;
        V.fumee.maj(dt); sec *= Math.exp(-4 * dt); if (nn) { const q = pret ? Math.min(1, dt * 1.2) : 1; fx += (sx / nn - fx) * q; fz += (sz / nn - fz) * q; const vise = borne(38 + et / nn * (V.W < V.H ? 1.45 : 0.78), 40, 250); libre -= dt; if (!dist) dist = vise; if (libre <= 0) { dist += (vise - dist) * Math.min(1, dt * 0.7); if (!V.calme) az += dt * 0.035; } pret = true; }
        const tr = V.calme ? 0 : sec, ce = Math.cos(el), X = fx - Math.sin(az) * ce * dist, Z = fz - Math.cos(az) * ce * dist; if (Math.abs(V.cam.fov - 48) > 0.1) { V.cam.fov = 48; V.cam.updateProjectionMatrix(); } V.cam.position.set(X + (Math.random() - 0.5) * tr, Math.max(s.sol(X, Z) + 3 + Math.max(0, Math.hypot(X, Z) - 215) * 0.2, s.sol(fx, fz) + Math.sin(el) * dist), Z + (Math.random() - 0.5) * tr); V.cam.lookAt(fx, s.sol(fx, fz) + 1.5, fz); V.dessine(fx, 0, fz);
      },
      plan(g, W, H) {
        const a = s.vivants[0] / s.depart[0], b = s.vivants[1] / s.depart[1]; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, W, 7); g.fillStyle = E.camps[0]; g.fillRect(0, 0, W / 2 * a, 7); g.fillStyle = E.camps[1]; g.fillRect(W - W / 2 * b, 0, W / 2 * b, 7); g.fillStyle = '#fff'; g.fillRect(W / 2 - 1, 0, 2, 7);
        if (tm > 0 && msg) { g.globalAlpha = Math.min(1, tm * 2); g.font = `800 ${Math.min(32, W * 0.07)}px "Saira Condensed",sans-serif`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(msg, W / 2, H * 0.24); g.fillStyle = '#fff'; g.fillText(msg, W / 2, H * 0.24); g.globalAlpha = 1; }
      },
    });
  }
  A.jeu({ id: 'bataille', nom: 'Bataille', phrase: 'Jusqu’à 2 000 soldats, tes ordres, leur moral.', pas: 1 / 30, manette: null, camera: true,
    reglages: [{ id: 'epoque', nom: 'Époque', choix: EPOQUES.map((e) => e.nom) }, { id: 'compo', nom: 'Ton armée', choix: COMPO.map((c) => c.nom) }, { id: 'forme', nom: 'Formation', choix: FORME }, { id: 'taille', nom: 'Soldats', choix: ['150', '350', '600', '1 000'], defaut: 1 }, { id: 'terrain', nom: 'Terrain', choix: TERRAIN }, { id: 'rapport', nom: 'En face', choix: ['Moins nombreux', 'Égal', 'Plus nombreux'], defaut: 1 }],
    apercu: (r, graine) => { const p = plan(r, graine); return `Tes éclaireurs annoncent en face : armée « ${COMPO[p.compo].nom} », formation « ${FORME[p.forme]} ».`; },
    boutons: (r) => [{ id: 'charge', nom: 'Charger', touche: ['1', '&'], ordre: true }, { id: 'tenir', nom: 'Tenir', touche: ['2', 'é'], ordre: true }, ...(r.epoque < 2 ? [{ id: 'flanc', nom: 'Contourner', touche: ['3', '"'], ordre: true }] : []), { id: 'repli', nom: 'Repli', touche: ['4', "'"], ordre: true }, { id: 'salve', nom: EPOQUES[r.epoque].renfort, touche: [' '], gros: true }],
    aide: 'L’infanterie arrête le choc, le choc balaie le tir, le tir use l’infanterie. Tenir protège ton infanterie et accélère tes tireurs. Glisse pour tourner la vue, pince ou molette pour zoomer. Clavier : 1 à 4, Espace.',
    cree, ia, vue });
  A.essaiBataille = { EPOQUES, COMPO };
})(globalThis.Atelier);
