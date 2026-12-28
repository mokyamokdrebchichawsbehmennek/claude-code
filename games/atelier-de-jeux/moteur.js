// Moteur commun de l'Atelier de jeux.
// La première partie (hasard, bruit, recettes) ne touche jamais au DOM : elle tourne aussi dans Node pour les essais.
// La seconde (affichage, son, commandes) n'est appelée que par la page.
(function (racine) {
  'use strict';
  const A = racine.Atelier = { jeux: {}, ordre: [] };
  const TAU = Math.PI * 2;
  A.TAU = TAU;
  A.borne = (v, a, b) => v < a ? a : v > b ? b : v;
  A.mix = (a, b, t) => a + (b - a) * t;
  A.angle = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

  // ---------- Hasard à graine : même graine, même partie ----------
  A.hasard = (graine) => {
    let a = (graine >>> 0) || 1;
    const R = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    R.entre = (x, y) => x + R() * (y - x);
    R.dans = (l) => l[Math.floor(R() * l.length)];
    return R;
  };
  // Bruit de valeurs en deux dimensions, entre -1 et 1.
  A.bruit = (graine) => {
    const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(graine | 0, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1; };
    return (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
      return A.mix(A.mix(h(i, j), h(i + 1, j), s), A.mix(h(i, j + 1), h(i + 1, j + 1), s), t);
    };
  };

  // ---------- Déclarer un jeu ----------
  // { id, nom, pas, reglages:[{id, nom, choix:[…], defaut}], cree(r, graine), ia(sim), vue(sim, V), boutons(r), manette, aide }
  A.jeu = (def) => { A.jeux[def.id] = def; A.ordre.push(def.id); };
  A.defauts = (def) => Object.fromEntries(def.reglages.map((r) => [r.id, r.defaut || 0]));

  // ---------- Recettes : une partie entière tient dans « rallye-42-1-0-1-0-1 » ----------
  A.code = (id, graine, r) => [id, graine, ...A.jeux[id].reglages.map((x) => r[x.id])].join('-');
  A.lire = (txt) => {
    const p = String(txt || '').trim().replace(/^.*#/, '').split('-'), def = Object.prototype.hasOwnProperty.call(A.jeux, p[0]) && A.jeux[p[0]];
    if (!def || !/^\d{1,9}$/.test(p[1] || '')) return null;
    const r = A.defauts(def);
    def.reglages.forEach((x, i) => { const v = p[i + 2]; if (/^\d+$/.test(v || '') && +v < x.choix.length) r[x.id] = +v; });
    return { id: def.id, graine: +p[1], r };
  };
  A.jour = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 864e5) + 1;
  A.defi = (n) => {
    const R = A.hasard(n * 7919 + 13), id = A.ordre[((n % A.ordre.length) + A.ordre.length) % A.ordre.length], def = A.jeux[id];
    const r = A.defauts(def);
    for (const x of def.reglages) if (!x.fixe) r[x.id] = Math.floor(R() * x.choix.length);
    return { id, graine: 1000 + n, r };
  };

  // Joue une partie entière sans image, avec le pilote automatique. Sert aux essais, aux temps de référence et à l'équilibrage.
  A.simule = (id, graine, r, max = 600, suivi) => {
    const def = A.jeux[id], s = def.cree(r, graine, true);
    for (let t = 0; !s.fin && t < max; t += def.pas) { s.pas(def.pas, def.ia(s)); if (suivi) suivi(s); }
    return s;
  };

  if (typeof document === 'undefined') return;

  // ==================== Affichage ====================
  const T = racine.THREE;
  // Fusionne des formes colorées en une seule : une figurine = un seul appel de dessin.
  A.fusion = (morceaux) => {
    const P = [], N = [], C = [], c = new T.Color();
    for (const [geo, couleur, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of morceaux) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)));
      const p = g.attributes.position.array, n = g.attributes.normal.array;
      c.set(couleur);
      for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(c.r, c.g, c.b); }
      g.dispose(); geo.dispose();
    }
    const o = new T.BufferGeometry();
    o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    return o;
  };
  A.boite = (x, y, z) => new T.BoxGeometry(x, y, z);
  A.tube = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n);
  A.cone = (r, h, n = 7) => new T.ConeGeometry(r, h, n);
  A.boule = (r, n = 0) => new T.IcosahedronGeometry(r, n);
  // Profil de côté (z, y) étiré en largeur : carrosseries, ailes, fuselages.
  A.profil = (pts, largeur) => {
    const s = new T.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y));
    const g = new T.ExtrudeGeometry(s, { depth: largeur, bevelEnabled: false }); g.translate(0, 0, -largeur / 2); g.rotateY(-Math.PI / 2); return g;
  };
  // Forme vue de dessus (x, z), épaisse de e.
  A.plaque = (pts, e) => {
    const s = new T.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z));
    const g = new T.ExtrudeGeometry(s, { depth: e, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, -e / 2, 0); return g;
  };
  A.matiere = (o) => new T.MeshLambertMaterial({ vertexColors: true, ...o });

  // ---------- Un maçon : il empile des faces colorées, puis rend un seul objet ----------
  const teinte = new T.Color(), t2 = new T.Color();
  A.macon = () => {
    const P = [], N = [], C = [], m = {
      face(a, b, c, d, col, bas) { // a b en bas, c d en haut, dans l'ordre inverse des aiguilles d'une montre
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        teinte.set(col); t2.set(bas || col); for (const [p, k] of [[a, t2], [b, t2], [c, teinte], [a, t2], [c, teinte], [d, teinte]]) { P.push(p[0], p[1], p[2]); N.push(nx, ny, nz); C.push(k.r, k.g, k.b); }
      },
      forme(g, x, y, z, ry = 0, e = 1, col = null, k = 1) { // copie une forme préparée par A.fusion
        const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, ca = Math.cos(ry), sa = Math.sin(ry), ex = e.length ? e[0] : e, ey = e.length ? e[1] : e, ez = e.length ? e[2] : e; if (col) teinte.set(col); else teinte.setRGB(1, 1, 1);
        for (let i = 0; i < p.length; i += 3) { const a = p[i] * ex, b = p[i + 2] * ez; P.push(x + a * ca + b * sa, y + p[i + 1] * ey, z - a * sa + b * ca); N.push(n[i] * ca + n[i + 2] * sa, n[i + 1], -n[i] * sa + n[i + 2] * ca); C.push(c[i] * teinte.r * k, c[i + 1] * teinte.g * k, c[i + 2] * teinte.b * k); }
      },
      fini(mat, o = {}) { if (!P.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const x = new T.Mesh(g, mat); Object.assign(x, o); return x; },
    }; return m;
  };

  // Particules en réserve : rien n'est créé pendant la partie, les plus vieilles sont réutilisées.
  function fumees(scene, N) {
    const pos = new Float32Array(N * 3), tei = new Float32Array(N * 4), tai = new Float32Array(N), v = new Float32Array(N * 3), age = new Float32Array(N).fill(9), vie = new Float32Array(N).fill(1), t0 = new Float32Array(N), t1 = new Float32Array(N), al = new Float32Array(N);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('teinte', new T.BufferAttribute(tei, 4)); g.setAttribute('taille', new T.BufferAttribute(tai, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ech: { value: 500 }, lin: { value: 0 }, jour: { value: 1 } },
      vertexShader: 'attribute vec4 teinte;attribute float taille;varying vec4 c;uniform float ech;void main(){c=teinte;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(taille*ech/max(1.,-p.z),260.);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec4 c;uniform float lin,jour;void main(){float d=length(gl_PointCoord-.5)*2.;float a=c.a*smoothstep(1.,.35,d);if(a<.01)discard;vec3 k=c.rgb;if(lin>.5)k=pow(k,vec3(2.2))*(k.r>.95&&k.b<.75?5.:1.1*jour);gl_FragColor=vec4(k,a);}' });
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    let k = 0; const c = new T.Color();
    return {
      m,
      jette(x, y, z, o = {}) {
        const i = k; k = (k + 1) % N; const e = o.ecart || 0, r = () => (Math.random() - 0.5) * 2;
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
        v[i * 3] = (o.vx || 0) + r() * e; v[i * 3 + 1] = (o.vy || 0) + r() * e; v[i * 3 + 2] = (o.vz || 0) + r() * e;
        c.set(o.couleur || '#ffffff'); tei[i * 4] = c.r; tei[i * 4 + 1] = c.g; tei[i * 4 + 2] = c.b;
        age[i] = 0; vie[i] = o.vie || 1; t0[i] = o.de || 1; t1[i] = o.a || 3; al[i] = o.force || 0.6;
      },
      maj(dt) {
        for (let i = 0; i < N; i++) {
          if (age[i] >= vie[i]) { if (tai[i]) { tai[i] = 0; tei[i * 4 + 3] = 0; } continue; }
          age[i] += dt; const t = Math.min(1, age[i] / vie[i]), q = Math.exp(-1.5 * dt);
          for (let j = 0; j < 3; j++) { pos[i * 3 + j] += v[i * 3 + j] * dt; v[i * 3 + j] *= q; }
          tai[i] = t0[i] + (t1[i] - t0[i]) * t; tei[i * 4 + 3] = al[i] * (1 - t);
        }
        g.attributes.position.needsUpdate = g.attributes.teinte.needsUpdate = g.attributes.taille.needsUpdate = true;
      },
    };
  }

  // Traînées continues : un ruban souple qui suit l'objet, s'élargit et s'efface. Pour les bouts d'aile, la fumée et les missiles.
  function rubans(scene, cam, u) {
    const M = 48, N = 26, P = new Float32Array(M * N * 4), pos = new Float32Array(M * N * 6), col = new Float32Array(M * N * 8), bord = new Float32Array(M * N * 2), I = [], actifs = new Map(), libres = Array.from({ length: M }, (_, i) => i), c = new T.Color();
    for (let i = 0; i < bord.length; i++) bord[i] = i % 2 ? 1 : -1; for (let s = 0; s < M; s++) for (let i = 0; i < N - 1; i++) { const a = (s * N + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('teinte', new T.BufferAttribute(col, 4)); g.setAttribute('bord', new T.BufferAttribute(bord, 1)); g.setIndex(I);
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { lin: u.lin, jour: u.jour }, vertexShader: 'attribute vec4 teinte;attribute float bord;varying vec4 c;varying float b;void main(){c=teinte;b=bord;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec4 c;varying float b;uniform float lin,jour;void main(){float a=c.a*(1.-b*b);vec3 k=c.rgb;if(lin>.5)k=pow(k,vec3(2.2))*1.1*jour;gl_FragColor=vec4(k,a);}' })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
    return {
      // À appeler à chaque image tant que l'objet laisse une trace ; la fin s'efface seule.
      suit(cle, x, y, z, o) {
        let r = actifs.get(cle); if (!r) { if (!libres.length) return; r = { s: libres.pop(), n: 0, t: 0 }; actifs.set(cle, r); } r.o = o; r.vu = true; const q = r.s * N * 4;
        if (!r.n || r.t >= (o.pas || 0.05)) { P.copyWithin(q + 4, q, q + (N - 1) * 4); if (!r.n) { P[q + 4] = x; P[q + 5] = y; P[q + 6] = z; P[q + 7] = 0; r.n = 2; } else r.n = Math.min(N, r.n + 1); r.t = 0; }
        P[q] = x; P[q + 1] = y; P[q + 2] = z; P[q + 3] = 0;
      },
      maj(dt) {
        const C = cam.position;
        for (const [cle, r] of actifs) {
          const o = r.o, q = r.s * N * 4, v = r.s * N * 6, w = r.s * N * 8; r.t += dt; for (let i = r.vu ? 1 : 0; i < r.n; i++) P[q + i * 4 + 3] += dt; while (r.n && P[q + (r.n - 1) * 4 + 3] > o.vie) r.n--; r.vu = false; c.set(o.couleur);
          for (let i = 0; i < N; i++) {
            const d = Math.max(0, r.n - 1), k = Math.min(i, d), a = q + k * 4, av = q + Math.max(0, k - 1) * 4, ap = q + Math.min(d, k + 1) * 4, tx = P[av] - P[ap], ty = P[av + 1] - P[ap + 1], tz = P[av + 2] - P[ap + 2], ex = C.x - P[a], ey = C.y - P[a + 1], ez = C.z - P[a + 2]; let nx = ty * ez - tz * ey, ny = tz * ex - tx * ez, nz = tx * ey - ty * ex; const l = Math.hypot(nx, ny, nz) || 1, f = Math.min(1, P[a + 3] / o.vie), e = i < r.n ? (o.de + (o.a - o.de) * f) / 2 / l : 0; nx *= e; ny *= e; nz *= e;
            pos[v + i * 6] = P[a] - nx; pos[v + i * 6 + 1] = P[a + 1] - ny; pos[v + i * 6 + 2] = P[a + 2] - nz; pos[v + i * 6 + 3] = P[a] + nx; pos[v + i * 6 + 4] = P[a + 1] + ny; pos[v + i * 6 + 5] = P[a + 2] + nz; const al = i < r.n ? o.force * (1 - f) * (1 - f * 0.4) : 0; for (let b = 0; b < 8; b += 4) { const y = w + i * 8 + b; col[y] = c.r; col[y + 1] = c.g; col[y + 2] = c.b; col[y + 3] = al; }
          }
          if (r.n < 2) { col.fill(0, w, w + N * 8); actifs.delete(cle); libres.push(r.s); }
        }
        g.attributes.position.needsUpdate = g.attributes.teinte.needsUpdate = true;
      },
    };
  }

  // Une « vue » par partie : scène, ciel dégradé, soleil, brume, particules.
  let rendu = null, qualite = 1, ombres = true;
  A.rendu = () => rendu;
  A.scene = (canvas, o) => {
    if (!rendu) {
      rendu = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      rendu.shadowMap.type = T.PCFShadowMap;
    }
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.3, o.loin || 1200);
    scene.fog = new T.Fog(o.brume, o.pres || 80, (o.loin || 1200) * 0.92);
    const ciel = new T.Mesh(new T.SphereGeometry((o.loin || 1200) * 0.95, 24, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { haut: { value: new T.Color(o.haut) }, bas: { value: new T.Color(o.brume) }, astre: { value: new T.Vector3(...o.soleil).normalize() }, lueur: { value: new T.Color(o.lueur || '#ffffff') } },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 d;uniform vec3 haut,bas,astre,lueur;void main(){vec3 n=normalize(d);float h=pow(clamp(n.y*1.6,0.,1.),.7);vec3 c=mix(bas,haut,h);float s=max(0.,dot(n,astre));c+=lueur*(pow(s,18.)*.35+smoothstep(.9985,.9992,s));gl_FragColor=vec4(c,1.);}' }));
    ciel.renderOrder = -10; scene.add(ciel);
    scene.add(new T.HemisphereLight(o.haut, o.sol || '#6b5a45', o.ambiance == null ? 0.88 : o.ambiance));
    const soleil = new T.DirectionalLight(o.teinte || '#fff1d8', o.force == null ? 1.1 : o.force), dir = new T.Vector3(...o.soleil).normalize(), E = o.ombre || 40;
    soleil.castShadow = ombres; soleil.shadow.mapSize.set(1024, 1024); Object.assign(soleil.shadow.camera, { left: -E, right: E, top: E, bottom: -E, near: 1, far: E * 6 }); soleil.shadow.bias = -0.002; soleil.shadow.normalBias = 0.05;
    scene.add(soleil, soleil.target); rendu.shadowMap.enabled = ombres;
    const V = { scene, cam, W: 1, H: 1, fumee: fumees(scene, o.particules || 700), calme: matchMedia('(prefers-reduced-motion: reduce)').matches,
      taille() { const r = canvas.getBoundingClientRect(); V.W = Math.max(1, r.width); V.H = Math.max(1, r.height); rendu.setPixelRatio(Math.min(2, devicePixelRatio || 1) * qualite); rendu.setSize(V.W, V.H, false); cam.aspect = V.W / V.H; cam.updateProjectionMatrix(); V.fumee.m.uniforms.ech.value = rendu.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360); },
      dessine(cx, cy, cz) { ciel.position.copy(cam.position); soleil.target.position.set(cx, cy, cz); soleil.position.set(cx, cy, cz).addScaledVector(dir, E * 3); rendu.render(scene, cam); },
      ombres(v) { soleil.castShadow = v; },
      jette() { scene.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) for (const m of [].concat(x.material)) { if (m.map) m.map.dispose(); m.dispose(); } if (x.isInstancedMesh) x.dispose(); }); if (soleil.shadow.map) soleil.shadow.map.dispose(); } };
    V.rubans = rubans(scene, cam, V.fumee.m.uniforms); return V;
  };
  // Qualité adaptative : si le téléphone peine, moins de pixels d'abord, puis plus d'ombres. Elle ne remonte pas, pour éviter le va-et-vient.
  let cumul = 0, nb = 0;
  A.mesure = (ms, V) => {
    if (ms > 250) return; cumul += ms; if (++nb < 50) return;
    const moy = cumul / nb; cumul = nb = 0; A.ips = Math.round(1000 / moy);
    if (moy > 23 && V.allege && V.allege()) return; if (moy > 23 && qualite > 0.45) { qualite *= 0.82; if (qualite < 0.75 && ombres) { ombres = false; V.ombres(false); } V.taille(); }
  };

  // ==================== Son : tout est fabriqué, aucun fichier ====================
  const son = A.son = { actif: true, ctx: null };
  let bruitBlanc, sortie, drone;
  son.reveil = () => {
    if (son.ctx) { if (son.ctx.state !== 'running') son.ctx.resume().catch(() => {}); return; }
    try {
      const c = son.ctx = new (racine.AudioContext || racine.webkitAudioContext)();
      const comp = c.createDynamicsCompressor(); sortie = c.createGain(); sortie.gain.value = son.actif ? 0.7 : 0; sortie.connect(comp).connect(c.destination);
      bruitBlanc = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = bruitBlanc.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { son.ctx = null; }
  };
  son.regle = (v) => { son.actif = v; if (sortie) sortie.gain.value = v ? 0.7 : 0; };
  son.note = (f0, f1, dur, vol = 0.15, type = 'triangle') => {
    const c = son.ctx; if (!c || !son.actif) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(sortie); o.start(t); o.stop(t + dur + 0.02);
  };
  let dernierBruit = 0;
  son.souffle = (f, dur, vol = 0.2) => {
    const c = son.ctx; if (!c || !son.actif || vol < 0.004) return; const t = c.currentTime; if (t - dernierBruit < 0.018) return; dernierBruit = t;
    const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = bruitBlanc; s.loop = true; k.type = 'lowpass'; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(Math.max(60, f * 0.15), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(k).connect(g).connect(sortie); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
  };
  son.boum = (vol = 0.4) => { son.souffle(900, 0.9, vol); son.note(110, 32, 0.6, vol * 0.8, 'sine'); };
  son.moteur = (f, vol, type = 'sawtooth') => {
    const c = son.ctx; if (!c) return;
    if (!drone) { drone = { o: c.createOscillator(), p: c.createOscillator(), k: c.createBiquadFilter(), g: c.createGain() }; drone.k.type = 'lowpass'; drone.g.gain.value = 0; drone.o.connect(drone.k); drone.p.connect(drone.k); drone.k.connect(drone.g).connect(sortie); drone.o.start(); drone.p.start(); }
    const t = c.currentTime; drone.o.type = type; drone.p.type = 'square'; drone.o.frequency.setTargetAtTime(f, t, 0.05); drone.p.frequency.setTargetAtTime(f * 0.502, t, 0.05); drone.k.frequency.setTargetAtTime(f * 5 + 150, t, 0.08); drone.g.gain.setTargetAtTime(vol, t, 0.08);
  };
  son.silence = () => { if (drone) drone.g.gain.setTargetAtTime(0, son.ctx.currentTime, 0.05); };

  // ==================== Mémoire de l'appareil (jamais indispensable) ====================
  A.garde = { lit(k, d) { try { const v = JSON.parse(localStorage.getItem('atelier-' + k)); return v == null ? d : v; } catch (e) { return d; } }, ecrit(k, v) { try { localStorage.setItem('atelier-' + k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } } };
})(typeof window !== 'undefined' ? window : globalThis);
