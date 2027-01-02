// Les calculs de lumière de l'image validée, repris au caractère près : l'horizon, la perle, les lueurs, les étoiles, les traits, la pellicule.
export const TETE = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const float PI = 3.14159265358979;
uvec3 pcg3(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
float sst(float a, float b, float x) { x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
// la force du faisceau à la distance x du centre (en rayons de l'ombre) : pleine aux pieds de l'arche, encore vive aux bords de l'écran
float porte(float x, vec4 l, float coeur) { float a = abs(x); return (a < 1.1 ? mix(coeur, 1., sst(.35, 1.1, a)) : 1. / (1. + pow((a - 1.1) / l.y, l.z))) * (1. - .16 * tanh(x * .7)); }
vec3 teinte(float x) { return mix(vec3(.20, .48, 1.), vec3(.32, .36, 1.), sst(.3, 3.4, x)); }
// le bleu du film, du violet sombre au blanc
vec3 couleur(float t) {
  vec3 c = mix(vec3(.04, .02, .11), vec3(.17, .09, .48), clamp(t / .20, 0., 1.));
  c = mix(c, vec3(.15, .19, .86), clamp((t - .20) / .16, 0., 1.)); c = mix(c, vec3(.11, .31, 1.), clamp((t - .36) / .14, 0., 1.));
  c = mix(c, vec3(.27, .55, 1.), clamp((t - .50) / .16, 0., 1.)); c = mix(c, vec3(.67, .83, 1.), clamp((t - .66) / .18, 0., 1.));
  return mix(c, vec3(.97, .98, 1.), clamp((t - .84) / .16, 0., 1.));
}
`

export const FAISCEAU = `// le faisceau : il part des pieds de l'arche et porte sa lumière jusqu'aux bords de l'écran (x, y en rayons de l'ombre, y vers le haut)
vec3 ligne(vec2 p, float grain) {
  float a = porte(p.x, uLigne, uCoeur), w = uLigne.w * (.72 + .28 * a);
  float s = max(w, .42 * grain), y = p.y - uLigne.w * .8, net = w / s * exp(-.5 * y * y / (s * s));
  vec3 t = teinte(p.x);
  return uLigne.x * a * (net * mix(t, vec3(.94, .97, 1.), clamp(a * 1.25 - .08, .12, 1.)) + t * (uHalo.x * exp(-abs(y) / uHalo.y) + uHalo.z * exp(-abs(y) / uHalo.w)));
}
// l'instant présent : un point net posé sur le faisceau, avec sa lueur verticale, comme un laser bien réglé
vec3 instant(vec2 p, float grain) {
  if (uInstant.y <= 0.) return vec3(0.);
  vec2 e = p - vec2(uInstant.x, uLigne.w * .8); float d = length(e), f = max(.0018, .42 * grain), v = max(e.y, 0.) / uInstant.z, bas = e.y < 0. ? exp(e.y / .004) : 1.;
  float trait = .0018 / f * exp(-.5 * e.x * e.x / (f * f)) * pow(max(1. - v, 0.), 2.) * bas, voile = exp(-abs(e.x) / .016) * pow(max(1. - v, 0.), 3.) * bas;
  return uInstant.y * (vec3(1.) * (1. - sst(uInstant.w - .8 * grain, uInstant.w + .8 * grain, d)) + vec3(.80, .91, 1.) * (.20 * trait + .10 * exp(-abs(e.x) / .12 - abs(e.y) / .0035) + .10 * exp(-d / .011)) + vec3(.26, .53, 1.) * (.030 * voile + .040 * exp(-d / .034)));
}
// la perle : elle fait le tour de l'anneau ; quand elle touche l'horizon, le client arrive
vec3 perle(vec2 p, float grain) {
  if (uPerle.z <= 0.) return vec3(0.);
  float r = length(p), an = acos(clamp(dot(p / r, uPerle.xy), -1., 1.)); vec2 e = p - uPerle.xy * uPerle.w; float s = max(.0040, .55 * grain), l = max(.0030, .5 * grain), f = (r - uPerle.w) / l, d2 = dot(e, e);
  float bague = sst(-.001, .004, p.y) * exp(-.5 * f * f) * (.9 * exp(-an / .16) + .30 * exp(-an / .75) * step(p.x * uPerle.y - p.y * uPerle.x, 0.) + .10 * exp(-an / .5));
  return uPerle.z * (vec3(1.) * exp(-.5 * d2 / (s * s)) + vec3(.70, .85, 1.) * (bague * .16 + .050 * exp(-sqrt(d2) / .010)) + vec3(.24, .50, 1.) * .011 * exp(-sqrt(d2) / .045));
}
`
export const HALO = `uniform vec4 uLueurs[4], uAura; uniform vec3 uAura2; uniform float uAllonge[4];
vec3 halo(vec2 p) { vec3 s = vec3(0.); for (int i = 0; i < 4; i++) { if (uLueurs[i].w <= 0.) continue; vec2 m = p - uLueurs[i].xy; m.x = sign(m.x) * max(abs(m.x) - uAllonge[i], 0.); float R = uLueurs[i].z, d = length(m), u = (d - R) / R, a = 1. - uAura2.z * m.x / max(d, 1e-3), I;
  if (u > 0.) I = uAura.x * exp(-u / .055) + uAura.y * exp(-u / uAura.z) + uAura.y * .11 * exp(-u / (uAura.z * 3.2)); else I = uAura.x * exp(u / .05) + uAura.y * exp(u / uAura2.x) + uAura2.y;
  I *= a * uLueurs[i].w; s += I * mix(vec3(.12, .38, 1.), vec3(.86, .94, 1.), sst(.10, 1.5, I)); } return s; }
`
export const ETOILES = `uniform sampler2D uCalme; uniform vec4 uAstres, uMiroir; uniform float uHorizon, uCx, uR;   // force, hauteur de la rivière, haut du ciel, déviation ; reflet : force, portée, étirement, rides
float bosse(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); vec4 a; for (int k = 0; k < 4; k++) a[k] = float(pcg3(uvec3(uvec2(ivec2(i) + ivec2(k & 1, k >> 1) + 4096), 77u)).x) / 4294967295.; return mix(mix(a.x, a.y, f.x), mix(a.z, a.w, f.x), f.y); }
// une couche : maille, finesse, éclat, loi, plafond, hauteur, part du ciel haut
vec3 couche(vec2 q, vec2 flou, uint g, float M, float fin, float F0, float loi, float cap, float H, float fond) {
  float E2 = pow(uAstres.w * uR, 2.), r2 = max(dot(q, q), 1.); vec2 s = q * (1. - E2 / r2), inv = 1. / (fin + flou); ivec2 b = ivec2(floor(s / M)); vec3 c = vec3(0.); float perte = fin * inv.x * pow(fin * inv.y, .55);
  for (int j = -2; j <= 2; j++) for (int i = -1; i <= 1; i++) {
    uvec3 h = pcg3(uvec3(uvec2(b + ivec2(i, j) + 4096), g)), h2 = pcg3(h + 5u); vec3 a = vec3(h) / 4294967295., d = vec3(h2) / 4294967295.;
    vec2 p = (vec2(b + ivec2(i, j)) + a.xy) * M; float rb = max(length(p), 1e-3), ri = .5 * (rb + sqrt(rb * rb + 4. * E2)); vec2 im = p / rb * ri, e = q - im; if (im.y < 2.) continue;
    float dens = (fond * uAstres.z + exp(-im.y / (H * uAstres.y))) * (.10 + 1.6 * sst(.34, .70, bosse(im / vec2(230., 84.) + float(g)) * .62 + bosse(im / vec2(74., 30.) + 13.) * .38)); if (d.y > dens) continue;
    float F = min(F0 * pow(a.z + .0015, -loi), cap); vec2 n = e * inv;
    c += F * perte * (exp(-.5 * dot(n, n)) + .026 * sst(.5, 3., F) * exp(-length(n) / 4.)) * (d.z < .14 ? vec3(.74, .74, 1.) : mix(vec3(.58, .76, 1.), vec3(.84, .92, 1.), sst(.25, .95, d.z)));
  }
  return c;
}
vec3 champ(vec2 q, vec2 flou) { return uAstres.x * (couche(q, flou, 17u, 8., .40, .040, .55, .6, 62., .012) + couche(q, flou, 29u, 23., .50, .080, .75, 1.8, 110., .05) + couche(q, flou, 43u, 92., .66, .95, .50, 4., 190., .22)); }
vec3 etoiles(vec2 px, sampler2D ciel, vec2 T) {
  vec2 q = vec2(px.x - uCx, uHorizon - px.y); float calme = textureLod(uCalme, px / T, 0.).r; if (calme < .004) return vec3(0.); float y = abs(q.y), haut = uHorizon - y; if (haut < 0.) return vec3(0.);
  vec3 fond = textureLod(ciel, vec2(px.x / T.x, 1. - haut / T.y), 0.).rgb; float nuit = exp(-max(fond.r, max(fond.g, fond.b)) * mix(48., 7., exp(-y / 60.))) * sst(1.04, 1.16, length(vec2(q.x, y)) / uR); if (nuit < .004) return vec3(0.);
  if (q.y > 0.) return champ(q, vec2(0.)) * nuit * calme * sst(1., 5., q.y);
  float v = 22. * log(1. + y / 9.), rides = mix(1., .18 + 1.65 * sst(.30, .70, bosse(vec2(q.x / (6. + .30 * y), v))), sst(4., 30., y) * uMiroir.w), f = uMiroir.z * y;
  return champ(vec2(q.x, y), vec2(f * .10, f)) * nuit * calme * uMiroir.x * exp(-y / uMiroir.y) * (1. - sst(uMiroir.y * 1.1, uMiroir.y * 2.5, y)) * rides * sst(1., 5., y);
}
`
export const LUMIERE = `${TETE}
out vec4 sortie; uniform vec2 uEcranT; uniform float uDpr, uEpais; uniform vec4 uBouts, uForce; uniform vec3 uSuit, uTrous[24]; uniform int uN;      // uTrous : le fil passe derrière les mots (où, sur quelle demi-largeur, combien il s'y efface), sa lueur reste d'un seul tenant ; uSuit : le reflet glisse le long du trait avec la main (où, sur quelle largeur, combien)
void main() {
  vec2 p = gl_FragCoord.xy / uDpr; p.y = uEcranT.y - p.y; vec2 a = uBouts.xy, ab = uBouts.zw - a, ap = p - a; float L2 = dot(ab, ab), t = L2 > 0. ? clamp(dot(ap, ab) / L2, 0., 1.) : 0.;
  vec2 e = ap - ab * t; float d = length(e) - uEpais, g = .62 / uDpr, l = max(d, 0.), noyau = 1. - sst(-g, g, d); vec3 blanc = vec3(.90, .95, 1.), bleu = vec3(.20, .47, 1.);
  float libre = 1.; for (int i = 0; i < uN; i++) libre *= 1. - uTrous[i].z * (1. - sst(uTrous[i].y + 2., uTrous[i].y + 12., abs(p.x - uTrous[i].x)));
  sortie = vec4(uForce.x * noyau * libre * blanc * (1. - .30 * sst(-uEpais, uEpais, e.y)) + uForce.y * mix(.62, 1., libre) * bleu * (1. - uForce.w * sst(0., 1.5, e.y)) * (uForce.w > 0. ? 1.25 * sst(0., .30, t) * sst(0., .30, 1. - t) : 1.) * (exp(-l / uForce.z) + .28 * exp(-l / (uForce.z * 3.6))), 1.);
  if (uSuit.z > 0.) { float s = (p.x - uSuit.x) / uSuit.y; sortie.rgb *= mix(1., .16 + 1.5 * exp(-.5 * s * s), uSuit.z); }
}`
// la lumière qui porte une nouvelle : une tête nette et une traîne qui s'éteint, d'un seul tenant (x, y, force de chaque point)
export const COMETE = `${TETE}
out vec4 sortie; uniform vec2 uEcranT; uniform float uDpr, uVive; uniform vec3 uPoints[28]; uniform int uN;
void main() {
  vec2 p = gl_FragCoord.xy / uDpr; p.y = uEcranT.y - p.y; float g = .62 / uDpr, coeur = 0., voile = 0.;
  for (int i = 0; i < uN - 1; i++) { vec2 a = uPoints[i].xy, ab = uPoints[i + 1].xy - a, ap = p - a; float L2 = dot(ab, ab), t = L2 > 0. ? clamp(dot(ap, ab) / L2, 0., 1.) : 0., d = length(ap - ab * t), f = mix(uPoints[i].z, uPoints[i + 1].z, t), e = .2 + .7 * f; coeur = max(coeur, f * f * (1. - sst(e - g, e + g, d))); voile = max(voile, f * f * (exp(-d / 3.2) + .24 * exp(-d / 12.))); }
  float d = length(p - uPoints[uN - 1].xy); coeur += 1.2 * (1. - sst(1.9 - g, 1.9 + g, d)); voile += .8 * exp(-d / 4.5) + .22 * exp(-d / 17.);
  sortie = vec4(uVive * (2.5 * coeur * vec3(.90, .95, 1.) + .34 * voile * vec3(.20, .47, 1.)), 1.);
}`
// la lumière que le verre rassemble et pose sur le sol devant lui : vive contre son bord, elle s'ouvre et s'éteint en venant vers nous. Elle vit avec l'arche dont elle vient.
export const FLAQUE = `${TETE}
out vec4 sortie; uniform vec2 uEcranT, uCentre, uCorps; uniform float uDpr, uForce, uFeu; uniform sampler2D uVie;
float fen(float x, float a, float s) { return .5 * (tanh((x + a) / s) - tanh((x - a) / s)); }
void main() {
  vec2 px = gl_FragCoord.xy / uDpr; px.y = uEcranT.y - px.y; vec2 p = px - uCentre; float y = p.y - uCorps.y, d = max(y, 0.), dos = y < 0. ? exp(y / 16.) : 1., a = uCorps.x - uCorps.y * .45;
  float vie = dot(textureLod(uVie, vec2(.5 + (px.x / uEcranT.x - .5) * 1.7, .2), 0.).rgb, vec3(.33)); vie = .55 + 1.1 * vie / (vie + .9);
  vec3 c = fen(p.x, a, 6. + d * .5) * exp(-d / 3.6) * .62 * vie * vec3(.50, .76, 1.) + fen(p.x, a + 3., 13. + d * .8) * exp(-d / 13.) * .165 * vie * vec3(.17, .43, 1.) + fen(p.x, a + 10., 40. + d) * exp(-d / 34.) * .034 * vec3(.12, .34, 1.);
  c *= dos * sst(-uCorps.y, 0., y);
  // le bouton allumé éclaire le sol tout autour de lui
  if (uFeu > 0.) { vec2 e = vec2(p.x, y > -uCorps.y * .4 ? (y + uCorps.y * .4) * .9 : (y + uCorps.y * .4) * 1.7) / uCorps.y; float r = length(e); c = c * .8 + (.26 * exp(-r * r / 2.1) + .05 * exp(-r / 1.9)) * vec3(.13, .38, 1.); }
  sortie = vec4(c * uForce, 0.);
}`
// la lueur d'un objectif : des flous de plus en plus larges, faits l'un après l'autre
export const FLOU = `${TETE}
out vec4 sortie; uniform sampler2D uImage; uniform vec2 uPas; uniform float uBorne;
vec3 lis(vec2 p) { vec3 c = textureLod(uImage, p, 0.).rgb; return c * min(1., uBorne / max(max(c.r, max(c.g, c.b)), 1e-6)); }
void main() { vec2 t = 1. / vec2(textureSize(uImage, 0)), p = gl_FragCoord.xy * uPas; vec3 s = vec3(0.); float w = 0.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 o = vec2(x, y); float k = exp(-dot(o, o) * .32); s += lis(p + o * t * 1.1) * k; w += k; } sortie = vec4(s / w, 1.); }`
export const MONTE = `${TETE}
out vec4 sortie; uniform sampler2D uImage, uDessous; uniform vec2 uPas; uniform float uPart;
void main() { vec2 t = 1. / vec2(textureSize(uDessous, 0)), p = gl_FragCoord.xy * uPas; vec3 s = vec3(0.); float w = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float k = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); s += textureLod(uDessous, p + vec2(x, y) * t, 0.).rgb * k; w += k; } sortie = vec4(mix(textureLod(uImage, p, 0.).rgb, s / w, uPart), 1.); }`
export const FINIR = `${TETE}
out vec4 sortie; uniform sampler2D uImage, uLueur; uniform float uExpose, uLueurs, uPied; uniform vec2 uTaille;
void main() {
  vec2 p = gl_FragCoord.xy / uTaille; vec3 c = textureLod(uImage, p, 0.).rgb + textureLod(uLueur, p, 0.).rgb * uLueurs; c *= uExpose;
  float M = max(c.r, max(c.g, c.b)) + 1e-7; vec3 t = c / M;
  float L = 1. - exp(-M * 1.05); L = mix(L, M / (M + .62), .35);
  t = mix(t, vec3(1.), sst(.72, 1.02, L) * .72); c = t * L; c = c * c / (c + uPied);
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-7), vec3(1. / 2.4)) - .055, step(.0031308, c));
  vec3 g = vec3(pcg3(uvec3(uvec2(gl_FragCoord.xy), 7u))) / 4294967295., g2 = vec3(pcg3(uvec3(uvec2(gl_FragCoord.xy) + 911u, 3u))) / 4294967295.;
  c += (g + g2 - 1.) * (.6 / 255.); sortie = vec4(c, 1.);
}`
