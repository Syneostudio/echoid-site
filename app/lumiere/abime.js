// L'abîme : le trou noir d'ECHOID, version 21. Le même gaz en volume que gouffre.js (version 20, gardé tel quel), avec ce qui lui manquait :
// — du relief : chaque volute a un côté tourné vers le cœur, qui brille, et un côté dans l'ombre ; et un grain fin, net sur un grand écran ;
// — de la vie : les remous continuent de tourner dans la matière pendant qu'elle avance ;
// — un événement : une étoile tombe, la marée l'étire en un fil de lumière, le trou noir la déchire, et l'éclat rallume les nuages l'un après l'autre.
// La harpe (la lumière que la souris fait courir) est celle de cordes.js, au caractère près.
import { TETE } from './matieres.js'
import { creerCordes, HARPE } from './cordes.js'
import { ANNEAU, PROGRAMMES_TROU } from './trou.js'
import { PROGRAMMES_GOUFFRE } from './gouffre.js'

const LIGNES = 768, COLONNES = 256, ANGLE = 3.95, BC = 5.19615242, SERRE = .002, G0 = Math.log(1 + BC / SERRE), G1 = G0 + Math.log(1 + 60 / SERRE), LOIN = 45, RIN = 4.5, SMAX = 2.1848020, BANDES = 18, LARGE = 3.34, S0 = -.42, COEUR = 100, KEL = Math.sin(14 * Math.PI / 180), MORDANT = 2.2, DEDANS = .3726, HAUTE = 2.36
const SINUS = BC * Math.sqrt(1 - 2 / LOIN) / LOIN, FOC = ANNEAU / (SINUS / Math.sqrt(1 - SINUS * SINUS))          // (l'anneau reste exactement à sa place)
const f = (x) => (Number.isInteger(x) ? x + '.' : String(x))
const COMMUN = `${TETE}
const float RIN = 4.5, SMAX = 2.1848020, PLONGE = 3.1, FMAX = .0566527777, BC = ${BC}, LOIN = ${f(LOIN)}, FOC = ${f(FOC)}, LARGE = ${LARGE}, S0 = ${S0}, S1 = PI, COEUR = ${f(COEUR)}, KEL = ${KEL}, MORDANT = ${MORDANT}, DEDANS = ${DEDANS}, HAUTE = ${HAUTE};          // (la carte de la matière va du bord de l'ombre, DEDANS sous le bord du disque, jusqu'au bout des ailes)
float tourne(float r) { return pow(r * r + COEUR, -.75); }          // la course de la matière : vive près du trou noir, lente au loin
// La lumière étire dix fois la matière en haut de l'arche, et deux fois à peine à ses pieds. Tout est donc rangé selon l'angle tel qu'on le voit, et non selon l'angle vrai : la carte est aussi fine partout
float vu_(float a) { return atan(sin(a), KEL * cos(a)); }
float vrai(float p) { return atan(KEL * sin(p), cos(p)); }
`
// ——— La matière, une fois pour toutes : des remous l'emportent, la rotation l'étire en plumes ———
const HASARD = `float h(ivec3 p) { return float(pcg3(uvec3(p + 8192)).x) / 4294967295.; }
float val(vec3 p) { ivec3 i = ivec3(floor(p)); vec3 f = p - vec3(i); f = f * f * f * (f * (f * 6. - 15.) + 10.); const ivec2 e = ivec2(0, 1);
  return mix(mix(mix(h(i), h(i + e.yxx), f.x), mix(h(i + e.xyx), h(i + e.yyx), f.x), f.y), mix(mix(h(i + e.xxy), h(i + e.yxy), f.x), mix(h(i + e.xyy), h(i + e.yyy), f.x), f.y), f.z); }
float fb(vec3 p, int n) { float s = 0., a = 1.; for (int k = 0; k < n; k++) { s += a * (val(p) - .5); a *= .5; p = p.yzx * 2.03 + vec3(17.1, 5.3, 11.7); } return s; }`
const REMOUS = `${COMMUN}
out vec4 sortie; uniform vec2 uTaille; uniform vec4 uRemous;
${HASARD}
float psi(vec2 q) { vec3 P = vec3(cos(q.x), sin(q.x), q.y); return uRemous.x * val(P * 2.3 + 40.) + uRemous.y * val(P.yzx * 4.9 + 11.) + uRemous.z * val(P.zxy * 10.3 + 73.) + uRemous.w * val(P * 21.7 + 5.); }
void main() { vec2 p = gl_FragCoord.xy / uTaille, q = vec2(p.x * 2. * PI, S0 + p.y * S1), e = vec2(.006, 0.); sortie = vec4(psi(q + e.yx) - psi(q - e.yx), psi(q - e.xy) - psi(q + e.xy), 0., 0.) / .012; }`
const PLUMES = `${COMMUN}
out vec4 sortie; uniform vec2 uTaille; uniform vec3 uCourant; uniform sampler2D uRemousI;                    // durée, enroulement, grain
${HASARD}
void main() {
  vec2 p = gl_FragCoord.xy / uTaille, q = vec2(p.x * 2. * PI, S0 + p.y * S1); float dt = uCourant.x / 32.;
  for (int i = 0; i < 32; i++) { vec2 v = textureLod(uRemousI, vec2(q.x / (2. * PI), (q.y - S0) / S1), 0.).rg; q -= dt * (v - vec2(uCourant.y / uCourant.x * q.y, 0.)); }
  vec3 P = vec3(cos(q.x), sin(q.x), q.y), Q = P * uCourant.z; float fil = fb(P * 13. + 71., 4);
  sortie = vec4(.5 + 1.02 * fb(Q + 5., 7), .5 + 1.02 * (.55 * fb(Q + 5., 7) + .8 * fb(Q * 1.3 + 28., 6)), exp(-fil * fil / .0040), .5 + 1.2 * fb(P * 2.1 + 60., 4));
}`
// ——— La matière de cet instant. Là où la lumière l'étire, on prend des volutes deux fois, puis quatre fois plus étroites : elles y paraissent aussi rondes qu'aux pieds. Chaque taille a deux couches qui se relaient,
//      l'une naît quand l'autre s'efface ; plus la matière file vite sous nos yeux, plus elles vivent peu. Pendant sa vie, chaque couche continue de tourbillonner ———
const NAPPE = `${COMMUN}
out vec4 sortie; uniform vec2 uTaille, uAges[3], uPoids[3], uTours[3], uAgesG, uPoidsG, uToursG; uniform vec3 uPlume; uniform vec4 uMasse; uniform float uAllure, uChuteR, uBouillon, uNiveau; uniform sampler2D uPlumes, uEveil, uRemousI;
float a, s, r, o, tasse;
vec2 place(float m, float age, float tour) { return vec2(m * (a - o * age) / (2. * PI) + tour, (s + uChuteR * age - S0) / S1); }
vec4 lis(float m, float age, float tour) { float k = 1.5 * o * r * r / (r * r + COEUR) * age; vec2 q = place(m, age, tour); q -= uBouillon * age * textureLod(uRemousI, q, 0.).rg / vec2(2. * PI, S1); return textureGrad(uPlumes, q, vec2(m * LARGE / tasse / uTaille.x / (2. * PI), 0.), vec2(m * k * HAUTE / uTaille.y / (2. * PI), HAUTE / S1 / uTaille.y)); }
float grand(float m, float age, float tour) { return textureLod(uPlumes, place(m, age, tour), 2.).a; }
void main() {
  vec2 p = gl_FragCoord.xy / uTaille; float a0 = vrai((p.x - .5) * LARGE); a = a0 + PI; tasse = KEL / (KEL * KEL * cos(a0) * cos(a0) + sin(a0) * sin(a0)); float eveil = textureLod(uEveil, vec2(a / (2. * PI), (clamp((p.y * HAUTE - DEDANS) / SMAX, 0., 1.) * 127. + .5) / 128.), 0.).r; s = clamp(p.y * HAUTE - DEDANS + .10 * eveil, -DEDANS, HAUTE - DEDANS); r = RIN * exp(s); o = uAllure * tourne(r);
  float niveau = clamp(log2(tasse * uNiveau), 0., 2.), fil = 0., g = .5; vec2 n = vec2(.5);
  for (int i = 0; i < 3; i++) { float w = 1. - abs(niveau - float(i)); if (w <= 0.) continue; w = sin(w * PI * .5); float m = float(1 << i); vec4 A = lis(m, uAges[i].x, uTours[i].x), B = lis(m, uAges[i].y, uTours[i].y); n += w * ((A.rg - .5) * uPoids[i].x + (B.rg - .5) * uPoids[i].y); fil += w * w * (A.b * uPoids[i].x * uPoids[i].x + B.b * uPoids[i].y * uPoids[i].y); }
  for (int i = 0; i < 2; i++) { float w = 1. - abs(min(niveau * .6, 1.) - float(i)); if (w <= 0.) continue; w = sin(w * PI * .5); float m = float(1 << i); g += w * ((grand(m, uAgesG.x, uToursG.x) - .5) * uPoidsG.x + (grand(m, uAgesG.y, uToursG.y) - .5) * uPoidsG.y); }
  float masse = mix(uMasse.x, uMasse.y, sst(uMasse.z, uMasse.w, g)); masse = mix(1.15, masse, mix(.45, 1., sst(.25, .8, s)));
  vec2 D = max(exp(uPlume.x * (n - .5)) * masse * (1. - .3 * uPlume.y + uPlume.y * fil) - uPlume.z, 0.); sortie = vec4(min(pow(D, vec2(mix(.78, 1., sst(.05, .75, s)))), vec2(12.)), fil, eveil);
}`
// ——— La lumière du cœur, qui traverse la matière vers le dehors : derrière une plume, de l'ombre ; entre deux plumes, un rayon. Et la pente des grandes masses, dans les deux sens ———
const RAYONS = `${COMMUN}
out vec4 sortie; uniform vec2 uTaille; uniform vec4 uRayons; uniform float uBosse; uniform sampler2D uNappe;
float L(vec2 p) { return log(textureLod(uNappe, p, 4.).r + .25); }
void main() {
  vec2 p = gl_FragCoord.xy / uTaille; float s = max(p.y * HAUTE - DEDANS, 0.), t = 0.; for (int i = 0; i < 24; i++) { float q = s * (float(i) + .5) / 24.; t += textureLod(uNappe, vec2(p.x + uRayons.y * (s - q), (q + DEDANS) / HAUTE), uRayons.z + 1.1 * (s - q)).r; }
  sortie = vec4(clamp(exp(-uRayons.x * (t / 24. - uRayons.w) * s), .02, 1.8), clamp(uBosse * vec2(L(p + vec2(0., .03)) - L(p - vec2(0., .022)), L(p + vec2(.015, 0.)) - L(p - vec2(.015, 0.))), -1.2, 1.2), 1.);
}`
const { arche } = PROGRAMMES_TROU, BLOC_HARPE = arche.slice(arche.indexOf('if (uChant.y > 0.) {'), arche.indexOf("  }\n  // l'anneau de lumière"))
const ARCHE = `${COMMUN}
out vec4 sortie; uniform vec2 uCentre, uLoin, uLit, uPenche, uTon, uLieu; uniform vec3 uHaut, uFoyer, uFroid, uOrbite, uCouleur; uniform vec4 uPente, uNaitre, uBague, uEcho, uAstre, uPhare;
uniform float uR, uEl, H0, uForce, uChute, uFuite, uJour, uSouffle, uBrume, uVoix, uAnse, uCourse, uVif, uPas, uProche, uFrein, uFilm, uRasant, uDense; uniform sampler2D uChemins, uNappe, uRayon, uPlumes;
${HARPE}
vec2 chemin(float b, float a) { float x = b - BC, v = (sign(x) * log(1. + abs(x) / ${f(SERRE)}) + ${f(G0)}) / ${f(G1)}; return textureLod(uChemins, vec2((a * ${f((COLONNES - 1) / ANGLE)} + .5) / ${f(COLONNES)}, v), 0.).rg; }
// ce que la lumière traverse à une hauteur donnée du disque : le lieu, la chaleur, l'effet de sa course vers nous (P : angle, distance, éclat, chaleur ; Q : trajet, lumière reçue, bord, opacité)
float b, A, phc; vec3 e1, e2;
void lieu(float z, out vec4 P, out vec4 Q) {
  float ph = max(phc + asin(clamp(z * H0 / A, -.985, .985)), .02); vec2 uv = chemin(b, ph); float u = clamp(uv.x, .024, .32), v = uv.y, r = 1. / u, rr = max(r, RIN), sr = log(r / RIN); vec3 q = cos(ph) * e1 + sin(ph) * e2, t = -sin(ph) * e1 + cos(ph) * e2; float qq = max(dot(q.xy, q.xy), 1e-4), derr = max(-q.x, 0.) / sqrt(qq);
  float rp = RIN / rr, F = r > 6.125 ? rp * rp * rp * (1. - sqrt(rp)) / FMAX : pow(6.125 / r, uProche); vec3 Tv = -v / (u * u) * q + r * t; float tn = length(Tv) + 1e-9, rase = abs(Tv.z) / tn, rd = max(r, 5.), beta = min(inversesqrt(max(rd - 2., .05)), .95), cosk = dot(vec2(-q.y, q.x), -Tv.xy) / (sqrt(qq) * tn + 1e-9), g = max(1. + .6 * (sqrt(1. - beta * beta) / (1. - beta * cosk) * sqrt(max(1. - 2. / rd, .01)) - 1.), .05);
  P = vec4(atan(-q.y, -q.x * KEL), sr, log(max(F * pow(rp, uChute) * (1. + uFoyer.z * exp(-pow((r - uFoyer.x) / uFoyer.y, 2.))) * pow(g, uCouleur.x), 1e-7)), pow(F, .25) * pow(g, uCouleur.y) * mix(.64, .46, sst(.45, 1.2, sr)) * mix(.84, 1., sst(-.32, .25, sr)));
  Q = vec4(1. / max(rase, .12), pow(rp, uLit.y) * g * g * mix(.5, 1., sst(-.3, .35, sr)), (1. - sst(uLoin.x, uLoin.y, r)) * exp(-uFuite * derr * derr * max(sr - .45, 0.)), (.6 + 3. * sst(6., 11., rr)) * (1. - sst(16., 40., r)));
}
vec3 teint(float x) { vec3 c = mix(vec3(.055, .06, .62), vec3(.07, .24, 1.), sst(.0, .7, x)); c = mix(c, vec3(.20, .56, 1.), sst(.6, 1.9, x)); return mix(c, vec3(.62, .90, 1.), sst(1.8, 4.5, x)); }
// la lumière reçue par une pente (g) quand elle vient de la direction l
float face(vec2 g, vec3 l) { return max(l.z - dot(g, l.xy), 0.) * inversesqrt(1. + dot(g, g)); }
void main() {
  vec2 ou = (gl_FragCoord.xy - uCentre) / uR; float loin = length(ou), pied = ou.y, tour0 = atan(ou.x, ou.y); sortie = vec4(0., 0., 0., 1.); if (ou.y < -.02) return;
  float el = uEl * PI / 180.; e1 = vec3(cos(el), 0., sin(el)); vec3 haut = vec3(-sin(el), 0., cos(el)), d = normalize(-e1 + ou.x / FOC * vec3(0., 1., 0.) + ou.y / FOC * haut);
  float c = -dot(d, e1), s = max(sqrt(max(0., 1. - c * c)), 1e-5); b = LOIN * s / sqrt(1. - 2. / LOIN); e2 = normalize(d + c * e1);
  // où ce rayon traverse le disque, et de combien cet endroit change d'un point de l'écran au suivant
  A = sqrt(e1.z * e1.z + e2.z * e2.z) + 1e-6; phc = mod(atan(-e1.z, e2.z), PI); vec2 qm = chemin(b, phc); float rm = 1. / clamp(qm.x, .018, .33), sm = log(rm / RIN), fs = min(max(abs(dFdx(sm)), abs(dFdy(sm))), .2); vec3 qc = cos(phc) * e1 + sin(phc) * e2; float bm = atan(-qc.y, -qc.x);
  float pm = vu_(bm); vec2 uvm = vec2(pm / LARGE + .5, (sm + DEDANS) / HAUTE), gx = clamp(dFdx(uvm), -.03, .03), gy = clamp(dFdy(uvm), -.03, .03);
  vec3 col = vec3(0.), astre = vec3(0.); vec2 peau = vec2(0.); float toucher = 1e-4, doux = 0., tr = 1., vu = 1., front = 0., dense = 0., poids = 1e-4, gauche = -sin(tour0), tinte = 0.;
  if (uNaitre.x < 1.) { float tau = .66 * (1. - clamp(sm / 1.7, 0., 1.)) + .34 * pow(max(ou.y, 0.) / max(loin, 1e-3), 1.6), n = uNaitre.x * 1.22; vu = sst(tau - .01, tau + .16, n); front = exp(-pow((n - tau - .08) / .07, 2.)) * (1. - uNaitre.x); }
  // l'étoile suit sa course ; la marée l'étire ; à son passage au plus près, le trou noir la déchire (uAstre : l'heure, sa présence, sa longueur, sa finesse ; uOrbite : le plus près, à quel angle, sa vitesse)
  if (uAstre.y > 0.) {
    float D = tan(clamp(.5 * (bm - uOrbite.y), -1.45, 1.45)), tb = uOrbite.z * (D + D * D * D / 3.), y = sm - log(uOrbite.x * (1. + D * D) / RIN), q = tb - uAstre.x, gt = max(length(vec2(dFdx(tb), dFdy(tb))), 1e-5), gl = max(length(vec2(dFdx(y), dFdy(y))), 1e-5), pt = uR * .0058, l = uAstre.z * (q < 0. ? 1. : .4), w = max(uAstre.w, 1.1 * gl);
    float long_ = exp(-.5 * q * q / (l * l)), chaud = 1. + 1.6 * exp(-tb * tb / .10), noeuds = .55 + .9 * textureLod(uPlumes, vec2(q * .55 + .13, .41), 2.).r, r_ = length(vec2(q / gt, y / gl)) / pt, tete = 1. - sst(-.75, .05, uAstre.x);
    astre = uAstre.y * (long_ * noeuds * chaud * (vec3(.74, .91, 1.) * 7. * exp(-.5 * y * y / (w * w)) + vec3(.10, .36, 1.) * .5 * exp(-abs(y) / (.045 + 1.4 * w))) + tete * (vec3(.86, .95, 1.) * 30. * exp(-.5 * r_ * r_) + vec3(.24, .56, 1.) * 1.5 / (1. + pow(r_ / 4., 2.2)) * exp(-r_ / 40.))) * sst(.97, 1.03, loin);
    astre *= mix(vec3(.13, .40, 1.), vec3(1.), sst(.25, 2.2, max(astre.g, astre.b)));          // (quand elle faiblit, elle va vers le bleu, jamais vers le gris)
    float t0 = tour0 + uPhare.x; tinte = uAstre.y * exp(-.5 * t0 * t0 / .06) * sst(-1.6, -.1, uAstre.x) * exp(-max(uAstre.x, 0.) / .5);
  }
  // le trou noir retient son souffle pendant la chute ; puis l'écho : la lumière de l'éclat traverse les nuages et les rallume l'un après l'autre, nette devant, douce derrière
  float calme = 1., onde = 0.; if (uSouffle > 0.) { float d_ = (sqrt(max(rm * rm + uLieu.y * uLieu.y - 2. * rm * uLieu.y * cos(bm - uLieu.x), 0.)) - uEcho.x) / uEcho.y; calme = 1. - uSouffle * sst(-1.1, .3, d_); d_ /= d_ > 0. ? .4 : 1.6; onde = uEcho.z * exp(-.5 * d_ * d_); }
  float derm = max(-qc.x, 0.) / max(length(qc.xy), 1e-3), reste = (1. - sst(uLoin.x, uLoin.y, rm)) * exp(-uFuite * derm * derm * max(sm - .45, 0.));
  if ((ou.y < .16 || loin > .94) && vu > 0. && reste > .012) {
    float ici_ = textureLod(uNappe, uvm, 4.5).r; int N = int(max(uPas * clamp(.42 / A, .4, 1.) * mix(.62, 1.6, sst(6.2, 10.5, rm)) * mix(.65, 1., sst(.02, .2, reste)), 7.) + .5);          // (plus la matière est opaque, et plus le rayon la rase, plus il faut de pas)
    float fond = mix(2.2, .5, sst(.45, 1., sm)), etendue = 2.2 + fond, pn = 1. / float(N), ds = etendue * pn, sens = sign(cos(phc) * e2.z - sin(phc) * e1.z); vec3 lum = textureLod(uRayon, uvm, 0.).rgb; float jour = lum.x;
    // le chemin de la lumière dans l'épaisseur du disque est calculé en trois points, puis suivi pas à pas ; d'un pas au suivant, le filtre de la carte couvre exactement le chemin parcouru
    vec4 P0, P1, P2, Q0, Q1, Q2; lieu(-2.2, P0, Q0); lieu(-2.2 + .5 * etendue, P1, Q1); lieu(fond, P2, Q2);
    vec2 g1 = length(gx) < length(gy) ? gx : gy, g2 = length(gx) < length(gy) ? gy : gx, un = 1.1 * pn / vec2(LARGE, HAUTE), biais = vec2(-uPenche.x, uPenche.y) * sens * etendue * sst(.2, .8, sm);
    float haute = sst(.2, .8, sm), dresse = sst(.2, .9, sm), feu = 0., chaleur = 0., recu = 0., vif = 0., diffus = 0.;
    for (int i = 0; i < 40; i++) { if (i >= N || tr < .012) break;
      float x = (float(i) + .5) * pn, zr = sens * (-2.2 + etendue * x), leve = zr * haute; vec3 k = vec3((1. - x) * (1. - 2. * x), 4. * x * (1. - x), x * (2. * x - 1.)); vec4 P = P0 * k.x + P1 * k.y + P2 * k.z, Q = Q0 * k.x + Q1 * k.y + Q2 * k.z; vec2 ici = vec2((P.x - uPenche.x * leve) / LARGE + .5, (P.y + uPenche.y * leve + DEDANS) / HAUTE);
      // la matière à cette hauteur : une plume dense est aussi plus haute, elle se dresse au-dessus des creux
      vec2 pas = (P0.xy * (4. * x - 3.) + P1.xy * (4. - 8. * x) + P2.xy * (4. * x - 1.) + biais) * un; vec4 D = textureGrad(uNappe, ici, g1, dot(pas, pas) > dot(g2, g2) ? pas : g2); float Dn = mix(D.r, D.g, sst(-.6, 1.4, zr)), ep = mix(1., mix(.36, 1.25, sst(.15, 2.6, D.r)), dresse), g0 = exp(-.5 * zr * zr / (ep * ep)), rho = g0 * Dn, dl = ds * max(Q.x, 1.), k1 = max(.4 * uDense * max(Q.w, 0.) * rho * dl, 1e-4), a1 = exp(-k1), w = tr * dl * max(Q.z, 0.) * (1. - a1) / k1, e = pow(rho, MORDANT + .6 * D.a) * w, ch = exp(P.z) * (1. + 2.3 * D.a), re = max(Q.y, 0.), tou = tr * min(rho * dl, 1.);
      feu += e * ch; chaleur += e * ch * (P.w * (.84 + .30 * sqrt(min(Dn, 3.2))) + .08 * D.a); recu += e * re; vif += e * re * sqrt(rho); diffus += e; dense += rho * dl; poids += g0 * dl; toucher += tou; peau += tou * ici;
      tr *= a1;          // (une plume opaque cache ce qui est derrière elle, y compris à l'intérieur d'un même pas : sinon, on verrait les tranches)
    }
    // le relief : la pente de la matière, celle des grandes masses et celle des petites volutes ; la lumière du cœur la prend de côté
    peau /= toucher; const vec2 TN = vec2(2048., 1152.); vec2 tx = gx * TN, ty = gy * TN; float lod = clamp(.5 * log2(max(dot(tx, tx), dot(ty, ty)) + 1e-6), .6, 5.), ec = 1.35 * exp2(lod); vec4 net = textureGrad(uNappe, peau, gx, gy);
    float n0 = log(textureLod(uNappe, peau, lod).r + .15), nf = log(textureLod(uNappe, peau + vec2(ec / TN.x, 0.), lod).r + .15), ns = log(textureLod(uNappe, peau + vec2(0., ec / TN.y), lod).r + .15), moyen = textureLod(uNappe, peau, 3.2).r, matiere = sst(.02, .3, toucher);
    vec2 g = (uPente.y * vec2(nf - n0, ns - n0) + uPente.x * lum.zy) * sst(-.34, .12, sm); float cl = cos(uRasant), sl = sin(uRasant), f0 = mix(1., face(g, vec3(0., -cl, sl)) / sl, uPente.z * matiere);
    vec2 m0 = 4.8 * uForce * vec2(mix(1., jour, uJour * sst(.08, .5, sm)), uLit.x * jour); float cote = pow(clamp(ici_, .3, 5.), 1.25);
    // l'étoile, puis l'éclat, éclairent le relief depuis l'endroit où ils sont ; l'écho, depuis l'endroit où elle s'est déchirée
    float mots = 1. - .8 * sst(1.55, 2.1, abs(ou.x)) * sst(.55, .9, ou.y), eclaire = 0.; if (uPhare.z > 0.) { vec3 l = vec3(1.3 * (uPhare.x - pm), .75 * (uPhare.y - sm), uPhare.w); float q = dot(l, l); eclaire = uPhare.z * uPhare.w * uPhare.w / q * (.25 + 1.2 * face(g, l * inversesqrt(q))) * mix(.35, 1., sst(-.3, .4, sm)) * mots; }
    float pousse = 1.6 * onde + uEcho.w * exp(-pow((rm - 5.4) / 2., 2.));
    if (onde > .001) { vec3 l = vec3(uLieu.y * sin(uLieu.x - bm), uLieu.y * cos(uLieu.x - bm) - rm, 2.6); onde *= (.35 + 1.5 * face(g, normalize(l))) * mots; }
    col = couleur(clamp(chaleur / max(feu, 1e-9), 0., 1.)) * feu * m0.x * calme * (1. + .8 * onde) * (1. + uEcho.w * exp(-pow((rm - 5.4) / 2., 2.))) * mix(1., f0, .6)
        + teint(min(jour * f0 * (1. + .6 * onde) * vif / max(recu, 1e-9) * 1.7 * exp(-.75 * max(sm, 0.)), mix(4.5, .95, sst(.5, 1.15, sm)))) * recu * m0.y * (calme * f0 + 2. * onde)
        + mix(vec3(.05, .13, 1.), vec3(.30, .60, 1.), eclaire / (eclaire + 3.)) * diffus * 1.3 * uForce * eclaire; 
    { float x = 2.2 / etendue; vec3 k = vec3((1. - x) * (1. - 2. * x), 4. * x * (1. - x), x * (2. * x - 1.)); vec4 P = P0 * k.x + P1 * k.y + P2 * k.z, Q = Q0 * k.x + Q1 * k.y + Q2 * k.z; float l = max(Q.x, 1.), t = max(.62 * uDense * max(Q.w, 0.) * l, 1e-3); doux = .853 * l * max(Q.z, 0.) * (1. - exp(-t)) / t * dot(vec2(exp(P.z), max(Q.y, 0.)), m0) * (1. + uFrein * pousse); }          // (la lumière moyenne du lieu, pour une matière ordinaire ; pendant l'écho, un lieu déjà clair est poussé moins fort : il garde ses détails)
    col *= mix(1., clamp(pow((net.r + .12) / (moyen + .12), uPente.w), .3, 2.6), matiere);
    // un voile de gaz très léger, où l'on voit passer les rayons du cœur
    col += tr * calme * uBrume * jour * sqrt(jour) * exp(-1.5 * max(sm, 0.)) * sst(-.12, .12, sm) * mix(vec3(.16, .13, .72), vec3(.10, .34, 1.), .5 + .5 * gauche);
    // un grand photographe retient les blancs : c'est la lumière moyenne du lieu qui règle l'ouverture, jamais le point lui-même ; et il laisse le côté le plus vif rester le plus vif
    col /= 1. + pow(max(doux, 0.) * cote, uHaut.z) / uHaut.x; float mx = max(col.r, max(col.g, col.b)); col *= uHaut.y / (uHaut.y + mx); mx *= uHaut.y / (uHaut.y + mx);
    float gris = min(col.r, min(col.g, col.b)) / max(mx, 1e-5); col *= mix(vec3(1.), mix(vec3(.10, .25, 1.), vec3(.30, .62, 1.), sst(.04, .8, mx)), (1. - sst(uTon.x, uTon.y, mx)) * sst(.22, .62, gris)); col *= mix(vec3(1.), uFroid, sst(.55, .95, min(col.r, min(col.g, col.b)) / max(mx, 1e-5)));
    float lu = dot(col, vec3(.25, .5, .25)); col = max(mix(vec3(lu), col, 1. + uCouleur.z * (1. - sst(1.2, 3., mx))), 0.);
    // la couleur du trou noir de son film, mesurée du plus sombre au plus clair : aucun bleu n'est plus saturé que le sien
    mx = max(col.r, max(col.g, col.b)); vec2 ton = uFilm * mix(mix(vec2(.080, .160), vec2(.140, .325), sst(0., .25, mx)), vec2(.34, .60), sst(.25, 1.1, mx)) * mx, ec_ = col.rg - ton; col.rg = ton + .5 * (ec_ + sqrt(ec_ * ec_ + .0016 * mx * mx));
  }
  col *= vu * (1. + 1.6 * front) * (1. + .16 * uVoix); col += astre * vu; col *= sst(${ANNEAU} - .011, ${ANNEAU} + .001, loin) * (1. - sst(1.48, 1.84, ou.y));          // (l'intérieur de l'anneau reste pur, et rien ne monte jusqu'au menu)
  if ((ou.y < .16 || loin > .94) && vu > 0. && reste > .012) {
    ${BLOC_HARPE}
  }
  // l'anneau de lumière, au bord de l'ombre : un seul trait, toujours net ; il gonfle avec une voix. Il est l'image, repliée, de tout le disque : quand un nuage vif passe, un grain de lumière court sur l'anneau
  float rho_ = loin - ${ANNEAU}, sonne = uChant.y > 0. ? court(72, tour0, uAnse * 1.5, .01).x * sst(.0, .05, pied) : 0., w_ = max(uBague.y * (1. + 1.4 * uVoix + .9 * sonne + .5 * tinte), .5 / uR), vit = textureLod(uNappe, vec2(.5 - tour0 / LARGE, .28), 4.2).r;
  col += uBague.x * (uBague.y / w_) * (exp(-.5 * rho_ * rho_ / (w_ * w_)) + uBague.z * exp(-abs(rho_) / uBague.w)) * (1. + 2.2 * uVoix) * mix(.62, 1.55, sst(.25, 1.9, vit)) * (.30 + .70 * sst(-1., 1., gauche)) * mix(vec3(.36, .42, 1.), vec3(.66, .84, 1.), sst(-.6, .9, gauche)) * uNaitre.y * (uVif + 3.4 * sonne + 2.4 * tinte + 1.8 * uEcho.w);
  sortie = vec4(col * sst(-.004, .008, pied), 1.);
}`
// ——— Ce qui passe devant les étoiles : l'image de l'arche seule, en petit ———
const DEVANT = `${TETE}
out vec4 sortie; uniform sampler2D uImage; uniform vec2 uTaille;
void main() { vec3 c = vec3(0.); for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) c += textureLod(uImage, (gl_FragCoord.xy + (vec2(float(i), float(j)) - 1.5) * .25) / uTaille, 0.).rgb; c /= 16.; sortie = vec4(max(c.r, max(c.g, c.b)), 0., 0., 1.); }`

