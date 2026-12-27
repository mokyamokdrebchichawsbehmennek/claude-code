#!/usr/bin/env node
// Tous les visuels fixes du kit : node visuels.js <dossier des figurines agrandies> <dossier de sortie> [filtre]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [,, ART, SORTIE, filtre = ''] = process.argv, b64 = (f) => fs.readFileSync(f).toString('base64');
const A = Object.fromEntries(fs.readdirSync(ART).filter((f) => f.endsWith('.png')).map((f) => [f.slice(0, -4), 'data:image/png;base64,' + b64(path.join(ART, f))]));
const police = (n, f, w = '') => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${b64(path.join(__dirname, '../../site', f))})${w}}`;
const CSS = police('Lilita', 'lilita-one.woff2') + police('Nunito', 'nunito.woff2', ';font-weight:400 800') + `
*{box-sizing:border-box;margin:0}body{overflow:hidden;font-family:Nunito}
.f{position:relative;width:100vw;height:100vh;overflow:hidden;background:var(--c)}
.f.r::before{content:"";position:absolute;left:var(--rx,50%);top:var(--ry,55%);width:300vmax;height:300vmax;transform:translate(-50%,-50%);background:repeating-conic-gradient(#fff1 0 9deg,#0000 9deg 18deg)}
.f>*{position:absolute}
.t{font-family:Lilita;color:#fff;line-height:1;text-align:center;paint-order:stroke;-webkit-text-stroke:.17em #21182f;text-shadow:0 .09em 0 #21182f;white-space:pre}
.t b,.lg b{font-weight:400;color:#ffd45c}
.lg{font-family:Lilita;line-height:.84;text-align:center;paint-order:stroke;-webkit-text-stroke:.14em #21182f;text-shadow:0 .075em 0 #21182f;color:#fff;white-space:nowrap}
.lg i{display:block;font-style:normal;font-size:1.72em;color:#ffd45c;letter-spacing:.02em}
.lg.l{line-height:1}.lg.l i{display:inline;font-size:1em}
.a{filter:drop-shadow(0 .5vmin 0 #21182f55)}
.p{background:#fff6da;color:#21182f;font-weight:800;border-radius:99px;text-align:center;white-space:nowrap}
.cx{left:50%;transform:translateX(-50%)}`;
const logo = (s, st, l) => `<div class="lg ${l ? 'l' : ''}" style="font-size:${s}px;${st}"><i>RIXE</i>${l ? ' ' : ''}NATIONS</div>`;
const art = (k, h, st) => `<img class="a" src="${A[k]}" style="height:${h}px;${st}">`;
const V = '#5b32b4', J = '#ffb92e', C = '#ff5b3a', E = '#21182f', T = '#1f7a81';
const fond = (c, x, o = '') => `<div class="f r" style="--c:${c};${o}">${x}</div>`;
// Peuples : nom, couleur, accroche.
const P = [['militaires', 'Militaires', '#2f6da3', 'Un plan, un plan B\net un classeur.'], ['reptiliens', 'Reptiliens', '#a8452c', 'Ils mordent d\'abord.\nIls réfléchissent après.'], ['royaume', 'Royaume', '#a14f73', 'Lents, solides,\nà cheval sur l\'honneur.'],
  ['abysses', 'Peuple des\nabysses', '#1f7a81', 'La marée monte\ntoujours.'], ['mecanique', 'Horde\nmécanique', '#59616b', 'Des robots qui réparent\ndes robots.'], ['syndicat', 'Syndicat des\nprofondeurs', '#33713e', 'Crocodiles syndiqués.\nTout se négocie.'], ['passepartout', 'Compagnie\nPassepartout', '#8a5a28', 'Tout roule.\nRien n\'est d\'origine.']];
const foule = (h, ks, ec, bas = 0) => ks.map((k, i) => art(k, h * (k === 'syndicat' ? .6 : 1), `bottom:${bas}px;left:${50 + (i - (ks.length - 1) / 2) * ec}%;transform:translateX(-50%)`)).join('');
const F = {};
// --- Logo et icône
F['1-logo/logo-empile.png'] = [1600, 1200, `<div style="display:grid;place-items:center;height:100vh">${logo(300, 'transform:rotate(-3deg)')}</div>`, 0];
F['1-logo/logo-ligne.png'] = [2000, 420, `<div style="display:grid;place-items:center;height:100vh">${logo(230, '', 1)}</div>`, 0];
F['1-logo/icone-1024.png'] = [1024, 1024, fond(V, art('devoreur', 1560, 'left:-770px;top:-120px'), '--rx:60%;--ry:45%')];
F['1-logo/icone-512.png'] = [512, 512, fond(V, art('devoreur', 780, 'left:-385px;top:-60px'), '--rx:60%;--ry:45%')];
F['1-logo/favicon-64.png'] = [64, 64, fond(V, art('devoreur', 98, 'left:-49px;top:-8px'))];
// --- Bannières de profil (l'essentiel reste dans la zone visible sur téléphone)
F['2-profils/youtube-banniere-2560x1440.png'] = [2560, 1440, fond(V, logo(96, 'left:50%;top:50%;transform:translate(-50%,-68%) rotate(-3deg)') + `<div class="p" style="left:50%;transform:translateX(-50%);top:842px;font-size:33px;padding:9px 28px">Je simule des batailles absurdes. Tu votes.</div>` + art('devoreur', 330, 'left:512px;top:560px') + art('royaume', 330, 'right:590px;top:556px;transform:scaleX(-1)') + art('abysses', 520, 'left:6px;top:460px') + art('mecanique', 520, 'right:90px;top:460px;transform:scaleX(-1)'))];
F['2-profils/x-banniere-1500x500.png'] = [1500, 500, fond(V, logo(88, 'left:50%;top:104px;transform:translateX(-50%) rotate(-3deg)') + `<div class="p cx" style="top:352px;font-size:30px;padding:8px 26px">Batailles absurdes. Tu votes.</div>` + art('devoreur', 330, 'left:110px;top:84px') + art('royaume', 310, 'right:290px;top:94px;transform:scaleX(-1)') + art('mecanique', 310, 'right:16px;top:104px;transform:scaleX(-1)'))];
F['2-profils/facebook-couverture-1640x624.png'] = [1640, 624, fond(V, logo(112, 'left:50%;top:120px;transform:translateX(-50%) rotate(-3deg)') + `<div class="p cx" style="top:430px;font-size:34px;padding:9px 30px">Batailles absurdes. Tu votes.</div>` + art('devoreur', 400, 'left:56px;top:120px') + art('royaume', 390, 'right:300px;top:120px;transform:scaleX(-1)') + art('mecanique', 390, 'right:-10px;top:126px;transform:scaleX(-1)'))];
F['2-profils/discord-banniere-960x540.png'] = [960, 540, fond(V, logo(92, 'left:50%;top:70px;transform:translateX(-50%) rotate(-3deg)') + foule(230, ['reptiliens', 'royaume', 'mecanique', 'abysses'], 24, -6))];
F['2-profils/itch-couverture-630x500.png'] = [630, 500, fond(V, `<div class="t cx" style="top:20px;font-size:68px;width:620px">100 chevaliers.\n<b>1 monstre.</b></div>` + art('devoreur', 290, 'left:14px;bottom:20px') + art('royaume', 220, 'right:-6px;bottom:24px;transform:scaleX(-1)') + art('royaume', 190, 'right:104px;bottom:70px;transform:scaleX(-1);z-index:-0') )];
F['2-profils/itch-banniere-960x300.png'] = [960, 300, fond(V, logo(80, 'left:50%;top:62px;transform:translateX(-50%) rotate(-3deg)') + art('devoreur', 230, 'left:20px;top:46px') + art('abysses', 230, 'right:20px;top:50px;transform:scaleX(-1)'))];
// --- Couvertures des dix shorts : titre dans le carré central, visible dans la grille
const couv = (n, c, titre, corps, s = 150) => { F[`3-couvertures/${n}.jpg`] = [1080, 1920, fond(c, `<div class="t cx" style="top:470px;width:1040px;font-size:${s}px">${titre}</div>` + corps + logo(66, 'left:50%;transform:translateX(-50%);bottom:250px', 1))]; };
const duo = (a, ha, b, hb) => art(a, ha, `left:30px;bottom:400px`) + art(b, hb, `right:20px;bottom:400px;transform:scaleX(-1)`);
couv('01-devoreur-100-chevaliers', V, '<b>100</b> contre <b>1</b>', art('devoreur', 640, 'left:-20px;bottom:410px') + art('royaume', 420, 'right:0;bottom:400px;transform:scaleX(-1)'), 190);
couv('02-combien-d-archers', '#33713e', 'Combien\nd\'<b>archers</b> ?', duo('royaume', 640, 'archer', 540), 190);
couv('03-les-7-geants', '#b8862c', '7 géants.\n<b>1 survivant.</b>', art('mecanique', 520, 'left:50%;transform:translateX(-50%);bottom:470px') + art('crabe', 400, 'left:-30px;bottom:400px') + art('passepartout', 420, 'right:-20px;bottom:400px;transform:scaleX(-1)'), 170);
couv('04-kamikazes-contre-titans', '#8a3a22', '<b>74</b> contre <b>3</b>', duo('kamikaze', 470, 'titan', 620), 200);
couv('05-guerre-des-sept-match-1', C, 'Royaume ou\nReptiliens ?', duo('royaume', 640, 'reptiliens', 600), 165);
couv('06-guerre-des-sept-match-2', '#59616b', 'Robots ou\ncrocodiles ?', art('mecanique', 620, 'left:0;bottom:400px') + art('syndicat', 330, 'right:-60px;bottom:400px;transform:scaleX(-1)'), 175);
couv('07-mets-pause', T, 'Mets\n<b>pause</b>', art('passepartout', 560, 'left:50%;transform:translateX(-50%);bottom:400px'), 260);
couv('08-une-ville-en-20-secondes', '#a86a1e', 'Une ville en\n<b>20 secondes</b>', art('ville', 700, 'left:50%;transform:translateX(-50%);bottom:400px'), 160);
couv('09-un-seul-bon-choix', '#2f6da3', 'Un <b>seul</b>\nbon choix', art('saurien', 640, 'left:50%;transform:translateX(-50%);bottom:400px'), 190);
couv('10-le-roi-est-encercle', '#7a2f4c', 'Encerclé\npar <b>16 raptors</b>', art('commandant', 620, 'left:50%;transform:translateX(-50%);bottom:420px') + art('reptiliens', 380, 'left:-60px;bottom:380px') + art('reptiliens', 380, 'right:-60px;bottom:380px;transform:scaleX(-1)'), 150);
// --- Publications 1080 × 1350
const post = (n, c, x, o) => { F[`4-publications/${n}.png`] = [1080, 1350, fond(c, x, o)]; };
post('annonce-jour-j', V, `<div class="t cx" style="top:90px;width:1000px;font-size:150px">C'est <b>en ligne.</b></div>` + logo(120, 'left:50%;top:300px;transform:translateX(-50%) rotate(-3deg)') + foule(350, ['reptiliens', 'royaume', 'mecanique', 'abysses'], 23, 210) + `<div class="p cx" style="bottom:70px;font-size:44px;padding:14px 44px">Gratuit, dans ton navigateur</div>`);
post('carrousel-0-quel-peuple', C, `<div class="t cx" style="top:120px;width:1000px;font-size:190px">Quel\n<b>peuple</b>\nes-tu ?</div>` + foule(400, ['royaume', 'mecanique', 'abysses'], 32, 170) + `<div class="p cx" style="bottom:70px;font-size:42px;padding:12px 40px">Fais défiler et choisis ton camp</div>`);
P.forEach(([k, nom, c, x], i) => post(`carrousel-${i + 1}-${k}`, c, `<div class="t cx" style="top:90px;width:1020px;font-size:${nom.includes('\n') ? 140 : 170}px"><b>${nom}</b></div>` + art(k, k === 'syndicat' ? 500 : 640, `left:50%;transform:translateX(-50%);bottom:${k === 'syndicat' ? 380 : 330}px`) + `<div class="t cx" style="bottom:90px;width:1000px;font-size:74px">${x}</div>`));
post('carrousel-8-et-toi', V, `<div class="t cx" style="top:150px;width:1000px;font-size:136px">Écris ton\n<b>peuple</b>\nen commentaire</div>` + art('devoreur', 480, 'left:50%;transform:translateX(-50%);bottom:190px') + logo(58, 'left:50%;transform:translateX(-50%);bottom:70px', 1));
const camp = (k, n, y, x) => `<div style="left:${x}px;top:${y}px;width:322px;height:112px;background:#fff6da;border-radius:20px;font:800 31px/1.05 Nunito;color:#21182f;display:flex;align-items:center;gap:12px;padding:8px 14px;box-shadow:0 6px 0 #21182f44">${k ? `<img src="${A[k]}" style="width:84px;height:88px;object-fit:contain">` : '<b style="font:400 72px/1 Lilita;width:84px;text-align:center;color:#ff5b3a">?</b>'}<span>${n}</span></div>`;
const trait = (d) => `<path d="${d}" fill="none" stroke="#21182f" stroke-width="8" stroke-linejoin="round"/>`;
const etape = (t, x) => `<div class="t" style="left:${x}px;top:318px;width:322px;font-size:44px">${t}</div>`;
post('tableau-du-tournoi', C, `<div class="t cx" style="top:60px;width:1000px;font-size:112px">La Guerre\ndes <b>Sept</b></div><svg viewBox="0 0 1080 1350" style="inset:0">${[[440, 562, 596], [690, 812, 720], [940, 1062, 970]].map(([a, b, c]) => trait(`M340 ${a}H365V${b}H340M365 ${(a + b) / 2}V${c}H400`)).join('')}${trait('M700 596H725V720H700M725 658V814H760')}${trait('M700 970H725V1094H700M725 1032V814')}</svg>` + etape('Matchs', 24) + etape('Demies', 379) + etape('Finale', 734) +
  camp('royaume', 'Royaume', 384, 24) + camp('reptiliens', 'Reptiliens', 506, 24) + camp('mecanique', 'Horde mécanique', 634, 24) + camp('syndicat', 'Syndicat', 756, 24) + camp('abysses', 'Abysses', 884, 24) + camp('passepartout', 'Passepartout', 1006, 24) +
  camp('', 'Vainqueur 1', 540, 379) + camp('', 'Vainqueur 2', 664, 379) + camp('', 'Vainqueur 3', 914, 379) + camp('militaires', 'Militaires', 1038, 379) + camp('', 'Le grand gagnant', 758, 734) + `<div class="p cx" style="bottom:56px;font-size:40px;padding:12px 40px">Tu votes, le plus soutenu reçoit un renfort</div>`);
post('defi-arene', '#33713e', `<div class="t cx" style="top:90px;width:1000px;font-size:150px">Même prix.\n<b>Qui gagne ?</b></div>` + duo('royaume', 560, 'saurien', 540).replace(/bottom:400px/g, 'bottom:330px') + `<div class="t cx" style="bottom:200px;width:1000px;font-size:62px">4 chevaliers ou 12 sauriens</div><div class="p cx" style="bottom:70px;font-size:42px;padding:12px 40px">Vérifie dans l'Arène, c'est gratuit</div>`);
// --- Stories 1080 × 1920, avec une place libre pour l'autocollant (lien, sondage)
const story = (n, c, x) => { F[`5-stories/${n}.png`] = [1080, 1920, fond(c, x)]; };
story('veille', E, `<div class="t cx" style="top:330px;width:1000px;font-size:230px">Demain.</div>` + art('devoreur', 700, 'left:50%;transform:translateX(-50%);bottom:560px;filter:brightness(.12)') + logo(120, 'left:50%;bottom:300px;transform:translateX(-50%) rotate(-3deg)'));
story('jour-j-lien', V, `<div class="t cx" style="top:280px;width:1000px;font-size:170px">C'est <b>en ligne</b></div>` + logo(150, 'left:50%;top:500px;transform:translateX(-50%) rotate(-3deg)') + foule(430, ['reptiliens', 'royaume', 'abysses'], 32, 640));
story('sondage-match', C, `<div class="t cx" style="top:280px;width:1000px;font-size:180px">Tu paries\nsur <b>qui ?</b></div>` + duo('royaume', 620, 'reptiliens', 580).replace(/bottom:400px/g, 'bottom:620px') + `<div class="t cx" style="top:1000px;font-size:170px">VS</div>`);
story('ton-peuple', T, `<div class="t cx" style="top:280px;width:1000px;font-size:170px">Mon <b>peuple</b>,\nc'est lui</div><div class="cx" style="top:720px;width:760px;height:760px;border:14px dashed #fff8;border-radius:60px"></div>`);
// --- Miniature de la bande-annonce
F['6-bande-annonce/miniature-1280x720.jpg'] = [1280, 720, fond(V, `<div class="t" style="left:40px;top:60px;font-size:150px;text-align:left">100\ncontre <b>1</b></div>` + art('devoreur', 640, 'right:-30px;bottom:10px;transform:scaleX(-1)') + art('royaume', 330, 'left:60px;bottom:10px') + art('royaume', 290, 'left:260px;bottom:30px'))];
// --- Programme partenaires
post('defi-du-jour', E, `<div class="t cx" style="top:80px;width:1000px;font-size:150px">Le défi\ndu <b>jour</b></div>` + foule(330, ['mecanique', 'crabe', 'reptiliens'], 31, 560) + `<div class="cx" style="bottom:200px;width:820px;background:#fff6da;border-radius:36px;padding:30px;text-align:center;font:800 42px/1.35 Nunito;color:#21182f">Une armée, trois essais.<br>Qui la bat pour le moins cher ?<div style="font-size:74px;letter-spacing:10px;margin-top:8px">🟥🟩⬛ ⭐⭐</div></div><div class="p cx" style="bottom:70px;font-size:42px;padding:12px 40px">Le même pour tout le monde, chaque jour</div>`);
const part = (n, c, x, o) => { F[`10-partenaires/${n}.png`] = [1080, 1350, fond(c, x, o)]; };
part('0-sept-capitaines', V, `<div class="t cx" style="top:80px;width:1000px;font-size:134px">Sept peuples\ncherchent leur\n<b>capitaine</b></div>` + foule(330, ['reptiliens', 'royaume', 'mecanique', 'abysses'], 23, 300) + `<div class="t cx" style="bottom:160px;width:1000px;font-size:62px">Ton code, ta bannière,\n25 % sur chaque vente</div><div class="p cx" style="bottom:56px;font-size:40px;padding:12px 40px">Candidature en commentaire</div>`);
P.forEach(([k, nom, c], i) => part(`${i + 1}-capitaine-${k}`, c, `<div class="t cx" style="top:80px;width:1020px;font-size:84px">Capitaine recherché</div><div class="t cx" style="top:190px;width:1020px;font-size:${nom.includes('\n') ? 124 : 160}px"><b>${nom}</b></div>` + art(k, k === 'syndicat' ? 480 : 600, `left:50%;transform:translateX(-50%);bottom:${k === 'syndicat' ? 330 : 290}px`) + `<div class="t cx" style="bottom:160px;width:1000px;font-size:62px">Une seule place, un mois</div><div class="p cx" style="bottom:56px;font-size:40px;padding:12px 40px">Tague la personne qu'il nous faut</div>`));
// Visuels au nom de chaque partenaire inscrit dans site/reglages.js, plus un modèle.
const vm = require('vm'), bac = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../site/reglages.js'), 'utf8'), bac); const net = (t) => String(t).replace(/[&<>"]/g, '');
for (const [code, f] of [['TONCODE', { nom: 'Ton nom', peuple: 'royaume' }], ...Object.entries(bac.window.REGLAGES.partenaires || {})]) {
  const k = P.some((x) => x[0] === f.peuple) ? f.peuple : 'royaume', q = P.find((x) => x[0] === k), rem = (bac.window.REGLAGES.boutique || {}).remise || 20;
  F[`10-partenaires/codes/${net(code)}-story.png`] = [1080, 1920, fond(q[2], `<div class="t cx" style="top:260px;width:1000px;font-size:84px">${net(f.nom)}\nmène le camp</div><div class="t cx" style="top:460px;width:1040px;font-size:${q[1].includes('\n') ? 124 : 160}px"><b>${q[1]}</b></div>` + art(k, k === 'syndicat' ? 460 : 600, `left:50%;transform:translateX(-50%);bottom:640px`) + `<div class="cx" style="bottom:380px;background:#fff6da;color:#21182f;border:10px dashed ${q[2]};border-radius:36px;padding:14px 60px;font:120px/1.1 Lilita;text-align:center;white-space:nowrap">${net(code)}</div><div class="t cx" style="bottom:290px;width:1000px;font-size:54px">−${rem} % sur le Pack Fondateur</div><div class="p" style="right:40px;top:180px;font-size:30px;padding:8px 24px">Publicité</div>`)];
}
// --- Fonds d'écran du Pack Fondateur (l'horloge du téléphone reste lisible en haut)
for (const [k, c, h] of [...P.map((x) => [x[0], x[2], x[0] === 'syndicat' ? 620 : 1080]), ['devoreur', V, 900]]) F[`pack/fonds-d-ecran/${k}.jpg`] = [1290, 2796, fond(c, `<div style="inset:0;background:linear-gradient(#0000 40%,#21182f99)"></div>` + art(k, h, 'left:50%;transform:translateX(-50%);bottom:640px') + logo(70, 'left:50%;transform:translateX(-50%);bottom:330px', 1), '--ry:58%')];
(async () => {
  const nav = await chromium.launch();
  for (const [f, [w, h, html, opaque]] of Object.entries(F)) {
    if (!f.includes(filtre)) continue;
    const p = await nav.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<style>${CSS}</style>${html}`); await p.evaluate(() => Promise.all([document.fonts.load('40px Lilita'), document.fonts.load('800 40px Nunito'), ...[...document.images].map((i) => i.decode())]));
    const o = path.join(SORTIE, f); fs.mkdirSync(path.dirname(o), { recursive: true });
    await p.screenshot(f.endsWith('.jpg') ? { path: o, type: 'jpeg', quality: 90 } : { path: o, omitBackground: opaque === 0 }); await p.close();
  }
  await nav.close(); console.log(Object.keys(F).length, 'visuels');
})();
