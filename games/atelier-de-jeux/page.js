// La page : accueil avec démonstration en direct, réglages, commandes, boucle, fin de partie.
{
  const A = Atelier, $ = (i) => document.getElementById(i), el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
  const scene = $('scene'), plan = $('plan'), g = plan.getContext('2d'), html5 = { memo: A.garde.lit('reglages', {}) };
  let id = A.garde.lit('jeu', 'rallye'), graine = 7, sim = null, V = null, mode = 'menu', reste = 0, avant = 0, defi = 0, bavard = 0; if (!A.jeux[id]) id = 'rallye';
  const reg = {}; for (const k of A.ordre) { const d = A.defauts(A.jeux[k]), m = html5.memo[k] || {}; for (const x of A.jeux[k].reglages) if (Number.isInteger(m[x.id]) && m[x.id] >= 0 && m[x.id] < x.choix.length) d[x.id] = m[x.id]; reg[k] = d; }
  const etoiles = A.garde.lit('etoiles', {}), P = A.portail || {}; if (A.portail) document.body.classList.add('portail'); if (P.couleur) document.documentElement.style.setProperty('--r', P.couleur);
  const suivante = () => { const l = A.variantes[id], i = l.findIndex(([, c]) => c === A.code(id, graine, reg[id])); return i >= 0 ? l[i + 1] : null; };
  const ent = { x: 0, y: 0, b: {} }, touches = new Set(), doigts = {}, def = () => A.jeux[id];
  let geste = null, depart = null, vuChoix = null;
  A.son.actif = A.garde.lit('son', true);

  // ---------- Parties ----------
  function monte(demo) {
    A.demo = demo; if (V) V.jette(); V = null; sim = def().cree(reg[id], graine, false); if (demo) { sim.auto = true; if (id === 'rallye') sim.t = 0; }
    try { V = def().vue(sim, scene); taille(); } catch (e) { $('info').textContent = 'Cet appareil n’affiche pas la 3D (WebGL). Essaie un autre navigateur.'; console.error(e); }
    reste = 0; bavard = 0; ent.b = {}; ent.x = ent.y = 0;
  }
  function taille() { if (!V) return; V.taille(); const d = Math.min(2, devicePixelRatio || 1); plan.width = V.W * d; plan.height = V.H * d; g.setTransform(d, 0, 0, d, 0, 0); }
  function montre(m) {
    if (m === 'jeu' && mode !== 'jeu' && P.debut) P.debut(); if (m !== 'jeu' && mode === 'jeu' && P.arret) P.arret();
    mode = m; depart = geste = null; if (m !== 'jeu') { vuChoix = null; $('choix').hidden = true; } document.body.classList.toggle('menu', m === 'menu'); $('accueil').hidden = m !== 'menu'; $('hud').hidden = m === 'menu' || m === 'fin'; $('cmd').hidden = m !== 'jeu'; $('pause').hidden = m !== 'pause'; $('fin').hidden = m !== 'fin';
    if (m !== 'jeu') { A.son.silence(); touches.clear(); for (const k in doigts) delete doigts[k]; } taille();
  }
  function lance(d = 0) { defi = d; A.son.reveil(); commandes(); monte(false); montre('jeu'); if (document.activeElement) document.activeElement.blur(); }
  function accueil() { if (defi) { defi = 0; for (const k of A.ordre) if (html5.avant && html5.avant[k]) reg[k] = html5.avant[k]; } monte(true); montre('menu'); dessineMenu(); }
  // Entre deux parties, le portail peut placer une vidéo ; le jeu repart toujours, qu'elle vienne ou non.
  let offert = false; const apres = async (f) => { const saute = offert; offert = false; if (P.pub && !saute) await P.pub('midgame'); f(); };
  function finit() {
    const f = sim.fin, cle = 'r-' + A.code(id, graine, reg[id]), av = A.garde.lit(cle, null), mieux = f.moins ? av == null || f.score < av : f.score > 0 && (av == null || f.score > av); if (mieux) A.garde.ecrit(cle, f.score);
    const c0 = A.code(id, graine, reg[id]); if (f.etoiles > (etoiles[c0] || 0)) { etoiles[c0] = f.etoiles; A.garde.ecrit('etoiles', etoiles); } const sv = f.gagne && !defi && suivante(); $('suivant').hidden = !sv; if (sv) $('suivant').textContent = 'Suivant : ' + sv[0]; const of = !f.gagne && !defi && sim.ranime && P.offre && P.offre(); offert = !!of; $('offre').hidden = !of; $('rejouer').hidden = !!of; $('rejouer').classList.toggle('go', !sv); if (f.etoiles === 3 && P.joie) P.joie();
    $('ftitre').textContent = f.titre; $('fscore').textContent = f.texte; $('fet').innerHTML = [1, 2, 3].map((i) => `<svg viewBox="0 0 24 24" class="${i <= f.etoiles ? 'o' : ''}"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>`).join(''); $('fet').setAttribute('aria-label', f.etoiles + ' étoiles sur 3');
    $('frecord').textContent = av == null ? 'Première partie sur ce tirage.' : mieux ? 'Ton record est battu.' : 'Ton record tient toujours.'; $('flignes').replaceChildren(...f.lignes.flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })])); $('finfo').textContent = '';
    f.gagne ? [523, 659, 784].forEach((n, i) => setTimeout(() => A.son.note(n, n, 0.3, 0.14), i * 130)) : A.son.note(300, 140, 0.7, 0.14); montre('fin'); setTimeout(() => mode === 'fin' && $(sv ? 'suivant' : of ? 'refuser' : 'rejouer').focus({ preventScroll: true }), 800); // le joueur appuie peut-être encore sur Espace
  }
  async function copie(txt, ou) { try { await navigator.clipboard.writeText(txt); ou.textContent = 'Copié : ' + txt; } catch (e) { ou.textContent = 'À copier : ' + txt; } }

  // ---------- Accueil ----------
  function dessineMenu() {
    const d = def(); $('jeux').replaceChildren(...A.ordre.map((k) => { const b = el('button', { type: 'button', textContent: A.jeux[k].nom }); b.setAttribute('aria-pressed', k === id); b.onclick = () => { id = k; A.garde.ecrit('jeu', k); monte(true); dessineMenu(); }; return b; }));
    $('phrase').textContent = d.phrase; $('aide').textContent = $('aide2').textContent = d.aide;
    $('variantes').replaceChildren(...A.variantes[id].map(([n, c]) => { const b = el('button', { type: 'button', textContent: n }); b.dataset.code = c; const et = etoiles[c]; if (et) { b.className = 'fait'; b.dataset.et = '★'.repeat(et); } b.onclick = () => { ouvre(c); monte(true); dessineMenu(); }; return b; }));
    $('reglages').replaceChildren(...d.reglages.map((x) => el('fieldset', {}, el('legend', { textContent: x.nom }), el('div', { className: 'opts' }, ...x.choix.map((n, i) => { const b = el('button', { type: 'button', textContent: n }); b.setAttribute('aria-pressed', reg[id][x.id] === i); b.onclick = (e) => { reg[id][x.id] = i; html5.memo[id] = reg[id]; A.garde.ecrit('reglages', html5.memo); [...e.currentTarget.parentNode.children].forEach((o, j) => o.setAttribute('aria-pressed', j === i)); maj(); }; return b; })))));
    maj(false);
  }
  function maj(refait = true) { const d = def(); $('code').value = A.code(id, graine, reg[id]); for (const b of $('variantes').children) b.setAttribute('aria-pressed', b.dataset.code === $('code').value); $('apercu').hidden = !d.apercu; if (d.apercu) $('apercu').textContent = d.apercu(reg[id], graine); if (refait) { clearTimeout(maj.t); maj.t = setTimeout(() => mode === 'menu' && monte(true), 120); } }
  function ouvre(txt) { const l = A.lire(txt); if (!l) return false; id = l.id; graine = l.graine; reg[id] = l.r; return true; }
  $('jouer').onclick = () => lance(); $('hasard').onclick = () => { graine = 1 + Math.floor(Math.random() * 99999); $('info').textContent = 'Nouveau tirage : ' + graine; maj(); };
  $('defi').onclick = () => { const n = A.jour(), d = A.defi(n); html5.avant = Object.fromEntries(A.ordre.map((k) => [k, { ...reg[k] }])); id = d.id; graine = d.graine; reg[id] = d.r; lance(n); };
  $('copier').onclick = () => copie(A.code(id, graine, reg[id]), $('info')); $('fcode').onsubmit = (e) => { e.preventDefault(); if (ouvre($('code').value)) { monte(true); dessineMenu(); $('info').textContent = 'Partie chargée.'; } else $('info').textContent = 'Ce code n’est pas reconnu. Exemple : rallye-7-0-0-0-0-0'; };
  const majImage = () => [...$('image').children].forEach((b, i) => { b.setAttribute('aria-pressed', A.image.choix === i); b.disabled = !i && !A.image.possible(); }); [...$('image').children].forEach((b, i) => { b.onclick = () => { A.image.choix = i; A.garde.ecrit('image', i); majImage(); if (!A.portail) majStyle(); monte(true); }; }); if (!A.image.possible()) A.image.choix = 1; majImage();
  const majStyle = () => $('styles').replaceChildren(...A.image.STYLES.map((n, i) => { const b = el('button', { type: 'button', textContent: n, disabled: !A.image.possible() }); b.setAttribute('aria-pressed', A.image.choix === 0 && A.image.style === i); b.onclick = () => { A.image.style = i; A.image.choix = 0; A.garde.ecrit('style', i); A.garde.ecrit('image', 0); majStyle(); majImage(); monte(true); }; return b; })); if (!A.portail) majStyle();
  $('voirIdees').onclick = () => { $('idees').hidden = false; $('idees').scrollTop = 0; $('fermer').focus({ preventScroll: true }); }; $('fermer').onclick = () => { $('idees').hidden = true; $('voirIdees').focus({ preventScroll: true }); };
  $('liste').append(...A.idees.map((x) => el('article', { className: 'idee' }, el('div', {}, el('h3', { textContent: x.nom }), el('p', { className: 'tend', textContent: x.t })), el('div', {}, el('p', { textContent: x.i }), el('p', { className: 'mur' }, el('b', { textContent: 'Pourquoi ça se partage : ' }), x.v), el('p', { className: 'mur' }, el('b', { textContent: 'Ce qu’on a déjà : ' }), x.m)))), el('p', { className: 'src' }, 'Sources : ', ...A.sources.flatMap(([n, u], i) => [i ? ' ; ' : '', el('a', { href: u, textContent: n, target: '_blank', rel: 'noopener' })]), '. Les chiffres viennent d’estimations et varient d’un cabinet à l’autre.'));

  // ---------- Commandes ----------
  const tenu = (b, k, une) => { b.onpointerdown = (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* pointeur simulé */ } doigts[k] = 1; b.classList.add('on'); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { delete doigts[k]; if (!une) b.classList.remove('on'); }; b.oncontextmenu = (e) => e.preventDefault(); return b; };
  let ordres = [], touchesVues = {};
  function commandes() {
    const d = def(), bs = d.boutons(reg[id]), C = $('cmd'); C.replaceChildren(); ordres = []; touchesVues = {};
    const bouton = (b) => { const e = tenu(el('button', { type: 'button', className: 'k' + (b.gros ? ' gros' : '') + (b.classe ? ' ' + b.classe : ''), textContent: b.nom }, ...(b.cle ? [el('small', { textContent: b.cle })] : [])), b.id, b.ordre); if (b.ordre) ordres.push([b.id, e]); touchesVues[b.id] = e; return e; };
    if (d.manette === 'x') C.append(el('div', { className: 'zone dir' }, ...[['<', 'gauche', 'Tourner à gauche', 'M15 4l-8 8 8 8'], ['>', 'droite', 'Tourner à droite', 'M9 4l8 8-8 8']].map(([, k, n, p]) => { const b = tenu(el('button', { type: 'button', className: 'k', ariaLabel: n }), k); b.innerHTML = `<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="${p}"/></svg>`; return b; })));
    if (d.manette === 'xy') { const m = el('div', { id: 'man' }, el('i')); let c = null; const bouge = (e) => { const q = m.getBoundingClientRect(), R = q.width / 2; let x = (e.clientX - q.left - R) / (R * 0.75), y = -(e.clientY - q.top - R) / (R * 0.75); const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } doigts.mx = x; doigts.my = y; m.firstChild.style.transform = `translate(${x * R * 0.55}px,${-y * R * 0.55}px)`; }; m.onpointerdown = (e) => { e.preventDefault(); c = e.pointerId; try { m.setPointerCapture(c); } catch (x) { /* pointeur simulé */ } bouge(e); }; m.onpointermove = (e) => e.pointerId === c && bouge(e); m.onpointerup = m.onpointercancel = () => { c = null; delete doigts.mx; delete doigts.my; m.firstChild.style.transform = ''; }; C.append(m); }
    C.append(el('div', { className: d.manette ? 'zone act' : 'zone ordres' }, ...bs.map(bouton)));
  }
  function entrees() {
    const t = (...k) => k.some((x) => touches.has(x)), d = def(); let x = (t('ArrowRight', 'd') ? 1 : 0) - (t('ArrowLeft', A.anglais ? 'a' : 'q', id === 'ciel' ? '' : 'a') ? 1 : 0) + (doigts.droite ? 1 : 0) - (doigts.gauche ? 1 : 0), y = (t('ArrowUp', 'z', 'w') ? 1 : 0) - (t('ArrowDown', 's') ? 1 : 0); if (doigts.mx != null) { x = doigts.mx * Math.abs(doigts.mx) ** 0.3; y = doigts.my * Math.abs(doigts.my) ** 0.3; }
    ent.x = x; ent.y = y; ent.b = {}; for (const b of d.boutons(reg[id])) ent.b[b.id] = !!doigts[b.id] || b.touche.some((k) => touches.has(k)); for (const [k, e] of ordres) e.classList.toggle('on', sim.ordre === k); return ent;
  }
  const nomTouche = (e) => e.key.length === 1 ? e.key.toLowerCase() : e.key;
  addEventListener('keydown', (e) => { if (e.target.matches && e.target.matches('input')) return; const k = nomTouche(e); if (k === 'Escape' || k === 'p') { if (!$('idees').hidden) $('fermer').click(); else if (mode === 'jeu') montre('pause'); else if (mode === 'pause') reprend(); return; } if (mode === 'jeu') { if (sim.choix && /^[1-3]$/.test(k)) geste = { k: 'choix', i: +k - 1 }; touches.add(k); if (/^Arrow|^Tab$| /.test(k)) e.preventDefault(); } });
  addEventListener('keyup', (e) => touches.delete(nomTouche(e)));
  const reprend = () => { A.son.reveil(); montre('jeu'); avant = 0; }; $('bpause').onclick = () => montre('pause'); $('reprendre').onclick = reprend; $('recommencer').onclick = $('refuser').onclick = () => lance(defi); $('rejouer').onclick = () => apres(() => lance(defi)); $('revivre').onclick = async () => { if (await P.pub('rewarded')) { sim.ranime(); reprend(); } else { $('offre').hidden = true; $('rejouer').hidden = false; $('finfo').textContent = A.anglais ? 'No video right now. Try again later.' : 'Pas de vidéo pour le moment.'; } }; $('suivant').onclick = () => { const s = suivante(); if (s) apres(() => { if (ouvre(s[1])) lance(); }); }; $('quitter').onclick = $('faccueil').onclick = accueil;
  const majSon = () => { $('son').textContent = A.son.actif ? 'Son' : 'Muet'; $('son').setAttribute('aria-pressed', A.son.actif); }; $('son').onclick = () => { A.son.regle(!A.son.actif); A.garde.ecrit('son', A.son.actif); majSon(); $('son').blur(); }; majSon();
  $('partager').onclick = () => { const f = sim.fin, c = '■'.repeat(f.etoiles) + '□'.repeat(3 - f.etoiles); copie(`${def().nom}${defi ? ', défi n° ' + defi : ''} : ${f.texte} ${c} · code ${A.code(id, graine, reg[id])}`, $('finfo')); };
  addEventListener('blur', () => { if (mode === 'jeu') montre('pause'); }); document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'jeu') montre('pause'); }); addEventListener('resize', taille); new ResizeObserver(taille).observe($('vue'));
  // Caméra libre (bataille) : glisser, pincer, molette.
  const pts = new Map(); $('vue').onpointerdown = (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); }; $('vue').onpointermove = (e) => { const p = pts.get(e.pointerId); if (!p || !V || !V.glisse) return; if (pts.size === 1) V.glisse(e.clientX - p[0], e.clientY - p[1]); else { const o = [...pts].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); V.zoom(a / Math.max(1, b)); } pts.set(e.pointerId, [e.clientX, e.clientY]); }; for (const k of ['pointerup', 'pointercancel', 'pointerleave']) $('vue').addEventListener(k, (e) => pts.delete(e.pointerId)); $('vue').addEventListener('wheel', (e) => { if (V && V.zoom) { e.preventDefault(); V.zoom(Math.exp(e.deltaY * 0.001)); } }, { passive: false });

  // ---------- Boucle : simulation à pas fixe, image à la cadence de l'écran ----------
  // Un jeu peut lire un geste sur toute la vue (def.geste) et proposer un choix entre deux manches (sim.choix).
  $('vue').addEventListener('pointerdown', (e) => { if (mode === 'jeu' && def().geste && !depart && sim.actif()) { depart = [e.pointerId, e.clientX, e.clientY]; try { $('vue').setPointerCapture(e.pointerId); } catch (x) { /* pointeur simulé */ } } });
  $('vue').addEventListener('pointermove', (e) => { if (depart && e.pointerId === depart[0]) geste = def().geste(sim, 'tire', e.clientX - depart[1], e.clientY - depart[2], V.W, V.H); });
  $('vue').addEventListener('pointerup', (e) => { if (depart && e.pointerId === depart[0]) { geste = mode === 'jeu' ? def().geste(sim, 'lache', e.clientX - depart[1], e.clientY - depart[2], V.W, V.H, V.sol && V.sol(e.clientX, e.clientY)) : null; depart = null; } }); $('vue').addEventListener('pointercancel', () => { depart = null; geste = null; });
  function choix() { const c = mode === 'jeu' && sim.choix; if (c === vuChoix) return; vuChoix = c; $('choix').hidden = !c; if (!c) return; $('ctitre').textContent = sim.titreChoix(); $('cartes').replaceChildren(...c.map((k, i) => { const f = sim.carte(k), pt = el('i'); pt.style.background = def().couleur[k]; const b = el('button', { type: 'button' }, pt, el('b', { textContent: f.nom }), el('span', { textContent: f.d })); b.onclick = () => { geste = { k: 'choix', i }; }; return b; })); }
  function hud() { choix(); if (sim.libelles) { const l = sim.libelles(); for (const k in l) if (touchesVues[k]) { touchesVues[k].classList.toggle('absent', l[k] == null); if (l[k] != null && touchesVues[k].firstChild.data !== l[k]) touchesVues[k].firstChild.data = l[k]; } } for (const k in touchesVues) touchesVues[k].classList.toggle('appel', sim.conseil === k); const l = sim.hud(), C = $('vals'); if (C.children.length !== l.length) C.replaceChildren(...l.map(() => el('div', {}, el('span'), document.createTextNode('')))); l.forEach(([n, v], i) => { const c = C.children[i]; if (c.firstChild.textContent !== n) c.firstChild.textContent = n; v = String(v); if (c.lastChild.data !== v) c.lastChild.data = v; }); }
  function image(t) {
    requestAnimationFrame(image); const ms = avant ? t - avant : 16; avant = t; if (!V || !$('idees').hidden || document.hidden) return; const dt = Math.min(0.05, ms / 1000), p = def().pas, vit = mode === 'jeu' || mode === 'menu';
    if (vit) { reste += dt * (V.lenteur ? V.lenteur() : 1); let n = 0; const e = mode === 'jeu' ? entrees() : null; if (e) { e.g = geste; geste = null; } while (reste >= p && n++ < 12) { sim.pas(p, e || def().ia(sim)); if (e) e.g = null; reste -= p; if (sim.fin) break; } if (n >= 12) reste = 0; }
    if (mode !== 'pause') { V.maj(vit ? dt : 0, Math.min(1, reste / p)); g.clearRect(0, 0, V.W, V.H); if (mode === 'jeu') V.plan(g, V.W, V.H); A.mesure(ms, V); if (mode === 'jeu' && (bavard += dt) > 0.1) { bavard = 0; hud(); } }
    if (sim.fin) { if (mode === 'jeu') finit(); else if (mode === 'menu') monte(true); }
  }
  const suitLien = () => { if (location.hash.length > 1 && ouvre(location.hash)) { if (mode !== 'menu') montre('menu'); monte(true); dessineMenu(); } }; addEventListener('hashchange', suitLien);
  if (A.portail) { const l = A.variantes[id = P.jeu]; ouvre((l.find(([, c]) => !etoiles[c]) || l[0])[1]); } else if (!(location.hash.length > 1 && ouvre(location.hash))) graine = 1 + Math.floor(Math.random() * 999);
  monte(true); dessineMenu(); montre('menu'); requestAnimationFrame(image);
  A.essai = { get sim() { return sim; }, get V() { return V; }, get mode() { return mode; }, ouvre, lance, commandes, avance: (s) => { for (let t = 0; t < s && !sim.fin; t += def().pas) sim.pas(def().pas, def().ia(sim)); } };
}
