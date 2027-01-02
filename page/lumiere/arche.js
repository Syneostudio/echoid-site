// L'arche de la version 15, telle quelle : sa lumière, son espace noir autour de l'anneau, refermé en bas à gauche par la lumière. Elle n'est plus recalculée :
// c'est son image (arche.webp, ailes.webp : la même que dans les versions 10 à 17), puis son film (arche-2560.mp4 : seize secondes qui tournent sans fin). Dessus, la harpe de cordes.js, au caractère près : les cordes suivent la matière que l'on voit.
import { creerFilm, LIRE } from './film.js'
import { ANNEAU, creerTrou, PROGRAMMES_TROU } from './trou.js'

const { arche } = PROGRAMMES_TROU, DEBUT = arche.slice(0, arche.indexOf('void main() {')), BLOC_HARPE = arche.slice(arche.indexOf('if (uChant.y > 0.) {'), arche.indexOf("  }\n  // l'anneau de lumière")), SONNE = arche.match(/sonne = (uChant\.y > 0\. \?[^;]*? : 0\.), w_/)[1]
const ARCHE = `${DEBUT}
uniform sampler2D uAiles, uEveil;
${LIRE}
void main() {
  vec2 ou = (gl_FragCoord.xy - uCentre) / uR; float loin = length(ou), pied = ou.y, tour0 = atan(ou.x, ou.y); sortie = vec4(0., 0., 0., 1.); if (ou.y < -.02) return;
  vec3 col = vue(uArche, ou); if (uFondu > 0.) col = mix(col, vue(uArche2, ou), uFondu);
  vec2 aile = vec2(ou.x * 226. / 2600. + .5, 1. - (ou.y * 226. + 2.) / 200.); if (aile.y > 0. && aile.y < 1. && abs(aile.x - .5) < .5) col += ouvre(textureLod(uAiles, aile, 0.).rgb);
  // la naissance : la lumière monte des deux pieds de l'arche et se referme en haut
  float vu = 1. - sst(-.30, 0., atan(ou.y, abs(ou.x)) / (PI * .5) - uNaitre.x * 1.3), gauche = -sin(tour0); col *= vu * (1. + .5 * uVoix);
  // où se trouve, dans le disque, la matière que l'on voit derrière ce point : c'est elle que les cordes suivent
  float el = uEl * PI / 180., foc = LOIN / BC; vec3 e1 = vec3(cos(el), 0., sin(el)), haut = vec3(-sin(el), 0., cos(el)), d = normalize(-e1 + ou.x / foc * vec3(0., 1., 0.) + ou.y / foc * haut);
  float c = -dot(d, e1), s = max(sqrt(max(0., 1. - c * c)), 1e-5), b = LOIN * s / sqrt(1. - 2. / LOIN); vec3 e2 = normalize(d + c * e1);
  float phc = mod(atan(-e1.z, e2.z), PI); vec2 qm = chemin(b, phc); float rm = 1. / clamp(qm.x, .018, .33), sm = log(rm / RIN), fs = min(max(abs(dFdx(sm)), abs(dFdy(sm))), .2);
  float poids = 1., dense = .12 + 1.1 * sst(.01, .7, max(col.g, col.b)); vec3 qc = cos(phc) * e1 + sin(phc) * e2;
  if ((ou.y < .16 || loin > .94) && vu > 0.) {
    // une nouvelle qui tombe vers lui éveille la matière au passage
    col *= 1. + 1.3 * textureLod(uEveil, vec2(atan(qc.y, qc.x) / (2. * PI), (clamp(sm / SMAX, 0., 1.) * 127. + .5) / 128.), 0.).r * sst(-.02, .1, sm);
    ${BLOC_HARPE}
  }
  // l'anneau est déjà dans l'image ; il s'allume un peu plus quand les cordes chantent
  float sonne = ${SONNE}; if (sonne > 0.) { float rho_ = loin - ${ANNEAU}, w_ = max(uBague.y * (1. + .9 * sonne), .5 / uR); col += 3.4 * sonne * uBague.x * (uBague.y / w_) * (exp(-.5 * rho_ * rho_ / (w_ * w_)) + uBague.z * exp(-abs(rho_) / uBague.w)) * (.30 + .70 * sst(-1., 1., gauche)) * mix(vec3(.36, .42, 1.), vec3(.66, .84, 1.), sst(-.6, .9, gauche)) * vu; }
  sortie = vec4(col, 1.);
}`
// le sol de la version 15, lui aussi tel quel ; quand les cordes chantent, leur lumière s'y ajoute (uVif : ce que le sol reflète à cet instant ; uRepos : ce qu'il reflète quand rien ne chante)
const SOLFIXE = `${DEBUT.slice(0, DEBUT.indexOf('out vec4 sortie'))}
out vec4 sortie; uniform sampler2D uImage, uImageB, uVif, uRepos; uniform vec2 uTaille; uniform vec3 uGeoS, uGeoSB; uniform float uLargeR, uFeuS, uVu, uPart;
vec3 fixe(sampler2D s, vec3 g, vec2 q) { q *= g.x; vec2 t = vec2(q.x / g.y + .5, (q.y + 2.) / g.z); return t.y > 1. ? vec3(0.) : (exp2(textureLod(s, t, 0.).rgb * 13.550866) - 1.) / 200.; }
void main() { vec2 p = gl_FragCoord.xy / uTaille, q = vec2((p.x - .5) * uLargeR, 3.6 * p.y * p.y); vec3 c = fixe(uImageB, uGeoSB, q); if (uPart < 1.) c = mix(fixe(uImage, uGeoS, q), c, uPart);          // (d'une vue à l'autre, un sol se fond dans l'autre)
  if (uFeuS > 0.) c += max(textureLod(uVif, p, 0.).rgb - textureLod(uRepos, p, 0.).rgb, 0.); sortie = vec4(c * uVu, 1.); }`
