// Le gouffre : le trou noir du film, vivant. Un disque de gaz en volume, vu d'un peu plus haut, calculé en direct pour chaque point de l'écran.
// La matière naît en tourbillons ; la rotation, plus vite près du trou noir, les étire en plumes. Le cœur du disque l'éclaire : ce qui est devant fait de l'ombre à ce qui
// est derrière, et ces rayons balaient les nuages. De loin en loin, un éclat s'embrase, se déroule en arc, passe derrière le trou noir et fait briller l'anneau.
// La harpe (la lumière que la souris fait courir) est celle de cordes.js, au caractère près.
import { TETE } from './matieres.js'
import { creerCordes, HARPE } from './cordes.js'
import { ANNEAU, PROGRAMMES_TROU } from './trou.js'

const LIGNES = 768, COLONNES = 256, ANGLE = 3.95, BC = 5.19615242, SERRE = .002, G0 = Math.log(1 + BC / SERRE), G1 = G0 + Math.log(1 + 60 / SERRE), LOIN = 45, RIN = 4.5, SMAX = 2.1848020, BANDES = 18, LARGE = 3.9, S0 = -.42, COEUR = 25
const SINUS = BC * Math.sqrt(1 - 2 / LOIN) / LOIN, FOC = ANNEAU / (SINUS / Math.sqrt(1 - SINUS * SINUS))          // (l'anneau reste exactement à sa place)
const f = (x) => (Number.isInteger(x) ? x + '.' : String(x))
const COMMUN = `${TETE}
const float RIN = 4.5, SMAX = 2.1848020, PLONGE = 3.1, FMAX = .0566527777, BC = ${BC}, LOIN = ${f(LOIN)}, FOC = ${f(FOC)}, LARGE = ${LARGE}, S0 = ${S0}, S1 = PI;
float tourne(float r) { return pow(r * r + ${f(COEUR)}, -.75); }          // la course de la matière : vive près du trou noir, lente au loin
`
// ——— La matière, une fois pour toutes : des remous l'emportent, la rotation l'étire en plumes. On remonte le courant de chaque point pour savoir d'où il vient ———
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
  vec3 P = vec3(cos(q.x), sin(q.x), q.y), Q = P * uCourant.z; float fil = fb(vec3(P.xy * 11., P.z * 24.) + 71., 4);
  sortie = vec4(.5 + 1.02 * fb(Q + 5., 7), .5 + 1.02 * (.55 * fb(Q + 5., 7) + .8 * fb(Q * 1.3 + 28., 6)), exp(-fil * fil / .0040), .5 + 1.2 * fb(P * 2.1 + 60., 4));
}`
// ——— La matière de cet instant : deux couches se relaient, l'une naît quand l'autre s'efface ; la petite matière vit peu, les grandes masses durent ———
const NAPPE = `${COMMUN}
out vec4 sortie; uniform vec2 uTaille, uAges, uPoids, uTours, uAgesG, uPoidsG, uToursG; uniform vec3 uPlume; uniform vec4 uMasse; uniform float uAllure, uChuteR; uniform sampler2D uPlumes, uEveil;                    // uPlume : contraste, fibres, vide ; uMasse : creux, plein, seuils
vec4 lis(float a, float s, float r, float age, float tour, float fin) { float o = uAllure * tourne(r), k = 1.5 * o * r * r / (r * r + ${f(COEUR)}) * age; return textureGrad(uPlumes, vec2((a - o * age) / (2. * PI) + tour, (s + uChuteR * age - S0) / S1), fin * vec2(LARGE / uTaille.x / (2. * PI), 0.), fin * vec2(k * SMAX / uTaille.y / (2. * PI), SMAX / S1 / uTaille.y)); }
void main() {
  vec2 p = gl_FragCoord.xy / uTaille; float a = (p.x - .5) * LARGE + PI, eveil = textureLod(uEveil, vec2(a / (2. * PI), (p.y * 127. + .5) / 128.), 0.).r, s = clamp(p.y * SMAX + .10 * eveil, 0., SMAX), r = RIN * exp(s);
  vec4 A = lis(a, s, r, uAges.x, uTours.x, 1.), B = lis(a, s, r, uAges.y, uTours.y, 1.); vec2 n = .5 + (A.rg - .5) * uPoids.x + (B.rg - .5) * uPoids.y;
  float fil = A.b * uPoids.x * uPoids.x + B.b * uPoids.y * uPoids.y, g = .5 + (lis(a, s, r, uAgesG.x, uToursG.x, 3.).a - .5) * uPoidsG.x + (lis(a, s, r, uAgesG.y, uToursG.y, 3.).a - .5) * uPoidsG.y, masse = mix(uMasse.x, uMasse.y, sst(uMasse.z, uMasse.w, g)); masse = mix(1.15, masse, mix(.45, 1., sst(.25, .8, s)));
  vec2 D = max(exp(uPlume.x * (n - .5)) * masse * (1. - .3 * uPlume.y + uPlume.y * fil) - uPlume.z, 0.); sortie = vec4(min(D, vec2(12.)), fil, eveil);
}`
// ——— La lumière du cœur, qui traverse la matière vers le dehors : derrière une plume, de l'ombre ; entre deux plumes, un rayon ———
const RAYONS = `${COMMUN}
out vec4 sortie; uniform vec2 uTaille; uniform vec4 uRayons; uniform float uBosse; uniform sampler2D uNappe;                    // force des ombres, combien la rotation les courbe, douceur, matière moyenne
void main() {
  vec2 p = gl_FragCoord.xy / uTaille; float s = p.y * SMAX, t = 0.; for (int i = 0; i < 24; i++) { float q = s * (float(i) + .5) / 24.; t += textureLod(uNappe, vec2(p.x + uRayons.y * (s - q), q / SMAX), uRayons.z + 1.3 * (s - q)).r; }
  float la = log(textureLod(uNappe, p + vec2(0., .03), 4.).r + .25) - log(textureLod(uNappe, p - vec2(0., .022), 4.).r + .25);
  sortie = vec4(clamp(exp(-uRayons.x * (t / 24. - uRayons.w) * s), .02, 1.8), clamp(la * uBosse, -1., 1.), 0., 1.);
}`
const { arche } = PROGRAMMES_TROU, BLOC_HARPE = arche.slice(arche.indexOf('if (uChant.y > 0.) {'), arche.indexOf("  }\n  // l'anneau de lumière"))
const ARCHE = `${COMMUN}
out vec4 sortie; uniform vec2 uGrain, uCentre, uLoin, uHaut, uLit; uniform float uR, uEl, H0, uForce, uChute, uFuite, uJour, uSouffle, uRelief, uEclat, uBrume, uVoix, uAnse, uCourse, uVif, uPas, uPlonge, uNuit, uNet; uniform sampler2D uChemins, uNappe, uRayon; uniform vec4 uNaitre, uBague, uEcho; uniform vec3 uChutee; uniform vec2 uLieu; uniform vec3 uFoyer, uFroid; uniform vec2 uPenche, uTon;
${HARPE}
vec2 chemin(float b, float a) { float x = b - BC, v = (sign(x) * log(1. + abs(x) / ${f(SERRE)}) + ${f(G0)}) / ${f(G1)}; return textureLod(uChemins, vec2((a * ${f((COLONNES - 1) / ANGLE)} + .5) / ${f(COLONNES)}, v), 0.).rg; }
// ce que la lumière traverse à une hauteur donnée du disque : le lieu, la chaleur, l'effet de sa course vers nous (P : angle, distance, éclat, chaleur ; Q : trajet, lumière reçue, bord, opacité)
float b, A, phc; vec3 e1, e2;
void lieu(float z, out vec4 P, out vec4 Q) {
  float ph = max(phc + asin(clamp(z * H0 / A, -.985, .985)), .02); vec2 uv = chemin(b, ph); float u = clamp(uv.x, .024, .32), v = uv.y, r = 1. / u, rr = max(r, RIN), sr = log(r / RIN); vec3 q = cos(ph) * e1 + sin(ph) * e2, t = -sin(ph) * e1 + cos(ph) * e2; float qq = max(dot(q.xy, q.xy), 1e-4), derr = max(-q.x, 0.) / sqrt(qq);
  float rp = RIN / rr, F = max(rp * rp * rp * (1. - sqrt(rp)) / FMAX, 0.) + uPlonge * sst(PLONGE, RIN, r) * (1. - sst(RIN, RIN * 1.15, r)); vec3 Tv = -v / (u * u) * q + r * t; float tn = length(Tv) + 1e-9, rase = abs(Tv.z) / tn, rd = max(r, 3.05), beta = min(inversesqrt(max(rd - 2., .05)), .95), cosk = dot(vec2(-q.y, q.x), -Tv.xy) / (sqrt(qq) * tn + 1e-9), g = max(1. + .6 * (sqrt(1. - beta * beta) / (1. - beta * cosk) * sqrt(max(1. - 2. / rd, .01)) - 1.), .05);
  P = vec4(atan(-q.y, -q.x), sr, log(max(F * pow(rp, uChute) * mix(uNuit, 1., sst(4.5, 5.7, r)) * (1. + uFoyer.z * exp(-pow((r - uFoyer.x) / uFoyer.y, 2.))) * pow(g, 3.5), 1e-7)), pow(F, .25) * pow(g, 1.3) * mix(.64, .46, sst(.45, 1.2, sr)));
  Q = vec4(1. / max(rase, .12), pow(rp, uLit.y) * g * g * sst(0., .35, sr), (1. - sst(uLoin.x, uLoin.y, r)) * exp(-uFuite * derr * derr * max(sr - .45, 0.)), (.6 + 4.4 * sst(6., 11., rr)) * (1. - sst(16., 40., r)));
}
vec3 teint(float x) { vec3 c = mix(vec3(.055, .06, .62), vec3(.07, .24, 1.), sst(.0, .7, x)); c = mix(c, vec3(.20, .56, 1.), sst(.6, 1.9, x)); return mix(c, vec3(.62, .90, 1.), sst(1.8, 4.5, x)); }
void main() {
  vec2 ou = (gl_FragCoord.xy - uCentre) / uR; float loin = length(ou), pied = ou.y, tour0 = atan(ou.x, ou.y); sortie = vec4(0., 0., 0., 1.); if (ou.y < -.02) return;
  float el = uEl * PI / 180.; e1 = vec3(cos(el), 0., sin(el)); vec3 haut = vec3(-sin(el), 0., cos(el)), d = normalize(-e1 + ou.x / FOC * vec3(0., 1., 0.) + ou.y / FOC * haut);
  float c = -dot(d, e1), s = max(sqrt(max(0., 1. - c * c)), 1e-5); b = LOIN * s / sqrt(1. - 2. / LOIN); e2 = normalize(d + c * e1);
  // où ce rayon traverse le disque, et de combien cet endroit change d'un point de l'écran au suivant
  A = sqrt(e1.z * e1.z + e2.z * e2.z) + 1e-6; phc = mod(atan(-e1.z, e2.z), PI); vec2 qm = chemin(b, phc); float rm = 1. / clamp(qm.x, .018, .33), sm = log(rm / RIN), fs = min(max(abs(dFdx(sm)), abs(dFdy(sm))), .2); vec3 qc = cos(phc) * e1 + sin(phc) * e2; float bm = atan(-qc.y, -qc.x);
  vec2 uvm = vec2(bm / LARGE + .5, sm / SMAX), gx = clamp(dFdx(uvm), -.03, .03), gy = clamp(dFdy(uvm), -.03, .03);
  vec3 col = vec3(0.); vec2 peau = vec2(0.); float toucher = 1e-4, doux = 0., tr = 1., vu = 1., front = 0., dense = 0., poids = 1e-4, gauche = -sin(tour0);
  if (uNaitre.x < 1.) { float tau = .66 * (1. - clamp(sm / 1.7, 0., 1.)) + .34 * pow(max(ou.y, 0.) / max(loin, 1e-3), 1.6), n = uNaitre.x * 1.22; vu = sst(tau - .01, tau + .16, n); front = exp(-pow((n - tau - .08) / .07, 2.)) * (1. - uNaitre.x); }
  // une masse de matière tombe : elle s'enroule de plus en plus vite, s'embrase, et laisse derrière elle un arc de gaz en feu
  float ecl = 0., lueur = 0., tinte = 0., onde = 0.; if (uChutee.y > 0.) {
    float la = pow(clamp((1.45 + bm) / 2.95, 0., 1.), .74), age = (uChutee.x - la) * uChutee.z, y = sm - log((4.75 + 4.6 * pow(1. - la, .7)) / RIN), l = .05 + .05 * max(age, 0.), t0 = 1.45 - 2.95 * pow(min(uChutee.x, 1.), 1.35) - tour0;
    ecl = uChutee.y * (age < 0. ? exp(-.5 * age * age / .008) : exp(-age / .8)) * exp(-.5 * y * y / (l * l)); lueur = uChutee.y * (age < 0. ? exp(age / .3) : exp(-age / 1.1)) * exp(-.5 * y * y / .07); tinte = uChutee.y * exp(-.5 * t0 * t0 / .09);
  }
  // le trou noir retient son souffle pendant la chute ; puis l'écho : la lumière de l'éclat traverse les nuages et les rallume l'un après l'autre, nette devant, douce derrière
  float calme = 1.; if (uSouffle > 0.) { float d_ = (sqrt(max(rm * rm + uLieu.y * uLieu.y - 2. * rm * uLieu.y * cos(bm - uLieu.x), 0.)) - uEcho.x) / uEcho.y; calme = 1. - uSouffle * sst(-1.1, .3, d_); d_ /= d_ > 0. ? .4 : 1.6; onde = uEcho.z * exp(-.5 * d_ * d_); }
  float derm = max(qc.x, -qc.x) > 0. ? max(-qc.x, 0.) / max(length(qc.xy), 1e-3) : 0., reste = (1. - sst(uLoin.x, uLoin.y, rm)) * exp(-uFuite * derm * derm * max(sm - .45, 0.));
  if ((ou.y < .16 || loin > .94) && vu > 0. && reste > .003) {
    int N = int(mix(uPas, uPas * .5, max(sst(.28, .7, A), 1. - sst(.02, .16, reste))) + .5); float fond = mix(2.2, .5, sst(.45, 1., sm)), etendue = 2.2 + fond, pn = 1. / float(N), ds = etendue * pn, sens = sign(cos(phc) * e2.z - sin(phc) * e1.z), grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uGrain, vec2(.06711056, .00583715)))); vec2 lum = textureLod(uRayon, uvm, 0.).rg; float jour = lum.x, face = max(1. + uRelief * lum.y * sst(0., .3, sm), .08);
    // le chemin de la lumière dans l'épaisseur du disque est calculé en trois points, puis suivi pas à pas ; d'un pas au suivant, le filtre de la carte couvre tout l'intervalle
    vec4 P0, P1, P2, Q0, Q1, Q2; lieu(-2.2, P0, Q0); lieu(-2.2 + .5 * etendue, P1, Q1); lieu(fond, P2, Q2);
    vec2 pas = vec2(P2.x - P0.x, 0.) / LARGE * pn, g1 = length(gx) < length(gy) ? gx : gy, g2 = length(gx) < length(gy) ? gy : gx; pas.y = (abs(P2.y) - abs(P0.y)) / SMAX * pn; if (length(pas) > length(g2)) g2 = pas;
    float haute = sst(.2, .8, sm), souple = mix(.62, 1., sst(.05, .75, sm)), dresse = sst(.2, .9, sm), feu = 0., chaleur = 0., recu = 0., vif = 0.; vec2 d2 = vec2(0.);
    for (int i = 0; i < 40; i++) { if (i >= N) break;
      float x = (float(i) + grain) * pn, zr = sens * (-2.2 + etendue * x), leve = zr * haute; vec3 k = vec3((1. - x) * (1. - 2. * x), 4. * x * (1. - x), x * (2. * x - 1.)); vec4 P = P0 * k.x + P1 * k.y + P2 * k.z, Q = Q0 * k.x + Q1 * k.y + Q2 * k.z; vec2 ici = vec2((P.x - uPenche.x * leve) / LARGE + .5, (abs(P.y) + uPenche.y * leve) / SMAX);
      // la matière à cette hauteur : une plume dense est aussi plus haute, elle se dresse au-dessus des creux
      vec4 D = textureGrad(uNappe, ici, g1, g2); float Dn = pow(mix(D.r, D.g, sst(-.6, 1.4, zr)), souple), ep = mix(1., mix(.36, 1.25, sst(.15, 2.6, D.r)), dresse), g0 = exp(-.5 * zr * zr / (ep * ep)), rho = g0 * Dn, dl = ds * max(Q.x, 1.), w = dl * tr * max(Q.z, 0.), e = pow(rho, 1.7 + .6 * D.a) * w, ch = exp(P.z) * (1. + 2.3 * D.a), re = max(Q.y, 0.), tou = tr * min(rho * dl, 1.);
      feu += e * ch; chaleur += e * ch * (P.w * (.82 + .32 * pow(min(Dn, 4.), .4)) + .08 * D.a); recu += e * re; vif += e * re * sqrt(rho); d2 += pow(g0 * .62, 1.7) * w * vec2(ch, re); dense += rho * dl; poids += g0 * dl; toucher += tou; peau += tou * ici;
      tr *= exp(-max(Q.w, 0.) * rho * dl * .4);
    }
    vec2 m0 = 4.8 * uForce * vec2(mix(1., jour, uJour * sst(.08, .5, sm)) * mix(1., face, .6), uLit.x * jour * face), m = m0 * vec2((calme + uEclat * ecl + lueur) * (1. + .8 * onde) * (1. + uEcho.w * exp(-pow((rm - 5.4) / 2., 2.))), calme + 2. * onde + 1.5 * lueur);
    col = couleur(clamp(chaleur / max(feu, 1e-9) + .12 * min(ecl, 1.5), 0., 1.)) * feu * m.x + teint(min(jour * face * (1. + .6 * onde) * vif / max(recu, 1e-9) * 1.7 * exp(-.75 * max(sm, 0.)), mix(4.5, .95, sst(.5, 1.15, sm)))) * recu * m.y; doux = dot(d2, m0);
    peau /= toucher; vec4 net = textureGrad(uNappe, peau, gx, gy); float moyen = textureLod(uNappe, peau, 3.2).r; col *= mix(1., clamp(pow((net.r + .12) / (moyen + .12), .8), .3, 2.6), uNet * sst(.02, .3, toucher)) * (1. + uNet * .5 * (net.b - .25));
    // un voile de gaz très léger, où l'on voit passer les rayons du cœur
    col += tr * calme * uBrume * jour * sqrt(jour) * exp(-1.5 * max(sm, 0.)) * sst(-.12, .12, sm) * mix(vec3(.16, .13, .72), vec3(.10, .34, 1.), .5 + .5 * gauche) * (1. + 2. * lueur);
    // un grand photographe retient les blancs : c'est la lumière moyenne du lieu qui règle l'ouverture, jamais le point lui-même
    col *= vu * (1. + 1.6 * front) * (1. + .16 * uVoix) / (1. + max(doux, 0.) * pow(clamp(textureLod(uNappe, uvm, 4.5).r, .3, 5.), 1.25) / uHaut.x); float mx = max(col.r, max(col.g, col.b)); col *= uHaut.y / (uHaut.y + mx); mx *= uHaut.y / (uHaut.y + mx); col *= mix(vec3(1.), mix(vec3(.10, .25, 1.), vec3(.30, .62, 1.), sst(.04, .8, mx)), (1. - sst(uTon.x, uTon.y, mx)) * sst(.22, .62, min(col.r, min(col.g, col.b)) / max(mx, 1e-5))); col *= mix(vec3(1.), uFroid, sst(.55, .95, min(col.r, min(col.g, col.b)) / max(mx, 1e-5)));
    col *= sst(.93, 1.005, loin) * (1. - sst(1.48, 1.84, ou.y));          // (l'intérieur de l'anneau reste pur, et rien ne monte jusqu'au menu)
    ${BLOC_HARPE}
  }
  // l'anneau de lumière, au bord de l'ombre : un seul trait, toujours net ; il gonfle avec une voix, et s'illumine quand un éclat passe derrière le trou noir
  float rho_ = loin - ${ANNEAU}, sonne = uChant.y > 0. ? court(72, tour0, uAnse * 1.5, .01).x * sst(.0, .05, pied) : 0., w_ = max(uBague.y * (1. + 1.4 * uVoix + .9 * sonne + .5 * tinte), .5 / uR), vit = textureLod(uNappe, vec2(.5 - tour0 / LARGE, .16), 5.).r;
  col += uBague.x * (uBague.y / w_) * (exp(-.5 * rho_ * rho_ / (w_ * w_)) + uBague.z * exp(-abs(rho_) / uBague.w)) * (1. + 2.2 * uVoix) * mix(.78, 1.3, sst(.3, 1.3, vit)) * (.30 + .70 * sst(-1., 1., gauche)) * mix(vec3(.36, .42, 1.), vec3(.66, .84, 1.), sst(-.6, .9, gauche)) * uNaitre.y * (uVif + 3.4 * sonne + 1.8 * tinte + 1.8 * uEcho.w);
  sortie = vec4(col * sst(-.004, .008, pied), 1.);
}`

export const REGLAGES_GOUFFRE = { uEl: 14, H0: .018, uForce: 1, uChute: 1.6, uFuite: 2.2, uLoin: [12, 25], uLit: [.5, 1.5], uFoyer: [5.6, 1.3, 1], uHaut: [1.05, 4.6], uFroid: [.66, .90, 1.05], uJour: .8, uRelief: .55, uEclat: 8, uBrume: .05, uPas: 24, uPlonge: .06, uNuit: .35, uNet: .75, uPenche: [.03, .045], uTon: [.35, 1.5], uPlume: [3, .5, .1], uMasse: [.1, 1.9, .2, .8], uRayons: [1.3, .02, 2.4, .7], uBosse: .9, uBague: [2.2, .0019, .035, .016], uSol: [.066, .75, .60, .10], uTeinte: [2.6, 1.35, .30], uCrete: [.22, .032, .06, 1.5], uFeu: [5, .45, 1.5, 2.3], uReflet: [3.2, 12, 1.4, .5], uOmbre: [.06, .45, .66, .20], uChuteR: .03, uRemous: [.36, .125, .034, .007], uCourant: [.2, 1.5, 7], allure: 6.5, lent: 1, lentChute: 1, vie: 4, duree: 9, debut: 15.5, rythme: 15, tombe: 4, souffle: .62, echo: [2.4, 2.2] }
const DEVANT = `${TETE}
out vec4 sortie; uniform sampler2D uImage; uniform vec2 uTaille;
void main() { vec2 p = gl_FragCoord.xy / uTaille, e = .25 / uTaille; vec3 c = (textureLod(uImage, p + e, 0.).rgb + textureLod(uImage, p - e, 0.).rgb + textureLod(uImage, p + vec2(e.x, -e.y), 0.).rgb + textureLod(uImage, p + vec2(-e.x, e.y), 0.).rgb) * .25; sortie = vec4(max(c.r, max(c.g, c.b)), 0., 0., 1.); }`
export const PROGRAMMES_GOUFFRE = { devant: DEVANT, chemins: PROGRAMMES_TROU.chemins.replace('LOIN = 90.', `LOIN = ${f(LOIN)}`), remous: REMOUS, plumes: PLUMES, eveil: PROGRAMMES_TROU.eveil.replace('inversesqrt(r * r * r)', 'pow(r * r + ' + f(COEUR) + ', -.75)'), nappe: NAPPE, rayons: RAYONS, arche: ARCHE, ranger: PROGRAMMES_TROU.ranger, etaler: PROGRAMMES_TROU.etaler, sol: PROGRAMMES_TROU.sol }

const part = (x) => x - Math.floor(x), lisse = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
export function creerGouffre(gl, O, P, { fin = true, plus = null } = {}) {
  const T = fin ? [2048, 1152] : [1536, 864], net = !!gl.getExtension('OES_texture_float_linear'), chemins = O.cible(COLONNES, LIGNES, { fin: net }), plumes = O.cible(fin ? 4096 : 2048, fin ? 2048 : 1024, { fin: false, niveaux: true }), nappe = O.cible(...T, { fin: false, niveaux: true }), rayons = O.cible(fin ? 640 : 320, fin ? 160 : 96, { fin: false }), R = structuredClone(REGLAGES_GOUFFRE), eveils = [O.cible(256, 128, { fin: false }), O.cible(256, 128, { fin: false })], harpe = creerCordes(gl)
  const etire = gl.getExtension('EXT_texture_filter_anisotropic'); for (const c of [plumes, nappe]) { gl.bindTexture(gl.TEXTURE_2D, c.t); if (etire) gl.texParameterf(gl.TEXTURE_2D, etire.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(fin ? 16 : 8, gl.getParameter(etire.MAX_TEXTURE_MAX_ANISOTROPY_EXT))) }
  const remous = O.cible(1024, 512, { fin: false }); for (const c of [plumes, remous, ...eveils]) { gl.bindTexture(gl.TEXTURE_2D, c.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT) } eveils.forEach(O.effacer); let eveille = 0, S = null, V = null
  O.dessine(P.chemins, chemins, {}, { bandes: 8 }); const former = () => { O.dessine(P.remous, remous, { uTaille: [remous.w, remous.h], uRemous: R.uRemous }); O.dessine(P.plumes, plumes, { uTaille: [plumes.w, plumes.h], uCourant: R.uCourant, uRemousI: remous }, { bandes: 16 }); O.affiner(plumes) }; former()
  const omega = (r) => (r * r + COEUR) ** -.75, relais = (t, vie, graine) => { const n = Math.floor(t / vie), p = t / vie - n, a = p * Math.PI / 2, tour = (k) => part(k * .6180339887 + graine); return { ages: [p * vie, (p - 1) * vie], poids: [Math.cos(a), Math.sin(a)], tours: [tour(n), tour(n + 1)] } }; const REPOS = { chute: [0, 0, 1], echo: [-9, 1, 0, 0], souffle: 0, vif: 1 }; let evenement = REPOS, grain = [0, 0]
  // ce qui arrive à cet instant : une masse tombe pendant « tombe » secondes, puis son écho traverse le ciel ; toujours pareil au même moment
  const embraser = (t) => { let i = Math.floor((t - R.debut) / R.rythme); if (i >= 0 && t - R.debut < (i + .16 * part(Math.sin(i * 127.1 + 3) * 43758.5453)) * R.rythme) i--; const x = t - R.debut - (i + .16 * part(Math.sin(i * 127.1 + 3) * 43758.5453)) * R.rythme, u = x / R.tombe, y = x - R.tombe; if (i < 0 || u <= 0) return REPOS
    const l = -1 + 8 * Math.max(y, 0) ** 1.2; return { chute: [u, lisse(u / .25) * (u < 1 ? .55 + .75 * u ** 3 : 1.3 * Math.exp(-y / .55)), R.tombe], echo: y > 0 ? [l, 1.1 + .22 * l, R.echo[0] * lisse(y / .5) * Math.exp(-y / 2.2), R.echo[1] * lisse(y / .32) * Math.exp(-y / .75)] : [-9, 1, 0, 0], souffle: y > 3.8 ? 0 : R.souffle * lisse((u - .12) / .8), vif: 1 - .45 * lisse((u - .12) / .8) * (1 - lisse(y / .4)) } }
  return {
    R, nappe, harpe,
    // t : le temps de la matière, en secondes ; toutes les « vie » secondes, une nouvelle couche prend le relais
    // (« lent » : la même matière, au ralenti ; « lentChute » : la masse qui tombe et son écho, au ralenti aussi)
    tourner(t0) { const t = t0 * R.lent, p = relais(t, R.vie, 0), g = relais(t, R.duree, .37); O.dessine(P.nappe, nappe, { uTaille: T, uAges: p.ages, uPoids: p.poids, uTours: p.tours, uAgesG: g.ages, uPoidsG: g.poids, uToursG: g.tours, uAllure: R.allure, uChuteR: R.uChuteR, uPlume: R.uPlume, uMasse: R.uMasse, uPlumes: plumes, uEveil: eveils[0] }); O.affiner(nappe); O.dessine(P.rayons, rayons, { uTaille: [rayons.w, rayons.h], uRayons: R.uRayons, uBosse: R.uBosse, uNappe: nappe }); evenement = embraser(t0 * R.lentChute); grain = [Math.floor(t0 * 60) * 5.588238 % 512, Math.floor(t0 * 60) * 3.1 % 512] }, former,
    // une nouvelle, vague qui tombe vers lui, éveille la matière ; sans rien, la trace s'éteint
    eveiller(dt, vague = null) { if (!vague && eveille <= 0) return false; eveille = vague ? 5 : eveille - dt; O.dessine(P.eveil, eveils[1], { uAvant: eveils[0], uTaille: [256, 128], uDt: dt * R.allure * R.lent, uReste: Math.exp(-dt / 1.1), uVague: vague ? [...vague, 0] : [0, 1, 0, 0] }); eveils.reverse(); if (eveille <= 0) eveils.forEach(O.effacer); return true },
    passer(dt, points, tient) { return harpe.passer(dt, points, tient, (x, y) => { const q = y > -.004 ? this.ou(x, y) : null, v = q && Math.log(q.r / RIN) / SMAX; return q && v > -.03 && v < .8 ? { a: Math.atan2(x, y), x: v } : null }) },
    dessiner(cible, { centre, rayon, cadre, zone, naitre = [1, 1], voix = 0, el = R.uEl }) { O.dessine(P.arche, cible, { ...R, ...plus?.(), ...harpe.valeurs(), uAnse: harpe.R.vitesse, uCourse: R.allure, uEl: el, uCentre: centre, uR: rayon, uChemins: chemins, uNappe: nappe, uRayon: rayons, uChutee: evenement.chute, uEcho: evenement.echo, uSouffle: evenement.souffle, uVif: evenement.vif, uLieu: [1.45, 4.75], uGrain: grain, uNaitre: [naitre[0], naitre[1], 0, 0], uVoix: voix }, { cadre, zone }) },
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