export const REGLAGES_ABIME = { uEl: 14, H0: .018, uForce: .8, uChute: 1.7, uFuite: 2.2, uLoin: [14, 31], uLit: [.38, 1.5], uFoyer: [5.6, 1.3, 1], uHaut: [.92, 4.2, .82], uFroid: [.66, .90, 1.05], uJour: .85, uBrume: .04, uPas: 13, uProche: .3, uFrein: 1, uFilm: .9, uDense: .4, uPenche: [.03, .045], uTon: [.5, 2.6],
  uPlume: [4.2, .4, .14], uMasse: [.06, 2.05, .24, .80], uRayons: [1.4, .02, 2, .7], uBosse: .9, uRasant: .6, uPente: [.9, 2, .5, .6], uCouleur: [4.4, 2.1, 0], uBouillon: .022, uNiveau: 1.1,
  uBague: [2.2, .0019, .035, .016], uSol: [.05, .75, .60, .10], uTeinte: [2.6, 1.35, .30], uCrete: [.22, .032, .06, 1.5], uFeu: [5, .45, 1.5, 2.3], uReflet: [3.2, 12, 1.4, .5], uOmbre: [.06, .45, .66, .20], uChuteR: .03, uRemous: [.36, .125, .034, .007], uCourant: [.2, 1.05, 6.5],
  allure: 12, vies: [4, 2.7, 1.8], duree: 9, debut: 14.8, rythme: 36, tombe: 4, souffle: .92, course: 2.2, echo: [2, 1.4] }
