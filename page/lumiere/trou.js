// Le trou noir, calculé en direct pour chaque point de l'écran : la lumière est suivie autour de lui (Schwarzschild), la matière du film tourne,
// s'étire et s'effiloche. Rien n'est filmé : on peut donc l'éveiller du doigt, la faire vibrer avec une voix, l'agrandir sans jamais la voir floue.
// Le sol noir est calculé de la même façon : il ne montre que ce qui est au-dessus de lui, étiré vers nous.
import { TETE } from './matieres.js'
import { creerCordes, FILS_GLSL, HARPE } from './cordes.js'

const LIGNES = 768, COLONNES = 256, ANGLE = 3.95, BC = 5.19615242, SERRE = .002, G0 = Math.log(1 + BC / SERRE), G1 = G0 + Math.log(1 + 60 / SERRE), LOIN = 90, RIN = 4.5, SMAX = 2.1848020, BANDES = 18, HAUT = .15, PROFOND = 3.6
export const ANNEAU = .9906
const f = (x) => (Number.isInteger(x) ? x + '.' : String(x))
const COMMUN = `${TETE}
const float RIN = 4.5, ROUT = 40., SMAX = 2.1848020, PLONGE = 3.1, FMAX = .0566527777, BC = ${BC}, LOIN = ${f(LOIN)};
void pas4(inout float u, inout float d, float h) {
  float a1 = 3. * u * u - u, u2 = u + .5 * h * d, d2 = d + .5 * h * a1, a2 = 3. * u2 * u2 - u2, u3 = u + .5 * h * d2, d3 = d + .5 * h * a2, a3 = 3. * u3 * u3 - u3;
  float u4 = u + h * d3, d4 = d + h * a3, a4 = 3. * u4 * u4 - u4;
  u += h / 6. * (d + 2. * d2 + 2. * d3 + d4); d += h / 6. * (a1 + 2. * a2 + 2. * a3 + a4);
}
`
// tous les chemins que la lumière peut suivre autour de lui, une fois pour toutes : une ligne par rayon, une colonne par angle parcouru
const CHEMINS = `${COMMUN}
out vec4 sortie;
void main() {
  float t = gl_FragCoord.y / ${f(LIGNES)} * ${f(G1)} - ${f(G0)}, b = max(BC + sign(t) * ${f(SERRE)} * (exp(abs(t)) - 1.), 1e-3), u = 1. / LOIN, v = sqrt(max(1. / (b * b) - u * u * (1. - 2. * u), 0.)); int n = int(gl_FragCoord.x);
  for (int i = 0; i < n; i++) { pas4(u, v, ${f(ANGLE / (COLONNES - 1))}); if (u > .5) { u = .6; v = 0.; break; } if (u <= 0.) { u = -.02; v = 0.; break; } }
  sortie = vec4(u, v, 0., 1.);
}`
// la moyenne de la matière à chaque distance
const MOYENNES = `${TETE}
out vec4 sortie; uniform sampler2D uMatiere;
void main() { vec4 s = vec4(0.); for (int i = 0; i < 192; i++) s += textureLod(uMatiere, vec2((float(i) + .5) / 192., gl_FragCoord.y / 768.), 3.); sortie = s / 192.; }`
// une nouvelle tombe vers le trou noir : une vague de lumière traverse la matière, et la trace s'éteint derrière elle
const EVEIL = `${COMMUN}
out vec4 sortie; uniform sampler2D uAvant; uniform vec2 uTaille; uniform float uDt, uReste; uniform vec4 uVague;                    // distance, épaisseur, force
void main() {
  vec2 p = gl_FragCoord.xy / uTaille; float x = (gl_FragCoord.y - .5) / (uTaille.y - 1.), r = RIN * exp(x * SMAX), e = textureLod(uAvant, vec2(p.x - inversesqrt(r * r * r) * uDt / (2. * PI), p.y), 0.).r * uReste;
  if (uVague.z > 0.) { float k = (x * SMAX - log(uVague.x / RIN)) / uVague.y; e = max(e, uVague.z * exp(-.5 * k * k)); }
  sortie = vec4(max(e - .0004, 0.), 0., 0., 1.);
}`
// la matière de cet instant, à plat : l'angle en largeur, la distance en hauteur. Deux temps de la même matière se relaient : elle tourne sans jamais s'enrouler
const NAPPE = `${COMMUN}
out vec4 sortie; uniform vec2 uTaille, uAges, uPoids, uTours, uSpirale; uniform float uSature, uPli; uniform vec4 uFils, uFins, uErode, uAmas, uSoie; uniform sampler2D uMatiere, uMoyennes, uEveil;
float om, lr, soie;
// « uModele » : la matière garde la forme d'un modèle (l'image du 25 décembre), comme une cascade : ses grandes flammes tiennent en place, et la lumière coule dedans. Ce qui coule est lu deux fois, un peu en amont et un peu en aval, et les deux se relaient
uniform vec4 uModele, uVies[3]; uniform vec2 uDecales, uTient;            // uModele : l'âge de ses deux couches, leurs poids (0 : pas de modèle) ; uVies : pour chaque relais, l'avance des deux lectures et leurs poids ; uDecales : les fils fins, eux, ne reviennent jamais pareils ; uTient : combien les grandes formes tiennent, et à partir de quelle taille
vec4 lire(float a, float k, float d, float v, float lod) { return textureLod(uMatiere, vec2(a * k + d, v), lod); }
vec4 coule(float t, float k, float d, float v, float lod, vec4 A, vec4 B, vec2 o, vec4 m) {
  return ((lire(t - om * (uModele.x + A.x), k, d + o.x, v, lod) - m) * A.z + (lire(t - om * (uModele.x + A.y), k, d + o.y, v, lod) - m) * A.w) * uModele.z + ((lire(t - om * (uModele.y + B.x), k, d + .19 + o.x, v, lod) - m) * B.z + (lire(t - om * (uModele.y + B.y), k, d + .19 + o.y, v, lod) - m) * B.w) * uModele.w;
}
vec4 lis(float tour, float n, float d, float v, float lod, int s) {
  float t = tour + uSpirale.x * lr, k = n / (2. * PI); vec4 m = textureLod(uMoyennes, vec2(.5, v), 0.);
  if (uModele.z <= 0.) return m + ((lire(t - om * uAges.x, k, d + uTours.x, v, lod) - m) * uPoids.x + (lire(t - om * uAges.y, k, d + uTours.y, v, lod) - m) * uPoids.y) * soie;
  vec4 A = uVies[s], B = uVies[s == 0 ? 1 : s], o_ = vec4(s == 2 ? uDecales : vec2(0.), 0., 0.), c = coule(t, k, d, v, lod, A, B, o_.xy, m);
  float L = max(lod, uTient.y); vec4 forme = (lire(t - om * uModele.x, k, d, v, L) - m) * uModele.z + (lire(t - om * uModele.y, k, d + .19, v, L) - m) * uModele.w, passe = lod >= uTient.y ? c : coule(t, k, d, v, L, A, B, o_.xy, m);
  return m + (c + uTient.x * forme - min(uTient.x, 1.) * passe) * soie;
}
float plie(float x) { return (abs(fract(x * .5) * 2. - 1.) * 700. + 34.) / 768.; }
void main() {
  vec2 p = gl_FragCoord.xy / uTaille; float tour = p.x * 2. * PI, x = (gl_FragCoord.y - .5) / (uTaille.y - 1.), eveil = textureLod(uEveil, vec2(p.x, (x * 127. + .5) / 128.), 0.).r;
  // (la vague entraîne les fils avec elle, vers l'anneau)
  x = clamp(x + uPli * eveil, 0., 1.); float r = RIN * exp(x * SMAX), v = (x * 767. + .5) / 768.; om = inversesqrt(r * r * r); lr = x * SMAX;
  // aux deux pieds de l'arche, la matière se voit par la tranche : ses amas y deviennent de longs fils de soie, qui descendent et s'étalent
  soie = 1. - uSoie.x * pow(abs(sin(tour)), uSoie.y) * sst(uSoie.z, uSoie.w, r);
  vec4 m = lis(tour, 1., 0., v, 0., 0), grand = lis(tour, 1., .53, plie(x * 1.7 + .2), 4., 0);
  // des fils de plus en plus fins, tirés de la même matière ; ils naissent et s'éteignent le long de leur course
  vec4 f1 = lis(tour, uFils.z, .37, plie(x * uFils.y), uFils.w, 2), f2 = lis(tour, uFins.z, .71, plie(x * uFins.y + .31), uFins.w, 2); float l1 = 1. + .5 * sst(6., 12., r) - .8 * sst(18., 36., r);
  m.rgb += (f1.gbr - .5) * uFils.x * l1 * (.5 + 1. * sst(.35, .7, grand.r)) + (f2.brg - .5) * uFins.x * l1 * (.35 + 1.3 * sst(.35, .7, grand.g)) + (grand.b - .5) * uAmas.x * sst(4.6, 9., r);
  // loin du trou noir, seuls les fils les plus denses tiennent : la matière s'effiloche
  float lache = sst(uErode.x, uErode.y, r + uAmas.y * r * (grand.g - .5)); vec3 D = exp(m.rgb * 4.6 - 3.2) * (.85 + .15 * m.a); D = pow(max(D, 1e-4), vec3(1. + uErode.z * lache)) * mix(1., uErode.w, lache);
  D = D * (1. + D / 30.) / (1. + D / uSature); sortie = vec4(min(D, vec3(9.)), eveil);
}`
const ARCHE = `${COMMUN}
out vec4 sortie; uniform vec2 uCentre, uNappeT, uLoin; uniform float uR, uEl, uForce, H0; uniform sampler2D uChemins, uNappe; uniform vec4 uFlou, uCalme, uNaitre, uBague; uniform vec4 uHaut; uniform vec3 uFroid; uniform vec2 uTon, uChaud; uniform vec4 uFoyer; uniform float uVoix, uAnse; uniform vec4 uPas;                    // combien de pas pour traverser la matière : en face, par la tranche, et où l'on passe de l'un à l'autre
${HARPE}
vec2 chemin(float b, float a) { float x = b - BC, v = (sign(x) * log(1. + abs(x) / ${f(SERRE)}) + ${f(G0)}) / ${f(G1)}; return textureLod(uChemins, vec2((a * ${f((COLONNES - 1) / ANGLE)} + .5) / ${f(COLONNES)}, v), 0.).rg; }
float epais(float r) { return H0 * mix(1., uFlou.w, sst(7., 26., r)); }
void main() {
  vec2 ou = (gl_FragCoord.xy - uCentre) / uR; float loin = length(ou), pied = ou.y, tour0 = atan(ou.x, ou.y); sortie = vec4(0., 0., 0., 1.); if (ou.y < -.02) return;
  float el = uEl * PI / 180., foc = LOIN / BC; vec3 e1 = vec3(cos(el), 0., sin(el)), haut = vec3(-sin(el), 0., cos(el)), d = normalize(-e1 + ou.x / foc * vec3(0., 1., 0.) + ou.y / foc * haut);
  float c = -dot(d, e1), s = max(sqrt(max(0., 1. - c * c)), 1e-5), b = LOIN * s / sqrt(1. - 2. / LOIN); vec3 e2 = normalize(d + c * e1);
  // où ce rayon traverse la matière, et de combien elle bouge d'un point de l'écran au suivant : on la lit juste assez douce pour qu'elle ne scintille jamais
  float A = sqrt(e1.z * e1.z + e2.z * e2.z) + 1e-6, phc = mod(atan(-e1.z, e2.z), PI); vec2 qm = chemin(b, phc); float rm = 1. / clamp(qm.x, .018, .33), sm = log(rm / RIN), fs = min(max(abs(dFdx(sm)), abs(dFdy(sm))), .2), m = epais(rm);
  vec3 col = vec3(0.); float doux = 0., tr = 1., eveil = 0., vu = 1., front = 0., dense = 0., poids = 1e-4, gauche = -sin(tour0);
  if (uNaitre.x < 1.) { float tau = .66 * (1. - clamp(sm / 1.7, 0., 1.)) + .34 * pow(max(ou.y, 0.) / max(loin, 1e-3), 1.6), n = uNaitre.x * 1.22; vu = sst(tau - .01, tau + .16, n); front = exp(-pow((n - tau - .08) / .07, 2.)) * (1. - uNaitre.x); }
  if ((ou.y < .16 || loin > .94) && vu > 0.) {
    int N = int(mix(uPas.y, uPas.x, sst(uPas.z, uPas.w, A)) + .5); float ds = 4.4 / float(N), sens = sign(cos(phc) * e2.z - sin(phc) * e1.z), pres = exp(-pow(max(ou.y, 0.) / uCalme.z, 2.)) * sst(.98, 1.5, abs(ou.x));
    for (int i = 0; i < 64; i++) { if (i >= N) break;
      float z = -2.2 + ds * (float(i) + .5), w = clamp(z * m / A, -.985, .985), dp = ds * m / A / sqrt(1. - w * w), ph = phc + asin(w); if (ph < .02) continue;
      vec2 uv = chemin(b, ph); float u = uv.x, v = uv.y; if (u > .32) break; if (u < .03) continue; float r = 1. / u, mince = epais(r), zr = sens * z * m / mince, rr = max(r, RIN), sr = abs(log(r / RIN)); if (abs(zr) > 2.6 || r > uLoin.y) continue;
      vec3 q = cos(ph) * e1 + sin(ph) * e2, t = -sin(ph) * e1 + cos(ph) * e2; float qq = max(dot(q.xy, q.xy), 1e-4), coin = pow(abs(q.y) / sqrt(qq), 4.) * sst(4.5, 10., r);
      // la matière, à cette hauteur
      vec4 D = textureGrad(uNappe, vec2(atan(q.y, q.x) / (2. * PI), (sr / SMAX * (uNappeT.y - 1.) + .5) / uNappeT.y), vec2(e1.x * e2.y / qq / (2. * PI), -v / u / SMAX) * dp * uFlou.x * (1. + uFlou.y * pres), vec2(uFlou.y * pres / uNappeT.x, fs / SMAX * (1. + uFlou.y * pres))); float ha = clamp((zr + 2.) * .5, 0., 1.9999), Dn = mix(ha < 1. ? mix(D.x, D.y, ha) : mix(D.y, D.z, ha - 1.), .6, uCalme.x * pres);
      // son éclat, sa chaleur, et l'effet de sa course vers nous
      float rp = RIN / rr, F = max(rp * rp * rp * (1. - sqrt(rp)) / FMAX, 0.) + .12 * sst(PLONGE, RIN, r) * (1. - sst(RIN, RIN * 1.15, r)); vec3 Tv = -v / (u * u) * q + r * t; float tn = length(Tv) + 1e-9, rase = abs(Tv.z) / tn;
      float rd = max(r, 3.05), beta = min(inversesqrt(max(rd - 2., .05)), .95), cosk = dot(vec2(-q.y, q.x), -Tv.xy) / (sqrt(qq) * tn + 1e-9), g = max(1. + .6 * (sqrt(1. - beta * beta) / (1. - beta * cosk) * sqrt(max(1. - 2. / rd, .01)) - 1.), .05), foyer = exp(-pow((r - uFoyer.x) / (r < uFoyer.x ? uFoyer.y * .55 : uFoyer.y), 2.)) * (.25 + .75 * sst(.60, .95, g));
      float dl = tn / r * (rase / max(rase, .1) + .02) * dp / mince, g0 = exp(-.5 * zr * zr), rho = g0 * Dn, base = F * (1. - sst(uLoin.x, uLoin.y, r)) * pow(rp, uFlou.z + uCalme.w * coin) * (1. + uFoyer.z * foyer) * pow(g, 3.5) * uForce * 4.8 * dl * tr;
      col += pow(rho, 1.7 + D.a) * base * (1. + 2.3 * D.a) * couleur(clamp(pow(F, uChaud.y) * pow(g, 1.3) * uChaud.x * (.82 + .32 * pow(min(Dn, 4.), .4)) + uFoyer.w * foyer * sst(.1, 1.4, Dn) + .08 * D.a, 0., 1.)); doux += pow(g0 * .62, 1.7) * base * (1. + 2.1 * D.a); eveil += D.a * dl * g0; dense += rho * dl; poids += g0 * dl;
      tr *= exp(-(.6 - .6 * sst(6., 11., rr)) * rho * (1. - sst(16., 40., r)) * dl * .4);
    }
    // un grand photographe retient les blancs sans toucher aux fils : c'est la lumière moyenne du lieu qui règle l'ouverture, jamais le point lui-même
    doux = max(doux, 0.); col *= 1. / (1. + pow(doux / uHaut.x, uHaut.y) + doux / uHaut.w); float mx = max(col.r, max(col.g, col.b)); col *= uHaut.z / (uHaut.z + mx) * vu * (1. + 1.6 * front) * (1. + .16 * uVoix); mx = max(col.r, max(col.g, col.b)); col *= mix(vec3(1.), vec3(.34, .60, 1.), (1. - sst(uTon.x, uTon.y, mx)) * sst(.25, .7, min(col.r, min(col.g, col.b)) / max(mx, 1e-5)));
    // (un blanc brûlant tire vers le bleu, jamais vers le crème)
    col *= mix(vec3(1.), uFroid, sst(.55, .95, min(col.r, min(col.g, col.b)) / max(mx, 1e-5)));
    // les cordes que la main a pincées : la matière retient son souffle, et une crête de lumière la traverse ; sous la main, les fils renvoient un reflet de soie
    if (uChant.y > 0.) {
      const float PAR = ${f(FILS_GLSL.FILS / FILS_GLSL.LARGE)}; float n = sm / SMAX * PAR, pn = max(fs / SMAX * PAR, 1e-4), som = 0., creux = 0., feu = 0., ecume = exp(-pow(max(ou.y, 0.) / .34, 2.)) * sst(1.2, 1.75, abs(ou.x)); vec3 l = vec3(0.), froid = mix(vec3(.11, .38, 1.), vec3(.23, .29, 1.), .5 - .5 * gauche); float a = tour0, pa = 1. / (loin * uR);          // (l'angle le long de l'arche telle qu'on la voit : dans la vraie matière, vue par la tranche, la lumière la traverserait d'un coup)
     
      if (n > -1.5 && n < ${f(FILS_GLSL.FILS)} + 1.5) for (int j = -1; j <= 1; j++) {
        int i = int(floor(n)) + j; if (i < 0 || i >= ${FILS_GLSL.FILS}) continue; vec4 z = texelFetch(uCordes, ivec2(${FILS_GLSL.COUPS}, i), 0), m = texelFetch(uCordes, ivec2(${FILS_GLSL.COUPS} + 1, i), 0);
        vec2 onde = court(i, a, uAnse * z.w, .5 * pa); float c = onde.x, e = n - z.x, w = sqrt(z.y * z.y + .16 * pn * pn), g = exp(-.5 * e * e / (w * w)) * z.y / w, k = max(0., 1. - e * e / 1.40), p = max(0., 1.19 - abs(e)); k *= k;
        float soie = uReflet.x * uTenue.z * m.z * exp(-abs(z.x - uTenue.y) / uReflet.y) * exp(-.5 * pow((a - uTenue.x - m.x) / (m.y * uReflet.z), 2.)), q = z.z * c + soie * uReflet.w, h = g * q;
        som += p; creux += p * onde.y; feu += k * (.18 * c + z.z * c + soie); l += froid * (uFeu.y * k * q + uFeu.z * h * (1. - .85 * ecume)) + vec3(.60, .83, 1.) * uFeu.w * h * h * (1. - .92 * ecume);
      }
      creux /= max(som, 1e-3); float la = vu * (1. - sst(9., 19., rm)) * sst(.006, .075, pied) * mix(.55, 1.4, sst(.12, 1.3, dense / poids)); float nuit = (1. - (1. - uOmbre.x * uTenue.w) * (1. - uOmbre.y * uTenue.z * exp(-.5 * pow((a - uTenue.x) / .42, 2.))) * (1. - uOmbre.z * min(1., creux))) * vu; col *= (1. - nuit) * mix(vec3(1.), vec3(.42, .74, 1.12), nuit);           // (aux pieds, l'aiguille se défait : c'est l'écume elle-même qui s'allume)
      col += (col * uFeu.x * feu * (1. + .5 * ecume) + l * uChant.y * mix(.8, 1.15, .5 + .5 * gauche)) * la;
    }
  }
  // l'anneau de lumière, au bord de l'ombre : un seul trait, toujours net ; il respire avec la matière qui passe derrière et gonfle avec une voix
  float rho_ = loin - ${ANNEAU}, sonne = uChant.y > 0. ? court(${FILS_GLSL.FILS}, tour0, uAnse * 1.5, .01).x * sst(.0, .05, pied) : 0., w_ = max(uBague.y * (1. + 1.4 * uVoix + .9 * sonne), .5 / uR), vit = textureLod(uNappe, vec2(tour0 / (2. * PI) + .5, .16), 6.).g;
  col += uBague.x * (uBague.y / w_) * (exp(-.5 * rho_ * rho_ / (w_ * w_)) + uBague.z * exp(-abs(rho_) / uBague.w)) * (1. + 2.2 * uVoix) * mix(.78, 1.3, sst(.3, 1.3, vit)) * (.30 + .70 * sst(-1., 1., gauche)) * mix(vec3(.36, .42, 1.), vec3(.66, .84, 1.), sst(-.6, .9, gauche)) * uNaitre.y * (1. + 3.4 * sonne);
  sortie = vec4(col * sst(-.004, .008, pied), 1.);
}`
// ——— Le sol noir ———
// ce qui est au-dessus de l'horizon, rangé en bandes : chaque point de la largeur, à dix-huit hauteurs
const RANGER = `${TETE}
out vec4 sortie; uniform sampler2D uImage; uniform float uHorizonV, uRv, uL;
void main() { float x = gl_FragCoord.x / uL, h = floor(gl_FragCoord.y); vec3 s = vec3(0.); for (int i = 0; i < 9; i++) { float y = uHorizonV + (h + (float(i) + .5) / 9.) * ${f(HAUT)} * uRv; if (y < 1.) s += textureLod(uImage, vec2(x, y), 0.).rgb; } sortie = vec4(s / 9., 1.); }`
const ETALER = `${TETE}
out vec4 sortie; uniform sampler2D uImage; uniform float uL, uS;
void main() { vec2 p = vec2(gl_FragCoord.x / uL, gl_FragCoord.y / ${f(BANDES)}); vec3 s = vec3(0.); float n = 0.; for (int i = -10; i <= 10; i++) { float t = float(i) / 10. * 2.4, k = exp(-.5 * t * t); s += textureLod(uImage, p + vec2(t * uS / uL, 0.), 0.).rgb * k; n += k; } sortie = vec4(s / n, 1.); }`
// un sol poli reflète mieux au loin que sous nos pieds, et étire chaque lumière vers nous
const SOL = `${TETE}
out vec4 sortie; uniform sampler2D uNet, uDoux, uLarge; uniform vec2 uTaille; uniform float uLarge_; uniform vec4 uSol; uniform vec3 uTeinte;                            // force, étirement, profondeur, largeur ; ce que le sol noir boit, plus on descend
void main() {
  vec2 p = gl_FragCoord.xy / uTaille; float a = p.y * p.y * ${f(PROFOND)}; vec3 s = vec3(0.);
  for (int j = 0; j < ${BANDES}; j++) { float b = (float(j) + .5) * ${f(HAUT)}, e = (b - a * .8) / uSol.y, w = exp(-.5 * e * e), l = uSol.w * (.10 + a + b) * .5, v = (float(j) + .5) / ${f(BANDES)}; vec3 n = textureLod(uNet, vec2(p.x, v), 0.).rgb, d = textureLod(uDoux, vec2(p.x, v), 0.).rgb, g = textureLod(uLarge, vec2(p.x, v), 0.).rgb;
    s += w * (l < .045 ? mix(n, d, sst(.008, .045, l)) : mix(d, g, sst(.045, .16, l))); }
  float dehors = sst(.75, 1.15, abs(p.x - .5) * uLarge_); s *= uSol.x * exp(-a / uSol.z) * (.35 + .65 * exp(-a / .16)) * mix(1., mix(.45, 1., dehors), sst(.05, .5, a)); sortie = vec4(s * exp(-(a + .28) * uTeinte), 1.);
}`