const COPIER = `${DEBUT.slice(0, DEBUT.indexOf('out vec4 sortie'))}
out vec4 sortie; uniform sampler2D uImage; uniform vec2 uTaille; void main() { sortie = textureLod(uImage, gl_FragCoord.xy / uTaille, 0.); }`
const SOLS = { ordinateur: { jour: [226, 2600, 590], semaine: [176, 2600, 690], mois: [150, 2600, 752] }, telephone: { jour: [148, 1000, 482] } }
// les images à charger, dans l'ordre : l'arche, ses ailes, puis le sol de chaque vue
export const IMAGES_ARCHE = (forme) => ['arche.webp', 'ailes.webp', ...Object.keys(SOLS[forme]).map((v) => `sol-${forme}-${v}.webp`)]
export const PROGRAMMES_ARCHE = { ...PROGRAMMES_TROU, arche: ARCHE, solfixe: SOLFIXE, copier: COPIER }

export function creerArche(gl, O, P, { images: [image, ailes, ...sols], forme, rien, petit = () => false }) {
  const N = creerTrou(gl, O, P, rien, { fin: false }), chemins = O.cible(256, 768, { fin: !!gl.getExtension('OES_texture_float_linear') }), eveils = [O.cible(256, 128, { fin: false }), O.cible(256, 128, { fin: false })], fini = N.jeter, reflet = N.refleter; let eveille = 0, fixe = null, repos = null, vu = 1
  for (const c of eveils) { gl.bindTexture(gl.TEXTURE_2D, c.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); O.effacer(c) } O.dessine(P.chemins, chemins, {}, { bandes: 8 })
  const F = creerFilm(gl, { image, rien, petit })
  return Object.defineProperties(N, Object.getOwnPropertyDescriptors({
    get lecteurs() { return F.lecteurs }, get joue() { return F.joue }, get neuve() { return F.neuve }, get lecture() { return F.lecture }, jouer: F.jouer, dormir: F.dormir, taire: F.taire, caler: F.caler, tourner: (t, allure) => F.avancer(allure),
    eveiller(dt, vague = null) { if (!vague && eveille <= 0) return false; eveille = vague ? 5 : eveille - dt; O.dessine(P.eveil, eveils[1], { uAvant: eveils[0], uTaille: [256, 128], uDt: dt * 1.5, uReste: Math.exp(-dt / 1.1), uVague: vague ? [...vague, 0] : [0, 1, 0, 0] }); eveils.reverse(); if (eveille <= 0) eveils.forEach(O.effacer); return true },
    dessiner(cible, { centre, rayon, cadre, zone, naitre = [1, 1], voix = 0 }) { vu = Math.min(1, Math.max(0, naitre[0])); O.dessine(P.arche, cible, { ...N.R, ...N.harpe.valeurs(), uAnse: N.harpe.R.vitesse, uCentre: centre, uR: rayon, uChemins: chemins, uEveil: eveils[0], ...F.images, uAiles: ailes, uNaitre: [naitre[0], naitre[1], 0, 0], uVoix: voix }, { cadre, zone }) },
    refleter(image, o) {
      const S = reflet.call(N, image, o), w = 1300, G = SOLS[forme], noms = Object.keys(G), [A, B] = (o.vues ?? ['jour', 'jour']).map((v) => Math.max(0, noms.indexOf(v))); if (!fixe) fixe = O.cible(w, 128, { fin: false }); if (!repos || repos.w !== S.sol.w) { if (repos) O.jeter(repos); repos = O.cible(S.sol.w, 128, { fin: false }); repos.vide = true }
      const chante = N.harpe.valeurs().uChant[1] > 0; if (!chante) { O.dessine(P.copier, repos, { uImage: S.sol, uTaille: [repos.w, 128] }); repos.vide = false }
      O.dessine(P.solfixe, fixe, { uImage: sols[A], uImageB: sols[B], uGeoSB: G[noms[B]], uPart: o.passe ?? 1, uVif: S.sol, uRepos: repos, uTaille: [w, 128], uGeoS: G[noms[A]], uLargeR: image.w / (o.rayon * image.h), uFeuS: chante && !repos.vide ? 1 : 0, uVu: vu }); return { ...S, sol: fixe }
    },
    jeter() { N.taire(); if (fixe) O.jeter(fixe); if (repos) O.jeter(repos); [chemins, ...eveils].forEach(O.jeter); fini.call(N) },
  }))
}