export const PROGRAMMES_ABIME = { ...PROGRAMMES_GOUFFRE, devant: DEVANT, remous: REMOUS, plumes: PLUMES, eveil: PROGRAMMES_TROU.eveil.replace('inversesqrt(r * r * r)', 'pow(r * r + ' + f(COEUR) + ', -.75)'), nappe: NAPPE, rayons: RAYONS, arche: ARCHE }

const part = (x) => x - Math.floor(x), lisse = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }, sort = (i, k) => part(Math.sin(i * 127.1 + k * 311.7 + 3) * 43758.5453)
export function creerAbime(gl, O, P, { fin = true } = {}) {
  const T = fin ? [2048, 1152] : [1536, 864], net = !!gl.getExtension('OES_texture_float_linear'), chemins = O.cible(COLONNES, LIGNES, { fin: net }), plumes = O.cible(fin ? 4096 : 2048, fin ? 2048 : 1024, { fin: false, niveaux: true }), nappe = O.cible(...T, { fin: false, niveaux: true }), rayons = O.cible(fin ? 768 : 384, fin ? 192 : 96, { fin: false }), R = structuredClone(REGLAGES_ABIME), eveils = [O.cible(256, 128, { fin: false }), O.cible(256, 128, { fin: false })], harpe = creerCordes(gl)
  const etire = gl.getExtension('EXT_texture_filter_anisotropic'); for (const c of [plumes, nappe]) { gl.bindTexture(gl.TEXTURE_2D, c.t); if (etire) gl.texParameterf(gl.TEXTURE_2D, etire.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(c === plumes ? 4 : 8, gl.getParameter(etire.MAX_TEXTURE_MAX_ANISOTROPY_EXT))) }
  const remous = O.cible(1024, 512, { fin: false }); for (const c of [plumes, remous, ...eveils]) { gl.bindTexture(gl.TEXTURE_2D, c.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT) } gl.bindTexture(gl.TEXTURE_2D, plumes.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); eveils.forEach(O.effacer); let eveille = 0, S = null, V = null
  O.dessine(P.chemins, chemins, {}, { bandes: 8 }); const former = () => { O.dessine(P.remous, remous, { uTaille: [remous.w, remous.h], uRemous: R.uRemous }); O.dessine(P.plumes, plumes, { uTaille: [plumes.w, plumes.h], uCourant: R.uCourant, uRemousI: remous }, { bandes: 16 }); O.affiner(plumes) }; former()
  const relais = (t, vie, graine) => { const n = Math.floor(t / vie), p = t / vie - n, a = p * Math.PI / 2, tour = (k) => part(k * .6180339887 + graine); return { ages: [p * vie, (p - 1) * vie], poids: [Math.cos(a), Math.sin(a)], tours: [tour(n), tour(n + 1)] } }
  const REPOS = { astre: [0, 0, 1, 1], phare: [0, 1, 0, 1], orbite: [5, 1.2, 1], echo: [-9, 1, 0, 0], souffle: 0, vif: 1 }; let evenement = REPOS
  // ce qui arrive à cet instant : une étoile tombe pendant « tombe » secondes, se déchire au plus près, puis l'écho traverse le ciel ; toujours pareil au même moment, jamais deux fois le même passage
  const embraser = (t) => { const debut = (i) => R.debut + (i + .16 * part(Math.sin(i * 127.1 + 3) * 43758.5453)) * R.rythme; let i = Math.floor((t - R.debut) / R.rythme); if (i >= 0 && t < debut(i)) i--; if (i < 0) return REPOS; const T = t - debut(i) - R.tombe; if (T > 5.2) return REPOS
    const rp = 5 + .45 * (sort(i, 1) - .5), fp = 1.16 + .22 * (sort(i, 2) - .5), ou = (x) => { const d = 2 * Math.sinh(Math.asinh(1.5 * x / R.course) / 3); return [fp + 2 * Math.atan(d), rp * (1 + d * d)] }, [fh, rh] = ou(Math.min(T, 0)), y = Math.max(T, 0), l = -1 + 8 * y ** 1.2, venue = lisse((14 - ou(T)[1]) / 4) * (T < 0 ? 1 : lisse((2.6 - T) / 1.6)), flash = T < 0 ? Math.exp(T / .20) : Math.exp(-T / .42)
    return { orbite: [rp, fp, R.course], astre: [T, venue, .035 + .40 * lisse((T + 1.7) / 1.9) + .25 * y, .011 + .030 * lisse((T + .3) / 1.6)], phare: [Math.atan2(Math.sin(fh), KEL * Math.cos(fh)), Math.log(rh / RIN), venue * (.55 + 2.2 * (5 / rh) ** 2) * (T < 0 ? 1 : Math.exp(-T / .42)) + 10 * flash, .16 + .24 * lisse((T + .45) / .5)], echo: T > 0 ? [l, 1.1 + .22 * l, R.echo[0] * lisse(y / .5) * Math.exp(-y / 2.2), R.echo[1] * lisse(y / .32) * Math.exp(-y / .75)] : [-9, 1, 0, 0], souffle: T > 4.6 ? 0 : R.souffle * lisse((T + 3.4) / 1.9), vif: 1 - .5 * lisse((T + 3.4) / 1.9) * (1 - lisse(T / .4)) } }
  return {
    R, nappe, harpe,
    // une étoile passe-t-elle en ce moment ? (la page montre alors toutes ses images)
    get agite() { return evenement !== REPOS },
    // t : le temps de la matière, en secondes ; toutes les « vie » secondes, une nouvelle couche prend le relais
    tourner(t) { const l = R.vies.map((v, i) => relais(t, v, i * .29)), p = { ages: l.map((x) => x.ages), poids: l.map((x) => x.poids), tours: l.map((x) => x.tours) }, g = relais(t, R.duree, .37); O.dessine(P.nappe, nappe, { uTaille: T, uAges: p.ages, uPoids: p.poids, uTours: p.tours, uAgesG: g.ages, uPoidsG: g.poids, uToursG: g.tours, uAllure: R.allure, uChuteR: R.uChuteR, uBouillon: R.uBouillon, uNiveau: R.uNiveau, uPlume: R.uPlume, uMasse: R.uMasse, uPlumes: plumes, uRemousI: remous, uEveil: eveils[0] }); O.affiner(nappe); O.dessine(P.rayons, rayons, { uTaille: [rayons.w, rayons.h], uRayons: R.uRayons, uBosse: R.uBosse, uNappe: nappe }); evenement = embraser(t) }, former,
    // une nouvelle, vague qui tombe vers lui, éveille la matière ; sans rien, la trace s'éteint
    eveiller(dt, vague = null) { if (!vague && eveille <= 0) return false; eveille = vague ? 5 : eveille - dt; O.dessine(P.eveil, eveils[1], { uAvant: eveils[0], uTaille: [256, 128], uDt: dt * R.allure, uReste: Math.exp(-dt / 1.1), uVague: vague ? [...vague, 0] : [0, 1, 0, 0] }); eveils.reverse(); if (eveille <= 0) eveils.forEach(O.effacer); return true },
    passer(dt, points, tient) { return harpe.passer(dt, points, tient, (x, y) => { const q = y > -.004 ? this.ou(x, y) : null, v = q && Math.log(q.r / RIN) / SMAX; return q && v > -.03 && v < .8 ? { a: Math.atan2(x, y), x: v } : null }) },
    dessiner(cible, { centre, rayon, cadre, zone, naitre = [1, 1], voix = 0, el = R.uEl }) { const e = evenement; O.dessine(P.arche, cible, { ...R, ...harpe.valeurs(), uAnse: harpe.R.vitesse, uCourse: R.allure, uEl: el, uCentre: centre, uR: rayon, uChemins: chemins, uNappe: nappe, uRayon: rayons, uPlumes: plumes, uAstre: e.astre, uPhare: e.phare, uOrbite: e.orbite, uEcho: e.echo, uSouffle: e.souffle, uVif: e.vif, uLieu: [e.orbite[1], e.orbite[0]], uNaitre: [naitre[0], naitre[1], 0, 0], uVoix: voix }, { cadre, zone }) },
    // ce qui passe devant les étoiles, en petit
    voiler(image) { const w = Math.ceil(image.w / 8), h = Math.ceil(image.h / 8); if (!V || V.w !== w || V.h !== h) { if (V) O.jeter(V); V = O.cible(w, h, { fin: false }) } O.dessine(P.devant, V, { uImage: image, uTaille: [w, h] }); return V },
    // le sol, d'après une image déjà adoucie de ce qui est au-dessus de lui (horizon et rayon en parts de sa hauteur)
    refleter(image, { horizon, rayon, large }) {
      const l = image.w; if (!S || S.l !== l) { if (S) [S.a, S.b, S.c, S.sol].forEach(O.jeter); S = { l, a: O.cible(l, BANDES, { fin: false }), b: O.cible(l, BANDES, { fin: false }), c: O.cible(l, BANDES, { fin: false }), sol: O.cible(l, 128, { fin: false }) } }
      O.dessine(P.ranger, S.a, { uImage: image, uHorizonV: horizon, uRv: rayon, uL: l }); O.dessine(P.etaler, S.b, { uImage: S.a, uL: l, uS: .045 * large }); O.dessine(P.etaler, S.c, { uImage: S.b, uL: l, uS: .15 * large }); O.dessine(P.sol, S.sol, { uNet: S.a, uDoux: S.b, uLarge: S.c, uTaille: [l, 128], uSol: R.uSol, uTeinte: R.uTeinte, uLarge_: l / large }); return S
    },
    // où la matière se trouve derrière un point de l'image (x, y en rayons de l'ombre, y vers le haut) : son angle et sa distance
    ou(x, y, degres = R.uEl) {
      const el = degres * Math.PI / 180, k = FOC, C = Math.cos(el), Z = Math.sin(el), n = (v) => { const l = Math.hypot(...v); return v.map((z) => z / l) }, e1 = [C, 0, Z], d = n([-C - y / k * Z, x / k, -Z + y / k * C]), c = -(d[0] * e1[0] + d[2] * e1[2]), s = Math.sqrt(Math.max(0, 1 - c * c)), b = LOIN * s / Math.sqrt(1 - 2 / LOIN), e2 = n([d[0] + c * e1[0], d[1], d[2] + c * e1[2]]), ph = (Math.atan2(-e1[2], e2[2]) + 2 * Math.PI) % Math.PI
      let u = 1 / LOIN, v = Math.sqrt(Math.max(1 / (b * b) - u * u * (1 - 2 * u), 0)); const N = 160, h = ph / N, g = (z) => 3 * z * z - z; for (let i = 0; i < N; i++) { const a1 = g(u), u2 = u + .5 * h * v, v2 = v + .5 * h * a1, a2 = g(u2), u3 = u + .5 * h * v2, v3 = v + .5 * h * a2, a3 = g(u3), u4 = u + h * v3, v4 = v + h * a3; u += h / 6 * (v + 2 * v2 + 2 * v3 + v4); v += h / 6 * (a1 + 2 * a2 + 2 * a3 + g(u4)); if (u > .4 || u <= 0) return null } if (u > .32 || u < 1 / 42) return null
      const q = [Math.cos(ph) * e1[0] + Math.sin(ph) * e2[0], Math.cos(ph) * e1[1] + Math.sin(ph) * e2[1]]; return { tour: Math.atan2(q[1], q[0]), r: 1 / u }
    },
    jeter() { [chemins, remous, plumes, nappe, rayons, ...eveils, ...(S ? [S.a, S.b, S.c, S.sol] : []), ...(V ? [V] : [])].forEach(O.jeter); harpe.jeter() },
  }
}
