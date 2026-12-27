import{N as e,g as t}from"./index-BbtyhFcp.js";import{n}from"./pages-Bm1Py594.js";var r=[3,7,14,24];function i(e,t,n){let i=new Uint8Array(t*n);for(let t=0;t<i.length;t++)i[t]=e[t*4];let a=t>>1,o=n>>1,s=new Float32Array(a*o);for(let e=0;e<o;e++)for(let n=0;n<a;n++){let r=e*2*t+n*2;s[e*a+n]=(i[r]+i[r+1]+i[r+t]+i[r+t+1])/4}let c=new Uint8Array(a*o*4),l=(e,t,n,r,i,a,o)=>{let s=1/(2*o+1);for(let c=0;c<a;c++){let a=0,l=c*i;for(let t=0;t<=o&&t<n;t++)a+=e[l+t*r];for(let i=0;i<n;i++)t[l+i*r]=a*s,i+o+1<n&&(a+=e[l+(i+o+1)*r]),i-o>=0&&(a-=e[l+(i-o)*r])}};return r.forEach((e,t)=>{let n=Math.max(1,Math.round((Math.sqrt(4*(e/2)**2+1)-1)/2)),r=s.slice(),i=new Float32Array(a*o);for(let e=0;e<3;e++)l(r,i,a,1,a,o,n),l(i,r,o,a,1,a,n);for(let e=0;e<a*o;e++)c[e*4+t]=r[e]+.5}),{gris:i,flous:c}}var a=3*Math.sqrt(3),o=1024,s=10.2,c=.002,l=60,u=e=>Math.sign(e)*Math.log(1+Math.abs(e)/c),d=-u(-a),f=d+u(l-a),p=e=>{let t=e*f-d;return a+Math.sign(t)*(Math.exp(Math.abs(t))-1)*c},m=e=>(u(e-a)+d)/f,h=e=>3*e*e-e;function g(){let e=new Float32Array(512*o*2),t=s/1023/4;for(let n=0;n<512;n++){let r=0,i=1/Math.max(p((n+.5)/512),.001),a=0;for(let s=0;s<o;s++){let c=(n*o+s)*2;e[c]=a===1?.5:a===2?-.01:r,e[c+1]=a?0:i;for(let e=0;e<4&&!a;e++){let e=i,n=h(r),o=i+.5*t*n,s=h(r+.5*t*e),c=i+.5*t*s,l=h(r+.5*t*o),u=i+t*l,d=h(r+t*c);r+=t/6*(e+2*o+2*c+u),i+=t/6*(n+2*s+2*l+d),r>=.5?a=1:r<0&&(a=2)}}}return e}function _(e,t,n=new Float32Array(512)){let r=1/t,i=s/1023;for(let t=0;t<512;t++){let a=t*o*2,s=1;for(;s<1023&&e[a+s*2]<r&&e[a+s*2]>=e[a+s*2-2];)s++;let c=e[a+s*2-2],l=e[a+s*2];n[t]=i*(s-1+(l>c?Math.min(1,Math.max(0,(r-c)/(l-c))):0))}return n}var v=e=>{let t=Math.hypot(...e);return e.map(e=>e/t)},y=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],b=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],x=(e,t,n)=>e.map((e,r)=>e+t[r]*n);function S({D:e,el:t,az:n,roll:r,x:i,y:o,foc:s,W:c,H:l}){let u=t*Math.PI/180,d=n*Math.PI/180,f=r*Math.PI/180,p=[e*Math.cos(u)*Math.cos(d),e*Math.cos(u)*Math.sin(d),e*Math.sin(u)],m=v(p.map(e=>-e)),h=v(x([0,0,1],m,-m[2])),g=y(m,h),_=h.map((e,t)=>e*Math.cos(f)+g[t]*Math.sin(f)),S=m;for(let e=0;e<6;e++){let e=v(y(S,_)),t=y(e,S),n=b(m,S),r=c/2+s*b(m,e)/n,a=l/2-s*b(m,t)/n;S=v(x(x(S,e,(r-i)/s),t,(o-a)/s))}let C=v(y(S,_));return{pos:p,avant:S,droite:C,haut:y(C,S),rayon:s*a/e}}var C={tracer:g,flouter:i},w=new Map,T=new Map,E=null,D=0,O=()=>{T.size||(E?.terminate(),E=null)},k=()=>{T.forEach(({nom:e,args:t,suite:n})=>n(C[e](...t))),T.clear(),O()};function A(){try{let e=new Worker(new URL(new URL(`ouvrier-DnCn3moz.js`,import.meta.url).href,``+import.meta.url),{type:`module`});return e.onmessage=({data:[e,t]})=>{T.get(e)?.suite(t),T.delete(e),O()},e.onerror=k,e}catch{return null}}function j(e,t,...n){return w.has(e)||w.set(e,new Promise(e=>{if(E??=A(),!E){e(C[t](...n));return}T.set(++D,{nom:t,args:n,suite:e}),E.postMessage([D,t,n])})),w.get(e)}var M=e=>{let t=Math.hypot(...e)||1;return e.map(e=>e/t)},N=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],P=(e,t=0)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)},F=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)};function I({table:e,debut:t,c:n,D:r,foc:i,W:a,H:c},l,u){let d=n.pos.map(e=>e/r),f=M(n.avant.map((e,t)=>e+(l-a/2)/i*n.droite[t]+(c/2-u)/i*n.haut[t])),p=-N(f,d),h=M(f.map((e,t)=>e+p*d[t])),g=Math.min(510.999,Math.max(0,m(r*Math.sqrt(Math.max(0,1-p*p))/Math.sqrt(1-2/r))*512-.5)),_=Math.floor(g),v=(Math.atan2(-d[2],h[2])%Math.PI+Math.PI)%Math.PI,y=n=>{let r=Math.min(o-1.001,(t[n]+v)/s*(o-1)),i=Math.floor(r),a=(n*o+i)*2;return e[a]+(e[a+2]-e[a])*(r-i)},b=y(_)+(y(_+1)-y(_))*(g-_);return b<1/38||b>1/3.2?null:[Math.atan2(Math.cos(v)*d[1]+Math.sin(v)*h[1],Math.cos(v)*d[0]+Math.sin(v)*h[0]),1/b]}function L(e,t,n,r){let i=t.rayon*t.D/a,o=S({...t,foc:i,W:n,H:r}),s={table:e,debut:_(e,t.D),c:o,D:t.D,foc:i,W:n,H:r};return{face:Math.atan2(o.pos[1],o.pos[0]),sous:(e,t)=>I(s,e,t)}}var R={naissance:4.5,vitesse:12.5,elan:.35,gauche:.25,traine:.3,force:.8},z=e=>e<=0?0:R.naissance+R.vitesse*e*e/(e+R.elan);function B(e,t=1){let n=F(0,.25,e)*(1-F(1.5,3.6,e))*t*R.force;return n>.002?[z(e),R.gauche,R.traine,n]:null}function V([e,t],n){let r=Math.max(0,t*Math.exp(R.gauche*Math.sin(e-n))-R.naissance)/R.vitesse;return(r+Math.sqrt(r*r+4*R.elan*r))/2}var H=e=>Number.isInteger(e)?e+`.`:String(e),U=`#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`,W=`#version 300 es
precision highp float;
out vec4 sortie;
uniform sampler2D uA, uB, uC, uD;
uniform vec2 uTaille;
void main() { vec2 p = gl_FragCoord.xy / uTaille; sortie = vec4(textureLod(uA, p, 0.).r, textureLod(uB, p, 0.).r, textureLod(uC, p, 0.).r, textureLod(uD, p, 0.).r); }`,G=(e,t,n)=>`#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 sortie;
uniform vec2 uCentre;                 // l'axe de l'objectif, en pixels
uniform vec2 uTrou;                   // le centre du trou noir, en pixels
uniform float uFoc, uD, uEchelle;     // focale (pixels), distance, pixels pour 1/196 du rayon de l'ombre
uniform vec3 uAvant, uDroite, uHaut, uE1;
uniform vec3 uAges, uPoids;           // deux âges de la matière, qui se relaient : le disque tourne sans jamais s'enrouler
uniform float uNiveau;                // premier niveau de netteté disponible
uniform float uHasard, uGain, uEveil;   // uEveil : les échos et ce que le doigt éveille, éteints avec le reste
uniform vec4 uOndes[2];               // les échos qui traversent la matière : place du front (logarithme), avance à gauche, traîne, force
uniform float uFace;                  // le côté de la caméra, autour du trou noir
uniform float uBas, uFil;             // vu par la tranche, de très loin (le « O » du logo) : l'arc du dessous, entier ; et le fil de lumière au bord de l'ombre, trop fin pour être vu. 0 et 1 : l'image du film
uniform sampler2D uChemins, uDeparts, uMatiere, uEchos;
const float PI = 3.14159265359, RIN = 4.5, ROUT = 40., SMAX = ${Math.log(40/4.5).toFixed(7)}, PLONGE = 3.1, H0 = .02, FMAX = .0566527777;
const float BC = ${a.toFixed(7)};
float sst(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
float ligne(float b) { float x = b - BC; return (sign(x) * log(1. + abs(x) / ${H(c)}) + ${d.toFixed(7)}) / ${f.toFixed(7)}; }
float depart(float v) { float y = clamp(v * ${H(512)} - .5, 0., ${H(511)}); int i = int(y); return mix(texelFetch(uDeparts, ivec2(i, 0), 0).r, texelFetch(uDeparts, ivec2(min(i + 1, 511), 0), 0).r, fract(y)); }
vec2 chemin(float v, float a) { return textureLod(uChemins, vec2((a * ${((o-1)/s).toFixed(7)} + .5) / ${H(o)}, v), 0.).rg; }
// le bleu du film, du violet sombre au blanc
vec3 couleur(float t) {
  vec3 c = mix(vec3(.04, .02, .11), vec3(.17, .09, .48), clamp(t / .20, 0., 1.));
  c = mix(c, vec3(.15, .19, .86), clamp((t - .20) / .16, 0., 1.)); c = mix(c, vec3(.11, .31, 1.), clamp((t - .36) / .14, 0., 1.));
  c = mix(c, vec3(.27, .55, 1.), clamp((t - .50) / .16, 0., 1.)); c = mix(c, vec3(.67, .83, 1.), clamp((t - .66) / .18, 0., 1.));
  return mix(c, vec3(.97, .98, 1.), clamp((t - .84) / .16, 0., 1.));
}
float hasard(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// netteté utile (niveau) pour un flou de « s » rangées : 0, 2, 6, 18, 54
float niveau(float s) { float l = log(max(s, 1e-3)); return l < .6931 ? clamp((l + .6931) / 1.3863, 0., 1.) : min(1. + (l - .6931) / 1.0986, 4.); }
// moyenne du logarithme de la matière à chaque niveau
float moyenne(float n) { return n < 2. ? mix(.5268, .5358, n * .5) : mix(.5358, .5668, clamp((n - 2.) * .5, 0., 1.)); }

void main() {
  vec2 px = gl_FragCoord.xy;
  vec3 d = normalize(uAvant + (px.x - uCentre.x) / uFoc * uDroite + (px.y - uCentre.y) / uFoc * uHaut);
  float c = -dot(d, uE1), s = sqrt(max(0., 1. - c * c));
  float b = uD * s / sqrt(1. - 2. / uD);
  vec3 e2 = normalize(d + c * uE1);
  float v = ligne(b), p0 = depart(v);
  float A = sqrt(uE1.z * uE1.z + e2.z * e2.z) + 1e-9;
  float phb0 = mod(atan(-uE1.z, e2.z), PI);
  bool devant = phb0 < PI * .5;       // la première chose traversée est le disque devant le trou noir
  vec2 ecart = px - uTrou;
  float rangees = -e2.z * sign(uE1.z) * length(ecart) / (uEchelle * sqrt(max(1e-6, 1. - uE1.z * uE1.z)));
  float cache = max(sst(0., 9., rangees), sst(PI * .5, PI * .5 - .5, phb0)) * (1. - uBas);
  float fil = mix(sst(.0, .09, abs(b / BC - 1.)), 1., uFil);
  vec3 col = vec3(0.); float trans = 1.;
  // où chaque chemin traverse le disque : deux fois (la troisième, plus fine qu'un pixel, ne donnerait que des points qui scintillent)
  vec2 q[2]; float sb[2], fs[2];
  for (int k = 0; k < 2; k++) {
    q[k] = chemin(v, p0 + phb0 + float(k) * PI);
    sb[k] = abs(log(clamp(1. / max(q[k].x, .016), 2.9, 60.) / RIN));
    fs[k] = min(max(abs(dFdx(sb[k])), abs(dFdy(sb[k]))), .25);
  }
  float alea = hasard(px + uHasard) - .5;
  for (int k = 0; k < 2; k++) {
    if (k > 0 && devant && rangees > 12. && uBas <= 0.) break;
    float ub = q[k].x, db = q[k].y, rb = 1. / max(ub, 1e-4);
    if (ub <= 0. || rb < PLONGE * .95 || rb > ROUT * 1.05) continue;
    float phb = phb0 + float(k) * PI;
    float sens = sign(-sin(phb) * uE1.z + cos(phb) * e2.z);
    float Hb = H0 * rb;
    int N = k == 0 ? ${e} : ${t};
    float portee = 2.2, pas = 2. * portee / float(N - 1);
    // l'écart entre deux coupes ne doit pas se voir : la matière est adoucie d'autant (sinon, un peigne de lignes)
    float da = pas * Hb / rb / A;
    float flouS = max(.5 * fs[k], ${H(n)} * (abs(db / ub) + portee * H0 / A) * da) * 767. / SMAX;
    vec3 dir = cos(phb) * uE1 + sin(phb) * e2, tan_ = -sin(phb) * uE1 + cos(phb) * e2;
    float flouT = ${H(n)} * da * abs(dir.x * tan_.y - dir.y * tan_.x) / max(dot(dir.xy, dir.xy), 1e-3) * 3072. / (2. * PI) / .39;
    float lod = niveau(max(flouS, flouT)) + (k > 0 ? 1. : 0.);
    float mu = moyenne(lod), l = max(0., lod - uNiveau);
    // l'écho traverse le disque : la matière s'allume sur son passage (une crête vive), puis s'éteint doucement.
    // uEchos : la carte de ce que le doigt éveille
    float lr = log(rb / RIN), tb = atan(dir.y, dir.x);
    float e = textureLod(uEchos, vec2((tb - uFace) / (2. * PI) + .5, lr / SMAX), 0.).r;
    if (uOndes[0].w + uOndes[1].w > 0.) {
      float ob = inversesqrt(rb * rb * rb), yb = (abs(lr) / SMAX * 767. + .5) / 768.;
      float n = (textureLod(uMatiere, vec2((tb - ob * uAges.x) / (2. * PI), yb), l + .6).g - mu) * uPoids.x;
      if (uPoids.y > 0.) n = (n + (textureLod(uMatiere, vec2((tb - ob * uAges.y) / (2. * PI) + .37, yb), l + .6).g - mu) * uPoids.y) * uPoids.z;
      for (int i = 0; i < 2; i++) {
        vec4 o = uOndes[i];
        if (o.w <= 0.) continue;
        float d = o.x - o.y * sin(tb - uFace) - lr + n * .5;
        e += (sst(-.2, .1, d) * exp(-max(d, 0.) / o.z) * .55 + exp(-d * d / (d > 0. ? .016 : .007)) * .65) * o.w;
      }
    }
    e *= uEveil * (1. - sst(.03, .15, fs[k])) * (1. - sst(22., 36., rb));
    vec3 ch = vec3(0.); float th = 1.;
    for (int i = 0; i < N; i++) {
      float zz = sens * (-portee + pas * (float(i) + alea));
      float hz = zz * H0;
      if (abs(hz) >= A) continue;
      float dl_ = sens * asin(clamp(hz / A, -1., 1.)), phj = phb + dl_;
      // le chemin, tout près de la traversée (développement de l'équation de la lumière)
      float w2 = 3. * ub * ub - ub;
      float u = ub + dl_ * (db + dl_ * (.5 * w2 + dl_ * (6. * ub - 1.) * db / 6.)), du = db + dl_ * (w2 + .5 * dl_ * (6. * ub - 1.) * db);
      float r = 1. / max(u, 1e-4);
      if (u <= 0. || r < PLONGE || r > ROUT) continue;
      float cs = cos(phj), sn = sin(phj);
      vec3 P = r * (cs * uE1 + sn * e2);
      float zr = P.z / Hb, rr = max(r, RIN), sr = abs(log(r / RIN));
      float tour = atan(P.y, P.x), om = inversesqrt(rr * rr * rr);
      float y = (sr / SMAX * 767. + .5) / 768.;
      vec4 m = textureLod(uMatiere, vec2((tour - om * uAges.x) / (2. * PI), y), l);
      if (uPoids.y > 0.) m = vec4(mu + ((m.rgb - mu) * uPoids.x + (textureLod(uMatiere, vec2((tour - om * uAges.y) / (2. * PI) + .37, y), l).rgb - mu) * uPoids.y) * uPoids.z, m.a);
      vec3 nappes = exp(m.rgb * 4.6 - 3.2);
      float h = clamp((zr + 2.) * .5, 0., 1.9999);
      float D = h < 1. ? mix(nappes.x, nappes.y, h) : mix(nappes.y, nappes.z, h - 1.);
      float rho = exp(-.5 * zr * zr) * D * (.85 + .15 * m.a);
      float rp = RIN / rr;
      float F = max(rp * rp * rp * (1. - sqrt(rp)) / FMAX, 0.) + .12 * sst(PLONGE, RIN, r) * (1. - sst(RIN, RIN * 1.15, r));
      float T = pow(F, .25) * (.82 + .32 * pow(min(D, 4.), .4));
      // la matière qui vient vers nous est plus vive, celle qui s'éloigne plus sombre (effet Doppler)
      float dr = -du / (u * u);
      vec3 Tv = dr * (cs * uE1 + sn * e2) + r * (-sn * uE1 + cs * e2);
      float tn = length(Tv) + 1e-9, rd = max(r, 3.05);
      float beta = min(inversesqrt(max(rd - 2., .05)), .95);
      float cosk = dot(vec2(-P.y, P.x), -Tv.xy) / (length(P.xy) * tn + 1e-9);
      float g = sqrt(1. - beta * beta) / (1. - beta * cosk) * sqrt(max(1. - 2. / rd, .01));
      g = max(1. + .6 * (g - 1.), .05);
      float dl = pas / max(abs(Tv.z) / tn, .1);
      float foyer = (r - 5.6) / 1.3;
      float j = pow(rho, 1.7) * F * (1. - sst(14., 38., r)) * rp * rp * (1. + exp(-foyer * foyer));
      vec3 lum = uGain * 12. * .4 * j * pow(g, 3.5) * couleur(clamp(T * pow(g, 1.3) * .64, 0., 1.));
      if (e > .002) { float eclaire = exp(-1.2 * zr * zr) * D * (.7 + .3 * m.a); lum += e * eclaire * eclaire * g * g * couleur(clamp(.36 + .22 * pow(min(eclaire * e, 8.), .42), 0., 1.)); }
      ch += th * dl * lum;
      th *= exp(-(.6 - .6 * sst(6., 11., rr)) * rho * (1. - sst(16., 40., r)) * dl * .4);
    }
    if (k == 0) { col += ch; trans *= th; continue; }
    ch *= .75 * fil;
    if (devant) ch *= pow(max(trans, 1e-4), 1. + 7. * cache) * mix(1. - sst(9., 12., rangees), 1., uBas); else ch *= trans;
    col += ch; trans *= th;
  }
  // opacité pour ce qui est derrière (les étoiles) ; -1 : l'ombre elle-même
  sortie = vec4(col, b < BC ? (trans > .97 ? -1. : 0.) : trans);
}`,ee=`#version 300 es
precision highp float;
layout(location = 0) in vec4 a0;      // angle, logarithme de la distance, largeur, force
out vec2 vP; flat out float fI;
void main() {
  vP = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.) * 3.; fI = a0.w;
  vec2 p = a0.xy + vP * a0.z;
  gl_Position = vec4(p.x / 3.14159265, p.y * 2. / ${Math.log(40/4.5).toFixed(7)} - 1., 0., 1.);
}`,K=`#version 300 es
precision highp float;
in vec2 vP; flat in float fI;
out vec4 sortie;
void main() { sortie = vec4(fI * exp(-.5 * dot(vP, vP))); }`,te=`#version 300 es
precision highp float;
out vec4 sortie;
uniform sampler2D uImage; uniform vec2 uTaille, uSource; uniform vec4 uOmbre;
void main() {
  vec2 p = gl_FragCoord.xy / uTaille;
  float o = 1. - uOmbre.w * smoothstep(uOmbre.x, uOmbre.y, mix(p.x, 1. - p.y, uOmbre.z));
  if (uSource.x >= uTaille.x - .5) { sortie = texelFetch(uImage, ivec2(gl_FragCoord.xy), 0); sortie.rgb *= o; return; }
  vec2 q = p * uSource - .5, i = floor(q), f = q - i, f2 = f * f, f3 = f2 * f;
  vec2 w0 = -.5 * f3 + f2 - .5 * f, w1 = 1.5 * f3 - 2.5 * f2 + 1., w3 = .5 * f3 - .5 * f2, w2 = 1. - w0 - w1 - w3, w12 = w1 + w2;
  vec2 a = (i - .5) / uSource, b = (i + .5 + w2 / w12) / uSource, c = (i + 2.5) / uSource;
  vec4 s = textureLod(uImage, b, 0.) * w12.x * w12.y + textureLod(uImage, vec2(a.x, b.y), 0.) * w0.x * w12.y + textureLod(uImage, vec2(c.x, b.y), 0.) * w3.x * w12.y
    + textureLod(uImage, vec2(b.x, a.y), 0.) * w12.x * w0.y + textureLod(uImage, vec2(b.x, c.y), 0.) * w12.x * w3.y;
  sortie = vec4(max(s.rgb / (w12.x * w12.y + (w0.x + w3.x) * w12.y + (w0.y + w3.y) * w12.x), 0.) * o, textureLod(uImage, p, 0.).a);
}`,ne=`#version 300 es
precision highp float;
out vec4 sortie;
uniform sampler2D uImage; uniform vec2 uPas;
void main() {
  vec2 p = gl_FragCoord.xy * 2. * uPas;
  vec4 a = textureLod(uImage, p + uPas * vec2(-1., -1.), 0.) + textureLod(uImage, p + uPas * vec2(1., -1.), 0.) + textureLod(uImage, p + uPas * vec2(-1., 1.), 0.) + textureLod(uImage, p + uPas, 0.);
  sortie = a * .25;
}`,re=`#version 300 es
precision highp float;
out vec4 sortie;
uniform sampler2D uImage, uDessous; uniform vec2 uPas, uTaille; uniform float uPoids, uPoidsDessous;
void main() {
  vec2 p = gl_FragCoord.xy / uTaille;
  vec4 a = textureLod(uDessous, p, 0.) * 4.;
  for (int i = 0; i < 4; i++) { float s = i < 2 ? -1. : 1., t = (i & 1) == 0 ? -1. : 1.; a += textureLod(uDessous, p + uPas * vec2(s, t), 0.); }
  a += 2. * (textureLod(uDessous, p + uPas * vec2(1., 0.), 0.) + textureLod(uDessous, p - uPas * vec2(1., 0.), 0.) + textureLod(uDessous, p + uPas * vec2(0., 1.), 0.) + textureLod(uDessous, p - uPas * vec2(0., 1.), 0.));
  sortie = vec4(textureLod(uImage, p, 0.).rgb * uPoids + a.rgb / 16. * uPoidsDessous, 1.);
}`,ie=`#version 300 es
precision highp float;
out vec4 sortie;
uniform sampler2D uImage, uLueur, uDoux; uniform vec2 uTaille; uniform float uHasard, uPresent;
float hasard(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float sst(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
void main() {
  vec2 p = gl_FragCoord.xy / uTaille;
  vec3 lin = textureLod(uImage, p, 0.).rgb * 1.22;
  float ombre = .5 - .5 * textureLod(uDoux, p, 0.).a;
  float garde = 1. - .97 * pow(clamp((ombre - .55) / .45, 0., 1.), 1.5);
  lin = lin * .95 + textureLod(uLueur, p, 0.).rgb * 1.22 * garde;
  lin *= uPresent;
  float L = dot(lin, vec3(.2126, .7152, .0722)) + 1e-6;
  float M = L * (1. + L / 400.) / (1. + L);
  M = M * M / (M + .04) * 1.04;
  vec3 c = lin * (M / L);
  c = clamp(mix(c, vec3(M), sst(.94, 1.08, M)), 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c));
  vec2 o = p * 2. - 1.;
  c *= 1. - .16 * clamp(dot(o, o) - .3, 0., 1.2);
  // un grain de pellicule, le même que dans le film ; il évite aussi les marches dans les noirs
  vec2 g = gl_FragCoord.xy + uHasard;
  float a = sqrt(-2. * log(max(hasard(g), 1e-4))), b = 6.2831853 * hasard(g + 71.7), d = sqrt(-2. * log(max(hasard(g + 37.3), 1e-4)));
  c += vec3(a * cos(b), a * sin(b), d * cos(6.2831853 * hasard(g + 113.9))) * .007 * (.35 + .65 * c);
  sortie = vec4(c, 1.);
}`;function q(e,t,n){let r=e.createProgram(),i={},a=[[e.VERTEX_SHADER,t],[e.FRAGMENT_SHADER,n]].map(([t,n])=>{let i=e.createShader(t);return e.shaderSource(i,n),e.compileShader(i),e.attachShader(r,i),i});e.linkProgram(r);let o=e.getExtension(`KHR_parallel_shader_compile`);return{p:r,u:i,pret:new Promise((t,n)=>{let s=()=>{if(o&&!e.isContextLost()&&!e.getProgramParameter(r,o.COMPLETION_STATUS_KHR)){setTimeout(s,16);return}if(!e.getProgramParameter(r,e.LINK_STATUS)){n(Error(a.map(t=>e.getShaderInfoLog(t)).join(``)||e.getProgramInfoLog(r)||`carte graphique perdue`));return}for(let t=0;t<e.getProgramParameter(r,e.ACTIVE_UNIFORMS);t++){let n=e.getActiveUniform(r,t).name.replace(`[0]`,``);i[n]=e.getUniformLocation(r,n)}a.forEach(t=>e.deleteShader(t)),t()};setTimeout(s)})}}var J=new Map;function ae(e){if(!J.has(e)){let n=t(e);n.catch(()=>J.delete(e)),J.set(e,n)}return J.get(e)}var oe=(e,t)=>(t?[1]:[1,0]).forEach(t=>ae(`${e}/matiere-${t}.webp`).catch(()=>{}));async function se(e,t){let n=await ae(e),r={colorSpaceConversion:`none`,premultiplyAlpha:`none`};try{let e=await createImageBitmap(n,r),i=await Promise.all(t.map(t=>createImageBitmap(e,...t,r)));return e.close(),i}catch{}let i=new Image;return i.src=URL.createObjectURL(n),await i.decode(),t.map(([e,t,n,r])=>{let a=Object.assign(document.createElement(`canvas`),{width:n,height:r});return a.getContext(`2d`).drawImage(i,e,t,n,r,0,0,n,r),a})}var ce={debut:4.4,duree:5.2,origine:5,tour:4};function le(e){let{debut:t,duree:n,origine:r,tour:i}=ce,a=e=>(e-r)*i,o=(e%n+n)%n,s=(o+n/2)%n,c=e=>Math.sin(Math.PI*e/n)**2,l=c(o),u=c(s);return{ages:[a(t+o),a(t+s),0],poids:[l,u,1/Math.hypot(l,u)]}}var ue={fine:[15,9,.12],legere:[9,5,.25]},de=e=>e.getContext(`webgl2`,{alpha:!1,antialias:!1,depth:!1,powerPreference:`high-performance`}),fe=(e,t)=>({disque:q(e,U,G(...t)),copier:q(e,U,te),reduire:q(e,U,ne),rassembler:q(e,U,re),finir:q(e,U,ie),reunir:q(e,U,W)});async function pe({leger:e=!1,autres:t=[]}={}){let n=de(document.createElement(`canvas`));if(n?.getExtension(`KHR_parallel_shader_compile`)){let r=[...Object.values(fe(n,ue[e?`legere`:`fine`])),...t.map(([e,t])=>q(n,e,t))];await Promise.all(r.map(e=>e.pret)).catch(()=>{})}n?.getExtension(`WEBGL_lose_context`)?.loseContext()}function me(e,{table:t,dossier:n,leger:r=!1,pixels:i=22e5,finesse:s=ue[r?`legere`:`fine`],souffler:c=()=>{}}){let l=de(e);if(!l||!l.getExtension(`EXT_color_buffer_float`)&&!l.getExtension(`EXT_color_buffer_half_float`))return null;l.getExtension(`OES_texture_float_linear`);let u=fe(l,s),d=Promise.all(Object.values(u).map(e=>e.pret)),f=l.createVertexArray();l.bindVertexArray(f),l.pixelStorei(l.UNPACK_COLORSPACE_CONVERSION_WEBGL,l.NONE);let p=new Set,m=l.createFramebuffer();function h({interne:e,format:t,type:n,w:r,h:i,donnees:a=null,filtre:o=l.LINEAR,mini:s=o,x:c=l.CLAMP_TO_EDGE}){let u=l.createTexture();return p.add(u),l.bindTexture(l.TEXTURE_2D,u),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_S,c),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_T,l.CLAMP_TO_EDGE),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_MAG_FILTER,o),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_MIN_FILTER,s),e&&l.texImage2D(l.TEXTURE_2D,0,e,r,i,0,t,n,a),u}let g=e=>{l.deleteTexture(e),p.delete(e)};function v(e,...t){t.forEach(([t,n],r)=>{l.activeTexture(l.TEXTURE0+r),l.bindTexture(l.TEXTURE_2D,n),l.uniform1i(e.u[t],r)})}function y(e,t,n,r=0){l.bindFramebuffer(l.FRAMEBUFFER,e?m:null),e&&l.framebufferTexture2D(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0,l.TEXTURE_2D,e,r),l.viewport(0,0,t,n)}let b=h({interne:l.RG16F,format:l.RG,type:l.FLOAT,w:o,h:512,donnees:t}),x=h({interne:l.R32F,format:l.RED,type:l.FLOAT,w:512,h:1,filtre:l.NEAREST}),C=new Float32Array(512),w={w:1024,h:256},T=h({interne:l.RGBA16F,format:l.RGBA,type:l.HALF_FLOAT,...w,x:l.REPEAT}),E=h({interne:l.RGBA8,format:l.RGBA,type:l.UNSIGNED_BYTE,w:1,h:1,donnees:new Uint8Array(4)}),D=null,O=+!!r;async function k(){let e=[],t=0;for(let n=1;n<5;n++){let r=3072>>n,i=768>>n;for(let n=0;n<4;n++)e.push([n*r,t,r,i]);t+=i}let[i,a]=await Promise.all([se(`${n}/matiere-1.webp`,e),r?[]:se(`${n}/matiere-0.webp`,[0,1,2].map(e=>[0,e*768,3072,768]))]);if(await d,!P)return;let o=h({x:l.REPEAT,mini:l.LINEAR_MIPMAP_LINEAR});l.texStorage2D(l.TEXTURE_2D,5-O,l.RGBA8,3072>>O,768>>O);let{p:s,u:p}=u.reunir;for(let e=O;e<5;e++){let t=e?i.slice((e-1)*4,e*4):[...a,i[3]],n=[];for(let r of t){let t=h({});if(l.texImage2D(l.TEXTURE_2D,0,l.R8,l.RED,l.UNSIGNED_BYTE,r),n.push(t),e<2&&await c(),!P)return}l.bindVertexArray(f),l.disable(l.BLEND),l.useProgram(s),y(o,3072>>e,768>>e,e-O),l.uniform2f(p.uTaille,3072>>e,768>>e),v({u:p},[`uA`,n[0]],[`uB`,n[1]],[`uC`,n[2]],[`uD`,n[3]]),l.drawArrays(l.TRIANGLES,0,3),n.forEach(g)}[...i,...a].forEach(e=>e.close?.()),D=o}let A=null,j=(e,t)=>h({interne:l.RGBA16F,format:l.RGBA,type:l.HALF_FLOAT,w:e,h:t});function M(){let t=e.offsetWidth,n=e.offsetHeight;if(!t||!n)return!1;let r=Math.min(Math.min(window.devicePixelRatio||1,2),Math.sqrt(42e5/(t*n))),a=Math.max(2,Math.round(t*r)),o=Math.max(2,Math.round(n*r)),s=Math.min(1,Math.sqrt(i/(a*o)))*N.qualite,c=Math.max(2,Math.round(a*s)),l=Math.max(2,Math.round(o*s));if(!A||A.w!==a||A.h!==o){A&&(g(A.lumiere),A.lueur.forEach(e=>{g(e.a),g(e.b)})),e.width=a,e.height=o;let t=[];for(let e=a,n=o,r=0;r<8&&Math.min(e,n)>3;r++)e=Math.max(1,e>>1),n=Math.max(1,n>>1),t.push({a:j(e,n),b:j(e,n),w:e,h:n});A={w:a,h:o,lumiere:j(a,o),lueur:t,dw:0,dh:0,disque:A?.disque}}return(A.dw!==c||A.dh!==l)&&(A.disque&&g(A.disque),Object.assign(A,{dw:c,dh:l,disque:j(c,l)})),Object.assign(A,{W:t,H:n,k:a/t}),!0}let N={pas:[],qualite:1,bons:0,remonter:!0,vains:0},P=!0,F=(e,t)=>{l.uniform3fv(e.uAvant,t.avant),l.uniform3fv(e.uDroite,t.droite),l.uniform3fv(e.uHaut,t.haut)},L=null;function R(e,n,{present:r=1,age:i=null,ondes:o=[],remous:s=null,dessus:c=null,ombre:d=[0,1,0,0],gain:p=1,eveil:m=1,bas:h=0,fil:g=1,grain:k=Math.random()*991}={}){if(!M())return null;let{w:j,h:N,k:P,lumiere:I,lueur:R,disque:z,dw:B,dh:V}=A,H=P*B/j,U=e.rayon*H*e.D/a,W=S({...e,foc:U,x:e.x*H,y:e.y*H,W:B,H:V});L={c:W,foc:U,D:e.D,kd:H,W:B,H:V};let G=e.rayon*e.D/6664;y(T,w.w,w.h),l.clearColor(0,0,0,0),l.clear(l.COLOR_BUFFER_BIT),s?.(Math.atan2(W.pos[1],W.pos[0])),l.disable(l.BLEND),l.bindVertexArray(f);let{p:ee,u:K}=u.disque;l.useProgram(ee),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,x),l.texSubImage2D(l.TEXTURE_2D,0,0,0,512,1,l.RED,l.FLOAT,_(t,e.D,C)),y(z,B,V),l.uniform2f(K.uCentre,B/2,V/2),l.uniform2f(K.uTrou,e.x*H,V-e.y*H),l.uniform1f(K.uFoc,U),l.uniform1f(K.uD,e.D),l.uniform1f(K.uEchelle,e.rayon/196*H),F(K,W),l.uniform3fv(K.uE1,W.pos.map(t=>t/e.D));let te=i===null?le(n):{ages:[(i-ce.origine)*ce.tour,0,0],poids:[1,0,1]};l.uniform3fv(K.uAges,te.ages),l.uniform3fv(K.uPoids,te.poids),l.uniform1f(K.uNiveau,O),l.uniform1f(K.uHasard,k),l.uniform1f(K.uGain,D?p:0),l.uniform1f(K.uEveil,m),l.uniform1f(K.uBas,h),l.uniform1f(K.uFil,g),l.uniform1f(K.uFace,Math.atan2(W.pos[1],W.pos[0])),l.uniform4fv(K.uOndes,[0,1].flatMap(e=>o[e]&&D?[Math.log(o[e][0]/4.5),...o[e].slice(1)]:[0,0,1,0])),v(u.disque,[`uDeparts`,x],[`uChemins`,b],[`uMatiere`,D??E],[`uEchos`,T]),l.drawArrays(l.TRIANGLES,0,3),y(I,j,N),l.useProgram(u.copier.p),l.uniform2f(u.copier.u.uTaille,j,N),l.uniform2f(u.copier.u.uSource,B,V),l.uniform4fv(u.copier.u.uOmbre,d),v(u.copier,[`uImage`,z]),l.drawArrays(l.TRIANGLES,0,3),c?.(A),l.disable(l.BLEND),l.bindVertexArray(f),l.useProgram(u.reduire.p);let ne={a:I,w:j,h:N};for(let e of R)y(e.a,e.w,e.h),l.uniform2f(u.reduire.u.uPas,.5/e.w,.5/e.h),v(u.reduire,[`uImage`,ne.a]),l.drawArrays(l.TRIANGLES,0,3),ne=e;l.useProgram(u.rassembler.p);let re=ge(R.length,G*P);for(let e=R.length-2;e>=0;e--){let t=R[e],n=R[e+1],r=e===R.length-2;y(t.b,t.w,t.h),l.uniform2f(u.rassembler.u.uPas,1/n.w,1/n.h),l.uniform2f(u.rassembler.u.uTaille,t.w,t.h),l.uniform1f(u.rassembler.u.uPoids,re[e]),l.uniform1f(u.rassembler.u.uPoidsDessous,r?re[e+1]:1),v(u.rassembler,[`uImage`,t.a],[`uDessous`,r?n.a:n.b]),l.drawArrays(l.TRIANGLES,0,3)}return y(null,j,N),l.useProgram(u.finir.p),l.uniform2f(u.finir.u.uTaille,j,N),l.uniform1f(u.finir.u.uHasard,k),l.uniform1f(u.finir.u.uPresent,r),v(u.finir,[`uImage`,I],[`uLueur`,R[0].b],[`uDoux`,R[Math.min(R.length-1,Math.max(0,Math.round(Math.log2(8*G*P))-1))].a]),l.drawArrays(l.TRIANGLES,0,3),A}function z(e){if(!D||e>=.1||N.vains>3||(N.pas.push(e),N.pas.length<40))return;let t=N.pas.sort((e,t)=>e-t)[20];if(N.pas=[],t>.024){if(N.vains=Math.abs(t-1/30)<.0015?N.vains+1:0,N.vains>3){N.qualite=1,M();return}N.bons>0&&(N.remonter=!1),N.bons=0,N.qualite>.42&&(N.qualite*=.84,M())}else N.qualite<1&&N.remonter&&(N.bons+=1,N.bons%5==0&&(N.qualite=Math.min(1,N.qualite/.84),M()))}return{gl:l,table:t,cadence:N,dessiner:R,regler:z,mesurer:M,sous:(e,n)=>L&&I({...L,table:t,debut:C},e*L.kd,n*L.kd),get matiere(){return D},programmes:d,pret:k(),fin(){P=!1,p.forEach(e=>l.deleteTexture(e)),l.deleteFramebuffer(m),Object.values(u).forEach(e=>l.deleteProgram(e.p))}}}var he=[[2,.06],[6,.035],[20,.018],[70,.008],[220,.003]];function ge(e,t){let n=Array(e).fill(0);for(let[r,i]of he){let a=Math.min(e-1,Math.max(0,Math.log2(Math.max(r*t,.1)/1.1)-1)),o=Math.floor(a);n[o]+=i*(1-(a-o)),o+1<e&&(n[o+1]+=i*(a-o))}return n}var Y=24,X=96,_e={avant:.05,duree:1.5,pas:.042,chemin:1.5,pose:.08,eclat:1.5,fondu:.55,flou:24},ve={pas:.012,duree:.42},ye=`
vec3 couleur(float t) {
  vec3 c = mix(vec3(.11, .31, 1.), vec3(.27, .55, 1.), clamp((t - .50) / .16, 0., 1.)); c = mix(c, vec3(.67, .83, 1.), clamp((t - .66) / .18, 0., 1.));
  return mix(c, vec3(.97, .98, 1.), clamp((t - .84) / .16, 0., 1.));
}`,be=`#version 300 es
precision highp float;
layout(location = 0) in vec4 a0;      // x, y (coin), largeur, hauteur à l'écran (pixels de la page)
layout(location = 1) in vec4 a1;      // numéro, échelle, lumière, chaleur
layout(location = 2) in vec4 a2;      // dans la planche : origine (x, y), largeur, hauteur
layout(location = 3) in vec4 a3;      // traînée (pixels), -, flou (pixels de la planche), -
uniform vec2 uPage;
out vec2 vP; flat out vec4 f1, f2, f3;
void main() {
  vP = a0.xy + vec2(gl_VertexID & 1, gl_VertexID >> 1) * a0.zw; f1 = a1; f2 = a2; f3 = a3;
  gl_Position = vec4(vP.x / uPage.x * 2. - 1., 1. - vP.y / uPage.y * 2., 0., 1.);
}`,xe=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vP; flat in vec4 f1, f2, f3;
out vec4 sortie;
uniform sampler2D uPlanche, uFlous, uPoses; uniform vec2 uTaillePlanche; uniform float uPixel;
${ye}
// q : depuis le milieu de la lettre, en pixels de la planche ; s : le flou voulu
float dessin(vec2 q, float l, float s) {
  vec2 h = f2.zw * .5, d = h - abs(q);
  if (min(d.x, d.y) <= 0.) return 0.;
  q = (f2.xy + h + q) / uTaillePlanche;
  if (s <= 0.) return textureLod(uPlanche, q, l).r;
  vec4 b = textureLod(uFlous, q, 0.);
  if (s < ${r[0]}.) return mix(textureLod(uPlanche, q, l).r, b.r, s / ${r[0]}.);
  return s < ${r[1]}. ? mix(b.r, b.g, (s - ${r[0]}.) / ${r[1]-r[0]}.) : s < ${r[2]}. ? mix(b.g, b.b, (s - ${r[1]}.) / ${r[2]-r[1]}.) : mix(b.b, b.a, min((s - ${r[2]}.) / ${r[3]-r[2]}., 1.));
}
void main() {
  float pas = uPixel / f1.y, L = 0.;
  if (f3.x < .5) {
    vec2 q = (vP - texelFetch(uPoses, ivec2(12, int(f1.x)), 0).xy) / f1.y; float l = max(0., log2(pas) - 1.5);
    for (int i = 0; i < 8; i++) L += dessin(q + (vec2(fract(float(i) * .5 + float(i >> 1) * .25 + float(i >> 2) * .125 + .0625), (float(i) + .5) / 8.) - .5) * pas, l, f3.z);
    L /= 8.;
  } else {
    float poids = 0., l = max(0., log2(pas) - .3);
    for (int i = 0; i < ${Y}; i++) {
      vec2 c = texelFetch(uPoses, ivec2(i, int(f1.x)), 0).xy;
      float w = 1. - cos(6.2831853 * (float(i) + .5) / ${Y}.);
      L += w * dessin((vP - c) / f1.y, l, f3.z); poids += w;
    }
    L /= poids;
  }
  sortie = vec4(couleur(f1.w) * L * f1.z, 0.);
}`,Se=new Map;function Ce(e,t){let n=[...new Set(e.join(``).toUpperCase())].filter(e=>e!==` `).sort(),r=t+n.join(``);return Se.has(r)||Se.set(r,we(n,t,r)),Se.get(r)}async function we(e,t,n){let r=document.createElement(`canvas`),i=r.getContext(`2d`,{willReadFrequently:!0});i.font=`400 ${X}px ${t}`;let a=2048,o=Math.ceil(X*1.3)+144,s={},c=0,l=0;for(let t of e){let e=i.measureText(t).width,n=Math.ceil(e)+144;c+n>a&&(c=0,l+=o),s[t]={x:c,y:l,w:n,h:o,avance:e},c+=n}r.width=a,r.height=l+o,i.fillStyle=`#000`,i.fillRect(0,0,r.width,r.height),i.fillStyle=`#fff`,i.font=`400 ${X}px ${t}`,i.textBaseline=`alphabetic`;let u=i.measureText(`E`).actualBoundingBoxAscent;for(let[e,t]of Object.entries(s))i.fillText(e,t.x+(t.w-t.avance)/2,t.y+(o+u)/2);let{data:d}=i.getImageData(0,0,r.width,r.height);return{...await j(n,`flouter`,d,r.width,r.height),w:r.width,h:r.height,cases:s}}var Te=[be,xe];function Ee(e,t,n){let r=q(e,...Te),i=e.createBuffer(),a=e.createVertexArray();e.bindVertexArray(a),e.bindBuffer(e.ARRAY_BUFFER,i);for(let t=0;t<4;t++)e.enableVertexAttribArray(t),e.vertexAttribPointer(t,4,e.FLOAT,!1,64,t*16),e.vertexAttribDivisor(t,1);e.bindVertexArray(null);let o=(t,n,r,i,a,o,s=!1)=>{let c=e.createTexture();e.bindTexture(e.TEXTURE_2D,c),e.pixelStorei(e.UNPACK_ALIGNMENT,1),e.texImage2D(e.TEXTURE_2D,0,t,i,a,0,n,r,o);for(let t of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,t,e.CLAMP_TO_EDGE);return e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,s?e.LINEAR:e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,s?e.LINEAR_MIPMAP_LINEAR:e.NEAREST),s&&e.generateMipmap(e.TEXTURE_2D),c},s=o(e.R8,e.RED,e.UNSIGNED_BYTE,n.w,n.h,n.gris,!0),c=o(e.RGBA8,e.RGBA,e.UNSIGNED_BYTE,n.w>>1,n.h>>1,n.flous,!0),l=null,u=[],d,f;function p(r,i,a,s){let c=L(t,i,a,s);u=[];for(let e of r){let t=e.corps/X,r=.16*e.corps,i=[...e.texte.toUpperCase()],a=i.map(e=>(e===` `?X*.34:n.cases[e].avance)*t+r);e.large=a.reduce((e,t)=>e+t,0)-r;let o=e.x-e.large*((e.ancre??0)+1)/2,s=0;e.gauche=o;let l=e.passe??Math.min(...[.2,.5,.8].map(t=>V(c.sous(o+e.large*t,e.y)??[c.face,21],c.face)));i.forEach((i,c)=>{i!==` `&&u.push({mot:e,n:u.length,e:t,case:n.cases[i],x:o+(a[c]-r)/2,y:e.y,rang:s++,passe:l}),o+=a[c]})}return l&&e.deleteTexture(l),f=new Float32Array(u.length*Y*4),l=o(e.RGBA32F,e.RGBA,e.FLOAT,Y,u.length,f),d=new Float32Array(u.length*16),u}function m({page:t,k:o,etat:p,reglage:m=_e}){let h=0;for(let e of u){let{mot:t}=e,n=p(t),r=t.corps,i=e.passe-m.avant+e.rang*m.pas+.05*P(e.n+1,3),a=e=>Math.min(1,Math.max(0,(e-i)/m.duree)),o=a(n.age),s=o>=1,c=n.parti<0?0:Math.min(1,Math.max(0,(n.parti-e.rang*ve.pas)/ve.duree));if(o<=0||c>=1)continue;let l=1e9,u=-1e9,g=0,_=0;for(let t=0;t<Y;t++){let i=e.x-(s?0:m.chemin*r*(1-a(n.age+m.pose*((t+.5)/Y-.5)))**4),o=(e.n*Y+t)*4;f[o]=i,f[o+1]=e.y,t&&(_+=i-g),g=i,l=Math.min(l,i),u=Math.max(u,i)}let v=(s?1:F(.12,.62,o))*(1-F(0,.8,c)),y=F(.15,.5,o)*Math.exp(-Math.max(0,n.age-i-.5*m.duree)/m.fondu),b=n.vise<0?0:Math.exp(-(((n.vise-.06-e.rang*.026)/.09)**2)),x=n.lumiere*F(0,.5,o)*(1+m.eclat*y)*(1+1.1*b)*(1-F(.15,1,c)),S=e.case.w*e.e/2,C=e.case.h*e.e/2;d.set([l-S,e.y-C,u-l+2*S,2*C,e.n,e.e,x,.6+(.34+.06*n.chaleur)*v,e.case.x,e.case.y,e.case.w,e.case.h,_,0,m.flou*(1-v)**1.2,0],h++*16)}h&&(e.enable(e.BLEND),e.blendFuncSeparate(e.ONE,e.ONE,e.ZERO,e.ONE),e.useProgram(r.p),e.bindVertexArray(a),e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,d.subarray(0,h*16),e.DYNAMIC_DRAW),e.uniform2f(r.u.uPage,t.W,t.H),e.uniform2f(r.u.uTaillePlanche,n.w,n.h),e.uniform1f(r.u.uPixel,1/o),[[`uPlanche`,s],[`uFlous`,c],[`uPoses`,l]].forEach(([t,n],i)=>{e.activeTexture(e.TEXTURE0+i),e.bindTexture(e.TEXTURE_2D,n),e.uniform1i(r.u[t],i)}),e.texSubImage2D(e.TEXTURE_2D,0,0,0,Y,u.length,e.RGBA,e.FLOAT,f),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,h),e.disable(e.BLEND),e.bindVertexArray(null))}return{placer:p,dessiner:m,pret:r.pret,fin(){e.deleteProgram(r.p),e.deleteBuffer(i),e.deleteVertexArray(a);for(let t of[s,c,l])t&&e.deleteTexture(t)}}}var De=(e,t,n)=>Math.min(n,Math.max(t,e)),Oe=(e,t)=>e/t<1.12?`droit`:t<520?`bas`:`large`,ke=393/852,Ae=23.7;function je(e,t,n,r,i){let a=(e,t,n,r=0)=>({x:e,y:t,corps:n,ancre:r}),o=(e,t,n)=>({x:e,y:t,l:n,h:n*9/16}),s=(e,t,n)=>({x:e,y:t,l:n,h:n/ke});if(e===`large`){let e=Math.max(70,98*r),c=Math.max(84,116*r),l=n-e-c,u=Math.min(l*16/9,t-2*Math.max(i,58)),d=u*9/16,f=e+(l-d)/2,p=f+d+(n-f-d)*.5,m=(t-u)/2;return{premier:`pc`,pc:o(m,f,u),tel:s((t-d*ke)/2,f,d*ke),rang:{gauche:m,large:u,y:p},titre:a(m,p-Math.max(12,14*r),Math.min(Math.max(15,20*r),((u-14*Math.max(14,18*r)-80*r)/2-18)/Ae),-1)}}if(e===`droit`){let e=84*r,i=e+Math.max(35,34*r),c=i+24*Math.max(1,r),l=c+12*r,u=Math.min(430,Math.max(Math.min(t*.8,(n-78-l)*ke),Math.min(t*.66,300))),d=s((t-u)/2,l,u),f=Math.min(1100,t-88);return{premier:`tel`,haut:c,choix:{x:t/2,y:i},tel:d,pc:o((t-f)/2,l+Math.max(0,n-78-l-f*9/16)*.3,f),titre:a(t/2,e,Math.min(18*r,(t-36)/Ae))}}let c=13.5*r,l=250*Math.max(1,r),u=Math.min(t*.62,(n-98-22)*16/9,t-316),d=o((t-u)/2,108,u),f=Math.min(230,t*.3);return{premier:`pc`,haut:98,pc:d,tel:s((t-f)/2,108,f),choix:{x:t/2+(Ae*c+26)/2,y:74},titre:a(t/2-(l+26)/2,74,c)}}function Me(e,t,n=4){let r=Oe(e,t),i=(e,t,n,r=0)=>({x:e,y:t,corps:n,ancre:r});if(r===`droit`){let a=De(Math.min(e/390,t/844),.82,1.9),o=e/2,s=Math.max(48*a,44),c=t*.565+(n>4?-.8:(4-n)*.3)*s,l=n>4?Math.min(s,(t-62-c-73*a)/4):s,u=59.5*Math.min(e/390,t/700);return{forme:r,u:a,trou:{x:o,y:t*.255,rayon:u},page:{x:o,y:t*.02,rayon:u},ombre:[.08,.34,1,.86],menu:[i(o,c,20*a),...[0,1,2,3,4].slice(0,n).map(e=>i(o,c+73*a+e*l,14.5*a))],phrase:{x:o,y:c-62*a,corps:15.5*a,large:250*a,ancre:0},sous:i(o,c+26*a,13.5*a),titre:i(o,t*.235,18*a),texte:{gauche:Math.max(26,e*.09),haut:t*.235+40*a,large:e-2*Math.max(26,e*.09)},application:je(r,e,t,a)}}if(r===`bas`){let a=De(e/844,.78,1.3),o=e*.095,s=Math.max(44,t*.113),c=e*.57,l=n>4?Math.max(104*a,t-26-5.15*s):t*.5-s*(n>2?1.16:.7),u=n>4?Math.min(s,(t-24-l)/5.15):s;return{forme:r,u:a,trou:{x:e*.29,y:t*.45,rayon:o},page:{x:e*.07,y:t*.45,rayon:o},ombre:[.16,.44,0,.84],menu:[i(c,l,17*a,-1),...[0,1,2,3,4].slice(0,n).map(e=>i(c,l+(e+1.15)*u,12.5*a,-1))],phrase:{x:c,y:l-50*a,corps:13.5*a,large:250*a,ancre:-1},sous:i(c,l+21*a,12*a,-1),titre:i(e*.34,74,15*a,-1),texte:{gauche:e*.34,haut:100,large:e*.58},application:je(r,e,t,a)}}let a=Math.min(e/1920,t/1080),o=De(a,.6,1.8),s=Math.min(e/1920,a*1.3),c=Math.max(28,54*s),l=195.6*a,u=Math.max(13,18.5*o),d=Math.max(12.5,17*o),f=Math.max(15,22*o),p=560*s,m=p-u*10.4-24<f*13.2,h=t/768,g=m?[i(e/2,t-146*h,Math.max(19,30*o)),i(c+30,t-244*h,u,-1),i(e-c-30,t-244*h,u,1),i(c,t-296*h,d,-1),i(e-c,t-296*h,d,1)]:[i(e/2,t-172*o,Math.max(19,30*o)),i(e/2-p,t-232*o,u),i(e/2+p,t-232*o,u),i(c,t-322*o,d,-1),i(e-c,t-322*o,d,1)],_=m?112*h:128*o,v=14*o+22,y=Math.max(46,50*o),b=n%2?Math.max(0,v+2*y-_):0,x=g.slice(0,2*Math.floor(n/2)+1),S=n%2?[{...x[0],y:x[0].y-b},...x.slice(1,-1),i(e/2,t-v-y,u),x.at(-1)]:x,C=e*.385;return{forme:r,u:o,trou:{x:e/2,y:t*.375,rayon:l},page:{x:e*.13,y:t*.45,rayon:l},ombre:[.24,.5,0,.82],menu:S,phrase:{x:e/2,y:(m?t-198*h:t-238*o)-b,corps:f,ancre:0},sous:i(e/2,t-_-b,Math.max(13.5,17*o)),titre:i(C,t*.17,Math.max(18,27*o),-1),texte:{gauche:C,haut:t*.17+46*o,large:Math.min(e*.55,1e3*o)},application:je(r,e,t,o,c)}}var Ne=2.6,Pe=e=>ce.tour/Math.sqrt(Math.max(e,4.5)**3),Fe=(e,t)=>{let n=(e-t)%(2*Math.PI);return n>Math.PI?n-2*Math.PI:n<-Math.PI?n+2*Math.PI:n},Ie=[ee,K];function Le(e){let t=q(e,...Ie),n=e.createBuffer(),r=e.createVertexArray();e.bindVertexArray(r),e.bindBuffer(e.ARRAY_BUFFER,n),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,16,0),e.vertexAttribDivisor(0,1),e.bindVertexArray(null);let i=new Float32Array(768),a=[],o=null;return{pret:t.pret,toucher(e,t,n,r){if(!e){o=null;return}let i={a:e[0],s:Math.log(e[1]/4.5),large:t,force:n,t:r},s=o?Fe(i.a,o.a):0,c=o?i.s-o.s:0,l=Math.hypot(s,c),u=o&&l<1.4&&r-o.t<.25;if(u&&l<t*.5&&r-o.t<.07)return;let d=u?Math.min(14,Math.max(1,Math.round(l/(t*.5)))):1;for(let e=1;e<=d;e++)a.push(u?{...i,a:o.a+s*e/d,s:o.s+c*e/d,large:o.large+(t-o.large)*e/d}:i);a=a.filter(e=>r-e.t<Ne).slice(-96),o=i},dessiner(o,s){let c=0;for(let e of a){let t=o-e.t;if(t<0||t>=Ne)continue;let n=e.force*Math.min(1,t/.09)*(1-t/Ne)**2.4,r=Fe(e.a+Pe(4.5*Math.exp(e.s))*t,s),a=e.large*(1+.5*t);i.set([r,e.s,a,n],c++*4),Math.abs(r)>Math.PI-3*a&&i.set([r-Math.sign(r)*2*Math.PI,e.s,a,n],c++*4)}c&&(e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),e.useProgram(t.p),e.bindVertexArray(r),e.bindBuffer(e.ARRAY_BUFFER,n),e.bufferData(e.ARRAY_BUFFER,i.subarray(0,c*4),e.DYNAMIC_DRAW),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,c))},fin(){e.deleteProgram(t.p),e.deleteBuffer(n),e.deleteVertexArray(r)}}}var Z={D:34,el:14,az:5.46,roll:-5},Re=2.2,ze=3.4,Be=2.4,Q={rayon:1.102,x:.039,y:-.016},Ve=3.2,He=10,Ue={douce:e=>e*e*(3-2*e),arrive:e=>1-(1-e)**3,suit:e=>1-(1-e)**3*(1+3*e)},We=Math.PI/180,$=(e,t,n)=>e+(t-e)*n,Ge=e=>Math.min(1,Math.max(0,e));function Ke({dossier:e,liste:t,leger:n=!1,police:r=`Michroma`}){j(`table`,`tracer`),Ce(t.map(e=>e.texte),r),oe(e,n),pe({leger:n,autres:[Te,Ie]})}async function qe(e,{dossier:t,liste:n,leger:r=!1,police:i=`Michroma`,patient:a=!1,surPlaces:o=()=>{},surPerte:s=()=>{}}){let c=a?()=>new Promise(e=>setTimeout(e,12)):()=>{},[l,u]=await Promise.all([j(`table`,`tracer`),Ce(n.map(e=>e.texte),i)]),d=document.createElement(`canvas`);e.append(d);let f=null;try{f=me(d,{table:l,dossier:t,leger:r,souffler:c})}catch(e){console.warn(`trou noir`,e)}if(!f)return d.remove(),null;let{gl:p}=f;d.addEventListener(`webglcontextlost`,s),await c();let m=Ee(p,l,u),h=Le(p),g=0,_={present:0,matiere:1,approche:0,page:0,ecran:0,plonge:0},v={},y=(e,t,n,r=`douce`,i=null,a=!1)=>{v[e]={de:_[e],a:t,t0:g,duree:n,courbe:Ue[r],fini:i,r0:a&&performance.now()}},b=()=>{for(let[e,t]of Object.entries(v)){let n=Ge((t.r0?(performance.now()-t.r0)/1e3:g-t.t0)/t.duree);_[e]=$(t.de,t.a,t.courbe(n)),n>=1&&v[e]===t&&(delete v[e],t.fini?.())}},x=[],S=-1/0,C=()=>{x=x.filter(e=>(g-e.t0)*e.rythme<3.6)};function w(e,t=1){return C(),x.length>1||x.length&&g-x.at(-1).t0<.6?!1:(x.push({t0:g,force:e,rythme:t}),S=g,!0)}let T=n.map(e=>({...e,l:1,chaleur:0,vise:-1,parti:-1,ne:null})),E=n.filter(e=>e.role===`menu`).map(e=>e.id).slice(0,5),D=null,O=null,k=null,A=null;function M(){let e=d.offsetWidth,t=d.offsetHeight;if(!e||!t)return;D={...Me(e,t,E.length-1),W:e,H:t};let n=T.filter(e=>e.role!==`menu`||E.includes(e.id));for(let e of n)Object.assign(e,e.role===`menu`?D.menu[E.indexOf(e.id)]:{...e.id===`titre-application`?D.application.titre:D.titre,passe:.35});m.placer(n,{...Z,...D.trou},e,t),o(n,D)}let N=e=>e.ne&&e.parti<0,P=(e,t=g)=>{e.ne&&(e.parti<0||e.parti>t)&&(e.parti=t)};function I(e,{force:t=1,rythme:n=1,delai:r=0}={}){O=null;let i=T.filter(t=>e.includes(t.id)&&!N(t));T.forEach(t=>{e.includes(t.id)||P(t)}),i.length&&(S=g+r,C(),x=[...x.slice(-1),{t0:S,force:t,rythme:n}],i.forEach(e=>Object.assign(e,{ne:x.at(-1),parti:-1})))}let L=e=>({age:e.ne?(g-e.ne.t0)*e.ne.rythme:-1,lumiere:Ve*e.l,chaleur:e.chaleur,vise:e.vise<0?-1:g-e.vise,parti:e.parti<0?-1:g-e.parti}),R={x:0,y:0,present:!1,force:0,vx:0,vy:0};function z(e){if(g+=e,b(),(!D||D.W!==d.offsetWidth||D.H!==d.offsetHeight)&&M(),!D)return;let{W:t,H:n}=D,r=1-Math.exp(-e*8);for(let e of T)e.l=$(e.l,e.id===O?1.5:O?.5:1,r),e.chaleur=$(e.chaleur,+(e.id===O),r);_.approche===1&&!_.plonge&&!_.ecran&&g-S>He&&w(.34,.75);let i=1-_.approche,a=1-Math.exp(-e*1.9);R.vx=$(R.vx,R.present?R.x/t*2-1:0,a),R.vy=$(R.vy,R.present?R.y/n*2-1:0,a);let o=_.plonge**2.1*(1.55-.55*_.plonge),s=F(0,.75,_.plonge),c={D:Z.D+27*i,el:Z.el-9.5*i,roll:Z.roll+3*i},{x:l,y:u}=D.trou,p=0,v=1;if(k&&i){let e=D.trou.rayon/k.rayon,t=e**_.approche,n=Z.D*e,r=n/t,i=(t-1)/(e-1),a=$(n*Math.sin(Re*We),Z.D*Math.sin(Z.el*We),(n-r)/(n-Z.D));c={D:r,el:Math.asin(a/r)/We,roll:Z.roll*_.approche},l=$(k.x,l,i),u=$(k.y,u,i),p=1-F(2.2,6.2,c.el),v=Math.max(F(70,130,k.rayon*t*Math.min(2,window.devicePixelRatio||1)),F(.85,1,_.approche))}let y=c.D*(4.35/Z.D)**o,C=k?_.approche:1,E=c.el,j=c.roll;if(l=$(l,D.page.x,_.page),u=$(u,D.page.y,_.page),A&&_.ecran){let e=A.rayon/Q.rayon;y=$(y,Z.D*D.trou.rayon/e,_.ecran),l=$(l,A.x-Q.x*e,_.ecran),u=$(u,A.y-Q.y*e,_.ecran),E=$(E,ze,_.ecran),j=$(j,0,_.ecran),C*=1-_.ecran}let N={D:y,x:$(l,t/2,s),y:$(u,n/2,s),el:E+1.3*R.vy*C*(1-_.plonge)+4*o,az:Z.az-16*i+3.4*R.vx*C+26*_.page+34*_.ecran+42*o,roll:j-7*o,rayon:D.trou.rayon*Z.D/y};if(R.force=$(R.force,R.present&&!_.plonge?1:0,1-Math.exp(-e*10)),R.present&&R.force>.02){let e=f.sous(R.x,R.y),t=e&&f.sous(R.x+5,R.y),n=t?Math.hypot(Math.atan2(Math.sin(t[0]-e[0]),Math.cos(t[0]-e[0])),Math.log(t[1]/e[1]))/5*44*Math.max(.75,D.u):.05;h.toucher(e,Math.min(.2,Math.max(.018,n)),.16*R.force,g)}else h.toucher(null);f.dessiner(N,g,{present:_.present*(1-F(.9,1,_.plonge)),gain:_.matiere*(1-.4*o)*(k?1+1.2*i**2:1),eveil:_.ecran?_.matiere:1,bas:p,fil:v,ombre:[...D.ombre.slice(0,3),D.ombre[3]*_.page],ondes:x.map(e=>B((g-e.t0)*e.rythme,e.force*(1-_.plonge))).filter(Boolean).slice(0,2),remous:e=>h.dessiner(g,e),dessus:e=>m.dessiner({page:e,k:e.k,etat:L})})}let V=0,H=0,U=0,W=e=>{H=requestAnimationFrame(W);let t=Math.min(.05,(e-U)/1e3);U=e,z(t),f.regler(t)},G=e=>{cancelAnimationFrame(H),H=0,e&&(U=performance.now(),H=requestAnimationFrame(W))},ee=!0,K=Promise.all([f.programmes,m.pret,h.pret]);for(let e of[K,f.pret])e.catch(()=>{});return{moteur:f,image:z,marche:G,peut:K,pret:f.pret,get t(){return g},async chauffer(){M(),await c(),ee&&(T.forEach(e=>{e.ne={t0:-9,rythme:1}}),h.toucher([0,9],.05,.01,g),z(0),p.readPixels(0,0,1,1,p.RGBA,p.UNSIGNED_BYTE,new Uint8Array(4)),T.forEach(e=>{e.ne=null}))},arriver(e,{depuis:t=null}={}){if(E=e,M(),t&&f.matiere){let n=t.rayon/Q.rayon;k={x:t.x-Q.x*n,y:t.y-Q.y*n,rayon:n},y(`present`,1,.4),y(`approche`,1,Be,`suit`),I(e,{rythme:1.5,delai:.75});return}let n=()=>y(`approche`,1,2.6,`arrive`);if(I(e,{rythme:1.5,delai:.1}),f.matiere){y(`present`,1,.9),n();return}y(`present`,1,.3),_.matiere=0,f.pret.then(()=>{y(`matiere`,1,1.7),n(),w(.9)}).catch(()=>{})},montrer(e,{page:t=!1,ecran:n=null}={}){n?(A=n,y(`ecran`,1,1.5,`douce`,null,!0)):_.ecran&&(y(`ecran`,0,1.7,`douce`,null,!0),y(`matiere`,1,.7,`douce`,null,!0)),t!==(_.page>0&&v.page?.a!==0)&&y(`page`,+!!t,1.7),I(e,{force:t?.55:.9,rythme:1.6,delai:.3})},ceder:()=>{V=g,y(`matiere`,0,.4,`douce`,null,!0)},get eteinte(){return _.matiere===0&&g-V>1.8},viser(e){if(e===O)return;O=e;let t=T.find(t=>t.id===e);t&&(t.vise=g,S=g)},bouger(e,t){Object.assign(R,{x:e,y:t,present:!0}),S=Math.max(S,g-He+4)},lever(){R.present=!1},toucher:()=>w(.85,1.15),plonger(e,t){O=null,T.forEach(t=>P(t,g+(t.id===e?.28:0))),y(`plonge`,1,1.7,`douce`,t)},fin(){ee=!1,G(!1),d.removeEventListener(`webglcontextlost`,s),m.fin(),h.fin(),f.fin(),p.getExtension(`WEBGL_lose_context`)?.loseContext(),d.remove()}}}var Je={accueil:[`decouvrir`,`Découvrir ECHOID`],pause:[`reprendre`,`Reprendre`],fin:[`essayer`,`Je veux l’essayer`]},Ye=[[`ecouter`,`L’écouter répondre`],[`appels`,`Vos appels manqués`],[`sait`,n.sait.titre],[`application`,n.application.mot],[`questions`,n.questions.titre]],Xe={ecouter:`essai`,appels:`estimation`},Ze=[...[...Object.values(Je),...Ye].map(([e,t])=>({id:e,texte:t,role:`menu`})),...Object.entries(n).map(([e,{titre:t}])=>({id:`titre-${e}`,texte:t,role:`titre`})),{id:`titre-suite`,texte:n.sait.suite.titre,role:`titre`}],Qe=()=>window.matchMedia?.(`(pointer: coarse)`).matches||Math.min(window.innerWidth,window.innerHeight)<600,$e=()=>({dossier:`./media/trounoir`,liste:Ze,leger:Qe()}),et=()=>e()?.then(()=>document.fonts.load(`96px Michroma`,`ÉÊ’`)).catch(()=>{})??Promise.resolve(),tt=()=>et().then(()=>Ke($e())).catch(()=>{});export{Ye as AUTRES,Xe as ECRAN,Je as PREMIERS,Me as n,et as polices,tt as preparerMenu,$e as reglages,qe as t};