export const REGLAGES_TROU = { uFlou: [1, 1, 2.9, .30], uCalme: [.8, 0, .05, 1.2], uLoin: [8.5, 25], H0: .0075, uSature: 3.4, uPli: .05, uTon: [.1, 1.5], uHaut: [3.5, .76, 24, 4], uFroid: [.77, .92, 1.07], uChaud: [.64, .25], uFoyer: [6.1, 1.5, 6, .28], uErode: [5.5, 17, 2.2, 1], uBague: [2.2, .0019, .035, .016], uFils: [.22, 3, 2, 0], uFins: [.34, 7, 3, 0], uAmas: [.75, .7, 0, 0], uSoie: [.8, .9, 3.5, 7], uSpirale: [1.5, 0], uSol: [.066, .75, .60, .10], uTeinte: [2.6, 1.35, .30], uForce: .8, uEl: 3, uPas: [12, 26, .12, .6], uCrete: [.22, .032, .06, 1.5], uFeu: [5, .45, 1.5, 2.3], uReflet: [3.2, 12, 1.4, .5], uOmbre: [.06, .45, .66, .20] }
// la forme de l'image envoyée le 25 décembre : ce qui coule dedans va à cette vitesse, et se relaie toutes les tant de secondes (deux grandes couches, puis les fils fins) ; à chaque retour, le dessin s'écarte un peu : il n'est jamais deux fois pareil
export const MODELE = { vitesse: 2.4, relais: [5.2, 6.9, 8.3], lien: 0, ecart: 2.2, tient: [1.12, 3] }
export const PROGRAMMES_TROU = { chemins: CHEMINS, moyennes: MOYENNES, eveil: EVEIL, nappe: NAPPE, arche: ARCHE, ranger: RANGER, etaler: ETALER, sol: SOL }

