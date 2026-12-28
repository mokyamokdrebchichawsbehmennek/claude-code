// Image « cinéma » : ciel par diffusion de la lumière, matières physiques, mer, nuages en volume, flou de mouvement, étalonnage.
// Elle remplace A.scene et A.matiere quand l'appareil le permet (WebGL 2) et que le joueur n'a pas choisi « Légère ».
// La simulation n'en sait rien : mêmes règles et mêmes codes dans les deux images.
(function (A) {
  'use strict';
  if (typeof document === 'undefined') return;
  const T = THREE, I = A.image = { choix: A.garde.lit('image', 0) }; // 0 : cinéma, 1 : légère
  let webgl2 = null;
  I.possible = () => { if (webgl2 === null) { try { const g = document.createElement('canvas').getContext('webgl2'); webgl2 = !!(g && g.getExtension('EXT_color_buffer_float') || g && g.getExtension('EXT_color_buffer_half_float')); if (g && g.getExtension('WEBGL_lose_context')) g.getExtension('WEBGL_lose_context').loseContext(); } catch (e) { webgl2 = false; } } return webgl2; };
  I.belle = () => I.choix === 0 && I.possible();

  // ---------- 1. Atmosphère : diffusion de Rayleigh et de Mie, calculée une fois puis gardée dans une petite texture ----------
  const LX = 128, LY = 64, RT = 6360e3, RA = 6420e3, BR = [5.8e-6, 13.5e-6, 33.1e-6];
  const sortie = (y, mu, R) => { const b = y * mu, c = y * y - R * R, d = b * b - c; return d < 0 ? -1 : -b + Math.sqrt(d); };
  function profondeur(px, py, pz, d, n) { const y = Math.hypot(px, py, pz), L = sortie(y, (px * d[0] + py * d[1] + pz * d[2]) / y, RA), p = L / n; let r = 0, m = 0; for (let i = 0; i < n; i++) { const t = (i + 0.5) * p, h = Math.max(0, Math.hypot(px + d[0] * t, py + d[1] * t, pz + d[2] * t) - RT); r += Math.exp(-h / 8000) * p; m += Math.exp(-h / 1200) * p; } return [r, m]; }
  function cuisson(s, brume, force, voile, gamme) {
    const BM = 21e-6 * brume, o = new Uint16Array(LX * LY * 4), g = 0.76, H = T.DataUtils.toHalfFloat, vers = new T.Vector3(...s).normalize(), S = [vers.x, vers.y, vers.z];
    for (let j = 0; j < LY; j++) for (let i = 0; i < LX; i++) {
      const el = Math.pow(j / (LY - 1), 2) * Math.PI / 2 + 0.004, az = ((i + 0.5) / LX - 0.5) * Math.PI * 2, d = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], y0 = RT + 300, L = sortie(y0, d[1], RA), N = 14, p = L / N, mu = d[0] * S[0] + d[1] * S[1] + d[2] * S[2]; let or = 0, om = 0; const R = [0, 0, 0], M = [0, 0, 0];
      for (let k = 0; k < N; k++) { const t = (k + 0.5) * p, x = d[0] * t, y = y0 + d[1] * t, z = d[2] * t, h = Math.max(0, Math.hypot(x, y, z) - RT), r = Math.exp(-h / 8000) * p, m = Math.exp(-h / 1200) * p, [lr, lm] = profondeur(x, y, z, S, 5); or += r; om += m; for (let c = 0; c < 3; c++) { const a = Math.exp(-(BR[c] * (or - r / 2 + lr) + BM * 1.1 * (om - m / 2 + lm))); R[c] += a * r; M[c] += a * m; } }
      const pr = 3 / (16 * Math.PI) * (1 + mu * mu), pm = 3 / (8 * Math.PI) * ((1 - g * g) * (1 + mu * mu)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * mu, 1.5)), q = (j * LX + i) * 4, C = [0, 1, 2].map((c) => 20 * (R[c] * BR[c] * pr + M[c] * BM * pm)), gr = (C[0] + C[1] + C[2]) / 3;
      for (let c = 0; c < 3; c++) o[q + c] = H(Math.min(60, (C[c] + (gr * [0.86, 0.97, 1.08][c] - C[c]) * voile) * force * gamme[c])); o[q + 3] = H(1);
    }
    const t = new T.DataTexture(o, LX, LY, T.RGBAFormat, T.HalfFloatType); t.wrapS = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
    const [r, m] = profondeur(0, RT + 300, 0, S, 24); return { t, vers, soleil: BR.map((b) => Math.exp(-(b * r + BM * 1.1 * m))) };
  }
  const GL_CIEL = 'uniform sampler2D tCiel;uniform vec3 astre;uniform vec3 feu;uniform float voileAir;vec3 cielDe(vec3 d){float v=sqrt(clamp(asin(clamp(d.y,0.,1.))/1.5708,0.,1.));return texture2D(tCiel,vec2(atan(d.x,d.z)/6.2831853+.5,v*(63./64.)+.5/64.)).rgb;}vec3 air(vec3 c,vec3 p){vec3 e=p-cameraPosition;float l=length(e);e/=l;float f=1.-exp(-pow(l*voileAir,1.35));return mix(c,cielDe(normalize(vec3(e.x,max(e.y,0.)+.015,e.z))),f);}';
  const GL_BRUIT = 'float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float b3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
  const U = { tCiel: { value: null }, astre: { value: new T.Vector3() }, feu: { value: new T.Vector3() }, voileAir: { value: 0.0003 }, temps: { value: 0 }, climat: { value: 0 } }; I.climat = (v) => { U.climat.value = v; };

  // ---------- 2. Matières physiques : métal usé, roche, neige, grain du sol ----------
  const DETAIL = {
    metal: { c: 'vec3 q=vPosL;float sal=b3(q*vec3(2.2,2.2,.6))*.6+b3(q*vec3(9.,9.,2.))*.4;vec2 pl=abs(fract(q.zx*vec2(.62,.8)+.31)-.5);float joint=1.-smoothstep(0.,.022,min(pl.x,pl.y));diffuseColor.rgb*=(.74+.42*sal)*(1.-.45*joint);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55),smoothstep(.72,.85,sal)*.35);', r: 'roughnessFactor=clamp(roughnessFactor+(b3(vPosL*vec3(3.,3.,.8))-.5)*.35,.12,1.);', n: '' },
    grain: { c: 'float gr=b3(vPosM*1.7)*.5+b3(vPosM*.31)*.5;diffuseColor.rgb*=.72+.56*gr;', r: '', n: 'float ec=1.-smoothstep(20.,120.,length(vPosM-cameraPosition));vec3 gp=vPosM*2.6;float g0=b3(gp);normal=normalize(normal-(viewMatrix*vec4(b3(gp+vec3(.35,0,0))-g0,0.,b3(gp+vec3(0,0,.35))-g0,0.)).xyz*.6*ec);' },
    relief: { c: `vec3 nm=normalize(vNorM);float n1=b3(vPosM*.021)*.6+b3(vPosM*.073)*.4,n2=b3(vPosM*.31),pe=1.-nm.y,al=vPosM.y;float strate=b3(vec3(vPosM.x*.01,al*.16,vPosM.z*.01));
vec3 roche=mix(vec3(.17,.145,.125),vec3(.36,.32,.28),strate*.65+n2*.35),herbe=mix(vec3(.045,.085,.022),vec3(.13,.15,.045),n1),sable=vec3(.52,.43,.28),neige=vec3(.86,.9,.96);
if(climat>1.5){herbe=mix(vec3(.40,.17,.07),vec3(.50,.25,.11),n1);float bande=b3(vec3(vPosM.x*.004,al*.09,vPosM.z*.004));roche=mix(vec3(.22,.06,.03),vec3(.54,.22,.10),bande*.8+n2*.2);sable=herbe;}else if(climat>.5){herbe=mix(vec3(.05,.075,.04),vec3(.16,.16,.09),n1);sable=vec3(.2,.19,.17);}
float bn=climat>1.5?9000.:climat>.5?70.:215.;vec3 cc=mix(herbe,roche,smoothstep(.17,.34,pe+(n1-.5)*.16+smoothstep(150.,260.,al)*.12));cc=mix(sable,cc,smoothstep(3.,11.,al+n1*6.-3.));float nei=smoothstep(bn,bn+60.,al+(n1-.5)*90.)*(1.-smoothstep(.3,.5,pe));cc=mix(cc,neige,nei);cc*=.8+.4*n2;diffuseColor.rgb=cc;`, r: 'roughnessFactor=mix(.95,.55,nei);', n: 'float ec=1.-smoothstep(200.,1500.,length(vPosM-cameraPosition));vec3 gp=vPosM*.11;float g0=b3(gp)+.5*b3(gp*2.7);normal=normalize(normal-(viewMatrix*vec4(b3(gp+vec3(.3,0,0))+.5*b3((gp+vec3(.3,0,0))*2.7)-g0,0.,b3(gp+vec3(0,0,.3))+.5*b3((gp+vec3(0,0,.3))*2.7)-g0,0.)).xyz*1.3*ec*(1.-.6*nei));' },
  };
  const simple = A.matiere;
  A.matiere = (o = {}) => {
    const { detail, metal, rugueux, ...reste } = o; if (!I.belle()) return simple(reste);
    const m = new T.MeshStandardMaterial({ vertexColors: true, metalness: metal || 0, roughness: rugueux == null ? 0.82 : rugueux, ...reste }), D = DETAIL[detail];
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'varying vec3 vPosM,vPosL,vNorM;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wA=vec4(transformed,1.);vec3 nA=objectNormal;\n#ifdef USE_INSTANCING\nwA=instanceMatrix*wA;nA=mat3(instanceMatrix)*nA;\n#endif\nvPosM=(modelMatrix*wA).xyz;vPosL=position;vNorM=mat3(modelMatrix)*nA;');
      s.fragmentShader = 'varying vec3 vPosM,vPosL,vNorM;\n' + GL_CIEL + GL_BRUIT + 'uniform float climat;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=pow(max(diffuseColor.rgb,0.),vec3(2.2));' + (D ? D.c : '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (D ? D.r : '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (D ? D.n : '')).replace('#include <fog_fragment>', 'gl_FragColor.rgb=air(gl_FragColor.rgb,vPosM);');
    };
    m.customProgramCacheKey = () => 'atelier-' + (detail || ''); return m;
  };

  // ---------- 3. La mer : vagues animées, reflet du ciel selon l'angle, éclat du soleil, hauts-fonds et écume ----------
  I.mer = (hauteurs, cote, monde, teinte) => {
    const H = T.DataUtils.toHalfFloat, d = new Uint16Array(cote * cote * 4); for (let i = 0; i < cote * cote; i++) d[i * 4] = H(hauteurs[i]); const t = new T.DataTexture(d, cote, cote, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
    const m = new T.ShaderMaterial({ uniforms: { ...U, tH: { value: t }, monde: { value: monde }, fond: { value: new T.Color(teinte).convertSRGBToLinear() } }, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: GL_CIEL + GL_BRUIT + `varying vec3 p;uniform float temps,monde;uniform sampler2D tH;uniform vec3 fond;
float vague(vec2 q){float t=temps,h=0.;vec2 d=vec2(.8,.6);float f=.045,a=1.;for(int i=0;i<4;i++){vec2 w=q+vec2(b3(vec3(q*f*.6,t*.1+float(i))))*9.;h+=a*(1.-abs(sin(dot(w,d)*f+t*(.9+float(i)*.35))));f*=2.05;a*=.52;d=vec2(d.x*.36-d.y*.93,d.x*.93+d.y*.36);}return h;}
void main(){vec3 e=p-cameraPosition;float l=length(e);e/=l;float at=1./(1.+l*.0011);float s=.9+l*.004;float h=vague(p.xz);vec3 n=normalize(vec3((h-vague(p.xz+vec2(s,0.)))*.55*at,s*(1.+l*.0004),(h-vague(p.xz+vec2(0.,s)))*.55*at));
vec2 uv=p.xz/monde+.5;float hf=(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)?texture2D(tH,uv).r:-60.;float haut=smoothstep(-42.,-1.,hf);
float fr=.02+.98*pow(1.-max(dot(n,-e),0.),5.);vec3 r=reflect(e,n);r.y=abs(r.y)+.02;vec3 lum=cielDe(vec3(0.,1.,0.))*1.6+feu*.22*max(astre.y,.12);vec3 eau=mix(fond*.55,vec3(.05,.36,.36),haut*.8)*lum;
float rs=max(dot(normalize(r),astre),0.);vec3 c=mix(eau,min(cielDe(normalize(r)),vec3(4.)),fr*.92);c+=feu*(pow(rs,420.)*9.+pow(rs,60.)*.38)*(.25+fr);
float ec=smoothstep(-7.,-1.,hf+sin(temps*.9+hf*.8)*1.4)*smoothstep(.35,.7,b3(vec3(p.xz*.16,temps*.35)));float cr=smoothstep(1.72,1.95,h)*smoothstep(.45,.75,b3(vec3(p.xz*.011,temps*.03)))*at;c=mix(c,lum*.9,clamp(ec*.85+cr*.5,0.,1.));gl_FragColor=vec4(air(c,p),1.);}` });
    const g = new T.PlaneGeometry(9000, 9000); g.rotateX(-Math.PI / 2); const x = new T.Mesh(g, m); x.jette = () => t.dispose(); return x;
  };

  // ---------- 4. Nuages en volume : densité lue dans un bruit 3D, éclairée vers le soleil ----------
  let bruit3 = null;
  function volume() {
    if (bruit3) return bruit3; const N = 40, d = new Uint8Array(N * N * N), R = A.hasard(12), grilles = [3, 6, 12].map((c) => ({ c, p: Array.from({ length: c * c * c * 3 }, () => R()), v: Array.from({ length: c * c * c }, () => R()) })), M = (a, n) => ((a % n) + n) % n, li = (t) => t * t * (3 - 2 * t);
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0, k = 0.55; for (const { c, p, v } of grilles) { const X = x / N * c, Y = y / N * c, Z = z / N * c, i = X | 0, j = Y | 0, l = Z | 0; let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const q = (M(i + a, c) + M(j + b, c) * c + M(l + e, c) * c * c) * 3, u = i + a + p[q] - X, w = j + b + p[q + 1] - Y, t = l + e + p[q + 2] - Z; m = Math.min(m, u * u + w * w + t * t); } const g = (a, b, e) => v[M(a, c) + M(b, c) * c + M(e, c) * c * c], fx = li(X - i), fy = li(Y - j), fz = li(Z - l), va = A.mix(A.mix(A.mix(g(i, j, l), g(i + 1, j, l), fx), A.mix(g(i, j + 1, l), g(i + 1, j + 1, l), fx), fy), A.mix(A.mix(g(i, j, l + 1), g(i + 1, j, l + 1), fx), A.mix(g(i, j + 1, l + 1), g(i + 1, j + 1, l + 1), fx), fy), fz); s += k * ((1 - Math.sqrt(m)) * 0.62 + va * 0.38); k *= 0.55; }
      d[x + y * N + z * N * N] = A.borne(s * 255 / 0.92, 0, 255);
    }
    const t = bruit3 = new T.DataTexture3D(d, N, N, N); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  }
  const PLEIN = 'varying vec2 uv2;void main(){uv2=uv;gl_Position=vec4(position.xy,0.,1.);}', RECUL = 'uniform mat4 invVP;uniform sampler2D tProf;vec3 lieu(vec2 u,float z){vec4 q=invVP*vec4(vec3(u,z)*2.-1.,1.);return q.xyz/q.w;}';
  const GL_NUAGES = 'precision highp sampler3D;' + GL_CIEL + RECUL + `varying vec2 uv2;uniform sampler3D tVol;uniform float temps,bas,haut,couvert,loin;uniform int pas;
float dens(vec3 p,bool fin){float h=(p.y-bas)/(haut-bas);if(h<0.||h>1.)return 0.;vec3 q=p+vec3(temps*5.,0.,temps*2.);float g=texture(tVol,q*vec3(.00042,.0007,.00042)).r;float f=smoothstep(0.,.12,h)*(1.-smoothstep(.35,1.,h));float d=g*.72+texture(tVol,q*.0021).r*.42-(1.-couvert)-(1.-f)*.42;if(fin&&d>0.)d-=(1.-texture(tVol,q*.0083).r)*.17;return clamp(d*3.4,0.,1.);}
void main(){vec3 o=cameraPosition,p=lieu(uv2,texture2D(tProf,uv2).r),d=normalize(lieu(uv2,.9)-o);float L=length(p-o);if(L<70.)L=1e5;float a=(bas-o.y)/d.y,b=(haut-o.y)/d.y,t0=max(0.,min(a,b)),t1=min(min(max(a,b),L),loin);if(t1<=t0){gl_FragColor=vec4(0.,0.,0.,1.);return;}
float n=float(pas),dt=(t1-t0)/n,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float mu=dot(d,astre),ph=mix(.55+.45*mu*mu,.0+1.*(1.-.5625)/pow(1.5625-1.5*mu,1.5)*.55,.55);vec3 C=vec3(0.),amb=cielDe(vec3(0.,1.,0.))*.75+cielDe(normalize(vec3(-astre.x,.15,-astre.z)))*.35;float Tr=1.,dm=0.,w=0.;
for(int i=0;i<48;i++){if(i>=pas||Tr<.03)break;float u=(float(i)+j)/n;float t=t0+(t1-t0)*u*(.35+.65*u);float st=(t1-t0)/n*(.35+1.3*u);vec3 q=o+d*t;float r=dens(q,true);if(r>.003){float s=dens(q+astre*28.,false)*28.+dens(q+astre*75.,false)*52.+dens(q+astre*160.,false)*85.;float hh=(q.y-bas)/(haut-bas);float ec=exp(-s*.016)*.85+exp(-s*.0035)*.24;vec3 l=feu*ec*ph*1.25+amb*(.45+.65*hh);float e=1.-exp(-r*st*.021);C+=Tr*e*l;dm+=Tr*e*t;w+=Tr*e;Tr*=1.-e;}}
if(w>.001){float f=1.-exp(-pow(dm/w*voileAir*1.05,1.35));C=mix(C,cielDe(normalize(vec3(d.x,max(d.y,0.)+.015,d.z)))*(1.-Tr),f);}gl_FragColor=vec4(C,Tr);}`;

  // ---------- 5. Lueur, 6. flou de mouvement et étalonnage ----------
  const GL_LUEUR = 'varying vec2 uv2;uniform sampler2D tA;uniform vec2 sens;uniform float seuil;void main(){vec3 c=vec3(0.);float k[5];k[0]=.227;k[1]=.1945;k[2]=.1216;k[3]=.054;k[4]=.0162;for(int i=-4;i<=4;i++){vec3 s=min(texture2D(tA,uv2+sens*float(i)*1.6).rgb,vec3(12.));s*=smoothstep(seuil,seuil*1.8+.001,max(s.r,max(s.g,s.b)));c+=s*k[i<0?-i:i];}gl_FragColor=vec4(c,1.);}';
  const GL_FIN = RECUL + `varying vec2 uv2;uniform sampler2D tA,tNuage,tLueur;uniform mat4 avantVP;uniform float flou,pres,expo,nua,temps,chaud;uniform vec2 px;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 vue(vec2 u,float d){vec3 c=texture2D(tA,u).rgb;if(nua>.5&&d>70.){vec4 n=(texture2D(tNuage,u+px*vec2(.5,.2))+texture2D(tNuage,u+px*vec2(-.5,-.2))+texture2D(tNuage,u+px*vec2(-.2,.5))+texture2D(tNuage,u+px*vec2(.2,-.5)))*.25;c=c*n.a+n.rgb;}return c;}
void main(){vec2 u=uv2;float z=texture2D(tProf,u).r;vec3 p=lieu(u,z);float d=length(p-cameraPosition);vec3 c=vue(u,d);if(flou>.01&&d>pres){vec4 q=avantVP*vec4(p,1.);vec2 v=(u-(q.xy/q.w*.5+.5))*flou;float l=length(v);if(l>.035)v*=.035/l;if(l>.0008){float w=1.;for(int i=1;i<=7;i++){vec2 s=u+v*(float(i)/7.-.5);float ds=length(lieu(s,texture2D(tProf,s).r)-cameraPosition);if(ds>pres){c+=vue(s,ds);w+=1.;}}c/=w;}}
c+=texture2D(tLueur,u).rgb*.5;c*=expo;c=aces(c);float g=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(g),c,1.12);c=mix(c*mix(vec3(.93,1.,1.07),vec3(1.05,1.,.93),smoothstep(.05,.75,g)),c,1.-chaud);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.28);vec2 k=u-.5;c*=1.-dot(k,k)*.55;c+=(fract(sin(dot(u+fract(temps),vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(c,1.);}`;

  const legere = A.scene; let etage = 0; // baisse par paliers si l'appareil peine
  A.scene = (canvas, o) => {
    if (!I.belle()) return legere(canvas, o);
    const V = legere(canvas, { ...o, pres: 1e6, loin: o.loin }), S = V.scene, R = A.rendu(), at = o.air || {}, cam = V.cam, nua = o.nuages; S.fog = null; cam.near = 0.6; cam.far = Math.max(o.loin, at.loin || o.loin) * 1.6; R.shadowMap.enabled = true;
    const bas = cuisson(o.soleil, at.brume == null ? 1 : at.brume, at.force == null ? 1 : at.force, at.voile || 0, at.gamme || [1.04, 0.95, 1.03]); U.tCiel.value = bas.t; U.astre.value.copy(bas.vers); U.voileAir.value = at.densite || 0.0003; const f = at.soleil == null ? 3 : at.soleil; U.feu.value.set(...bas.soleil.map((c, i) => c * f * (at.teinte ? at.teinte[i] : 1)));
    // Le dôme et les lumières de l'image légère sont remplacés.
    const dome = S.children.find((x) => x.renderOrder === -10); dome.material.dispose(); dome.geometry.dispose(); dome.geometry = new T.SphereGeometry(cam.far * 0.9, 32, 20);
    dome.material = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...U, disque: { value: at.disque == null ? 1 : at.disque }, etoiles: { value: at.etoiles || 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: GL_CIEL + GL_BRUIT + 'varying vec3 d;uniform float disque,etoiles;void main(){vec3 n=normalize(d);vec3 c=cielDe(vec3(n.x,max(n.y,0.),n.z));c+=feu*disque*smoothstep(.99985,.99996,dot(n,astre))*14.;if(etoiles>0.)c+=vec3(.7,.8,1.)*etoiles*smoothstep(.988,1.,h3(floor(n*230.)))*smoothstep(.02,.3,n.y);gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' });
    for (const l of S.children.filter((x) => x.isHemisphereLight)) S.remove(l);
    const sol = S.children.find((x) => x.isDirectionalLight); sol.color.setRGB(...U.feu.value.toArray().map((v) => v / Math.max(f, 1e-4))); sol.intensity = f; sol.castShadow = etage < 3;
    const mini = new T.Scene(), copie = new T.Mesh(new T.SphereGeometry(40, 32, 20), dome.material.clone()); copie.material.uniforms = { ...U, disque: { value: 0 }, etoiles: { value: 0 } }; mini.add(copie); const pm = new T.PMREMGenerator(R), env = pm.fromScene(mini, 0, 0.1, 100); S.environment = env.texture; pm.dispose(); copie.geometry.dispose(); copie.material.dispose();
    const amb = new T.AmbientLight('#ffffff', at.ambiance == null ? 0.08 : at.ambiance); S.add(amb); V.fumee.m.uniforms.lin.value = 1; V.fumee.m.uniforms.jour.value = at.fumee == null ? 1 : at.fumee;
    // Chaîne d'images : scène avec profondeur, nuages en basse définition, lueur, image finale.
    const opt = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, A0 = new T.WebGLMultisampleRenderTarget(4, 4, opt), petit = () => new T.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false }), N = nua ? petit() : null, L1 = petit(), L2 = petit(); A0.samples = 4; A0.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    const mat = (fs, u) => new T.ShaderMaterial({ vertexShader: PLEIN, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false }), com = { invVP: { value: new T.Matrix4() }, tProf: { value: A0.depthTexture } };
    const mN = nua && mat(GL_NUAGES, { ...U, ...com, tVol: { value: volume() }, bas: { value: nua.bas }, haut: { value: nua.haut }, couvert: { value: nua.couvert }, loin: { value: nua.loin || 4200 }, pas: { value: 30 } }), mL = mat(GL_LUEUR, { tA: { value: null }, sens: { value: new T.Vector2() }, seuil: { value: 1 } });
    const mF = mat(GL_FIN, { ...com, temps: U.temps, tA: { value: A0.texture }, tNuage: { value: N && N.texture }, tLueur: { value: L1.texture }, avantVP: { value: new T.Matrix4() }, flou: { value: 0 }, pres: { value: o.pres2 || 30 }, expo: { value: at.expo || 0.8 }, nua: { value: nua ? 1 : 0 }, chaud: { value: at.chaud == null ? 1 : at.chaud }, px: { value: new T.Vector2() } });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mF), sq = new T.Scene(); quad.frustumCulled = false; sq.add(quad); const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); let prete = false, t0 = performance.now(), image0 = 0;
    const passe = (m, cible) => { quad.material = m; R.setRenderTarget(cible); R.render(sq, oc); }; // cameraPosition doit rester celle de la scène : la caméra plate la copie.
    const taille0 = V.taille; V.taille = () => { taille0(); const pr = Math.min(etage > 1 ? 1 : 1.5, R.getPixelRatio()); if (R.getPixelRatio() !== pr) { R.setPixelRatio(pr); R.setSize(V.W, V.H, false); } const w = R.domElement.width, h = R.domElement.height; A0.setSize(w, h); const k = etage > 0 ? 4 : 3; if (N) { N.setSize(Math.ceil(w / k), Math.ceil(h / k)); mF.uniforms.px.value.set(k / w, k / h); mN.uniforms.pas.value = etage > 1 ? 16 : etage ? 22 : 30; } L1.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); L2.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); V.fumee.m.uniforms.ech.value = h / 2 / Math.tan(cam.fov * Math.PI / 360); prete = false; };
    V.dessine = (cx, cy, cz) => {
      U.temps.value = (performance.now() - t0) / 1000; dome.position.copy(cam.position); sol.target.position.set(cx, cy, cz); sol.position.set(cx, cy, cz).addScaledVector(bas.vers, (o.ombre || 40) * 3); cam.updateMatrixWorld();
      R.setRenderTarget(A0); R.render(S, cam); const vp = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); com.invVP.value.copy(vp).invert(); oc.position.copy(cam.position); oc.updateMatrixWorld();
      if (N) passe(mN, N); mL.uniforms.tA.value = A0.texture; mL.uniforms.seuil.value = at.seuil || 1.6; mL.uniforms.sens.value.set(1 / L1.width, 0); passe(mL, L2); mL.uniforms.tA.value = L2.texture; mL.uniforms.seuil.value = 0; mL.uniforms.sens.value.set(0, 1 / L1.height); passe(mL, L1);
      mF.uniforms.flou.value = prete && !V.calme && etage < 2 ? (o.flou || 0) * Math.min(1, 16.7 / Math.max(1, performance.now() - image0)) : 0; image0 = performance.now(); passe(mF, null); mF.uniforms.avantVP.value.copy(vp); prete = true;
    };
    V.allege = () => { if (etage >= 3) return false; etage++; if (etage === 3) sol.castShadow = false; V.taille(); return true; };
    const jette0 = V.jette; V.jette = () => { S.traverse((x) => x.jette && x.jette()); S.environment = null; jette0(); env.dispose(); bas.t.dispose(); for (const r of [A0, N, L1, L2]) if (r) r.dispose(); A0.depthTexture.dispose(); for (const m of [mN, mL, mF]) if (m) m.dispose(); quad.geometry.dispose(); R.setRenderTarget(null); };
    V.belle = true; return V;
  };
})(globalThis.Atelier);