export function creerTrou(gl, O, P, matiere, { fin = true } = {}) {
  const T = [fin ? 2048 : 1024, fin ? 1536 : 768], net = !!gl.getExtension('OES_texture_float_linear'), chemins = O.cible(COLONNES, LIGNES, { fin: net }), moyennes = O.cible(1, 768, { fin: false }), nappe = O.cible(...T, { fin: false, niveaux: true }), R = structuredClone(REGLAGES_TROU), eveils = [O.cible(256, 128, { fin: false }), O.cible(256, 128, { fin: false })], harpe = creerCordes(gl)
  const etire = gl.getExtension('EXT_texture_filter_anisotropic'); gl.bindTexture(gl.TEXTURE_2D, nappe.t); if (etire) gl.texParameterf(gl.TEXTURE_2D, etire.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(fin ? 16 : 8, gl.getParameter(etire.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  for (const c of [nappe, ...eveils]) { gl.bindTexture(gl.TEXTURE_2D, c.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT) } eveils.forEach(O.effacer); let eveille = 0, S = null
  O.dessine(P.chemins, chemins, {}, { bandes: 8 }); O.dessine(P.moyennes, moyennes, { uMatiere: matiere })
  return {
    R, nappe,
    // t : le temps de la matière, en secondes. Toutes les seize secondes, une nouvelle couche prend le relais ; chacune garde le même départ toute sa vie : on ne voit aucun raccord, et le dessin ne revient jamais
    tourner(t, vitesse = 1.5) { const M = R.modele, vie = (T) => { const x = (t - 5) / T, n = Math.floor(x), p = x - n, a = p * Math.PI / 2, k = 1 / Math.sqrt(1 + M.lien * Math.sin(2 * a)), d = T * M.vitesse, j = (i) => M.ecart * Math.sin(2.4 * i); return { n, v: [p * d + j(n), (p - 1) * d + j(n + 1), Math.cos(a) * k, Math.sin(a) * k] } }, V = M ? M.relais.map(vie) : null, dec = (k) => (((k * .31) % 1) + 1) % 1
      const n = Math.floor(t / 16), p = t / 16 - n, a = p * Math.PI / 2, d = 16 * vitesse, tour = (k) => (((k * .19) % 1) + 1) % 1; O.dessine(P.nappe, nappe, { uTaille: T, uAges: [12 + p * d, 12 + (p - 1) * d], uPoids: [Math.cos(a), Math.sin(a)], uTours: [tour(n), tour(n + 1)], uFils: R.uFils, uFins: R.uFins, uErode: R.uErode, uAmas: R.uAmas, uSoie: R.uSoie, uSpirale: R.uSpirale, uSature: R.uSature, uPli: R.uPli, uMatiere: matiere, uMoyennes: moyennes, uEveil: eveils[0], uModele: M ? [19.5, -4.5, .88192, .4714] : [0, 0, 0, 0], uVies: V ? V.map((z) => z.v) : [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], uTient: M ? M.tient : [0, 0], uDecales: V ? [dec(V[2].n), dec(V[2].n + 1)] : [0, 0] }); O.affiner(nappe) },
    // une nouvelle, vague qui tombe vers lui, éveille la matière ; sans rien, la trace s'éteint
    eveiller(dt, vague = null) { if (!vague && eveille <= 0) return false; eveille = vague ? 5 : eveille - dt; O.dessine(P.eveil, eveils[1], { uAvant: eveils[0], uTaille: [256, 128], uDt: dt * 1.5, uReste: Math.exp(-dt / 1.1), uVague: vague ? [...vague, 0] : [0, 1, 0, 0] }); eveils.reverse(); if (eveille <= 0) eveils.forEach(O.effacer); return true },
    // la main passe : points, en rayons de l'ombre (y vers le haut) ; vrai tant qu'une corde chante
    harpe, passer(dt, points, tient) { return harpe.passer(dt, points, tient, (x, y) => { const q = y > -.004 ? this.ou(x, y) : null, v = q && Math.log(q.r / RIN) / SMAX; return q && v > -.03 && v < .8 ? { a: Math.atan2(x, y), x: v } : null }) },
    // centre et rayon en points de l'image à remplir, depuis son bas gauche ; naitre : la matière qui arrive, puis l'anneau
    dessiner(cible, { centre, rayon, cadre, zone, naitre = [1, 1], voix = 0, el = R.uEl }) { O.dessine(P.arche, cible, { ...R, ...harpe.valeurs(), uAnse: harpe.R.vitesse, uEl: el, uCentre: centre, uR: rayon, uNappeT: T, uChemins: chemins, uNappe: nappe, uNaitre: [naitre[0], naitre[1], 0, 0], uVoix: voix }, { cadre, zone }) },
    // le sol, d'après une image déjà adoucie de ce qui est au-dessus de lui (horizon et rayon en parts de sa hauteur)
    refleter(image, { horizon, rayon, large }) {
      const l = image.w; if (!S || S.l !== l) { if (S) [S.a, S.b, S.c, S.sol].forEach(O.jeter); S = { l, a: O.cible(l, BANDES, { fin: false }), b: O.cible(l, BANDES, { fin: false }), c: O.cible(l, BANDES, { fin: false }), sol: O.cible(l, 128, { fin: false }) } }
      O.dessine(P.ranger, S.a, { uImage: image, uHorizonV: horizon, uRv: rayon, uL: l }); O.dessine(P.etaler, S.b, { uImage: S.a, uL: l, uS: .045 * large }); O.dessine(P.etaler, S.c, { uImage: S.b, uL: l, uS: .15 * large }); O.dessine(P.sol, S.sol, { uNet: S.a, uDoux: S.b, uLarge: S.c, uTaille: [l, 128], uSol: R.uSol, uTeinte: R.uTeinte, uLarge_: l / large }); return S
    },
    // où la matière se trouve derrière un point de l'image (x, y en rayons de l'ombre, y vers le haut) : son angle et sa distance
    ou(x, y, degres = R.uEl) {
      const el = degres * Math.PI / 180, k = LOIN / BC, C = Math.cos(el), Z = Math.sin(el), n = (v) => { const l = Math.hypot(...v); return v.map((z) => z / l) }, e1 = [C, 0, Z], d = n([-C - y / k * Z, x / k, -Z + y / k * C]), c = -(d[0] * e1[0] + d[2] * e1[2]), s = Math.sqrt(Math.max(0, 1 - c * c)), b = LOIN * s / Math.sqrt(1 - 2 / LOIN), e2 = n([d[0] + c * e1[0], d[1], d[2] + c * e1[2]]), ph = (Math.atan2(-e1[2], e2[2]) + 2 * Math.PI) % Math.PI
      let u = 1 / LOIN, v = Math.sqrt(Math.max(1 / (b * b) - u * u * (1 - 2 * u), 0)); const N = 160, h = ph / N, g = (z) => 3 * z * z - z; for (let i = 0; i < N; i++) { const a1 = g(u), u2 = u + .5 * h * v, v2 = v + .5 * h * a1, a2 = g(u2), u3 = u + .5 * h * v2, v3 = v + .5 * h * a2, a3 = g(u3), u4 = u + h * v3, v4 = v + h * a3; u += h / 6 * (v + 2 * v2 + 2 * v3 + v4); v += h / 6 * (a1 + 2 * a2 + 2 * a3 + g(u4)); if (u > .4 || u <= 0) return null } if (u > .32 || u < 1 / 30) return null
      const q = [Math.cos(ph) * e1[0] + Math.sin(ph) * e2[0], Math.cos(ph) * e1[1] + Math.sin(ph) * e2[1]]; return { tour: Math.atan2(q[1], q[0]), r: 1 / u }
    },
    jeter() { [chemins, moyennes, nappe, ...eveils, ...(S ? [S.a, S.b, S.c, S.sol] : [])].forEach(O.jeter); harpe.jeter() },
  }
}
