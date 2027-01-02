// La version 20, améliorée. Sa matière est la même (gouffre.js), mais elle tourne trois fois moins vite, et l'espace entre le cercle et elle est celui de la version 15 :
// en bas à gauche la lumière touche le cercle, et un voile violet remplit le reste. Avec « derriere », toute l'arche de la version 15 tourne en plus derrière la matière.
import { creerFilm, LIRE } from './film.js'
import { creerGouffre, PROGRAMMES_GOUFFRE } from './gouffre.js'

const change = (s, l) => { for (const [a, b] of l) { if (s.split(a).length !== 2) throw new Error('introuvable dans la version 20 : ' + a.slice(0, 70)); s = s.replace(a, () => b) } return s }
const ARCHE = change(PROGRAMMES_GOUFFRE.arche, [
  ['// ce que la lumière traverse à une hauteur donnée du disque', `${LIRE}
uniform sampler2D uAiles, uCalmeA, uCalmeB; uniform vec2 uEcranM; uniform float uPasseMots, uLisible, uDerriere, uCache; uniform vec4 uJoint, uCoin;                    // force de l'arche derrière, combien la matière la cache ; jusqu'où va l'espace de la version 15 : partout, puis en bas à gauche
// ce que la lumière traverse à une hauteur donnée du disque`],
  ['  float derm = max(qc.x, -qc.x)', `  // la lumière de la version 15 à cet endroit. Elle occupe tout l'espace jusqu'au bord de la matière ; en bas à gauche elle va un peu plus loin, jusque dans les nuages
  float coin = (1. - sst(uCoin.x, uCoin.y, ou.y)) * sst(uCoin.z, uCoin.w, -ou.x), prise = 1. - sst(mix(uJoint.x, uJoint.z, coin), mix(uJoint.y, uJoint.w, coin), loin); vec3 quinze = vec3(0.);
  if (prise > 0. || uDerriere > 0.) { quinze = vue(uArche, ou); if (uFondu > 0.) quinze = mix(quinze, vue(uArche2, ou), uFondu); vec2 aile = vec2(ou.x * 226. / 2600. + .5, 1. - (ou.y * 226. + 2.) / 200.); if (aile.y > 0. && aile.y < 1. && abs(aile.x - .5) < .5) quinze += ouvre(textureLod(uAiles, aile, 0.).rgb); quinze *= vu * (calme + .4 * lueur) * (1. + .8 * onde) * (1. + .3 * uVoix); }
  float derm = max(qc.x, -qc.x)`],
  ["          // (l'intérieur de l'anneau reste pur, et rien ne monte jusqu'au menu)\n", `          // (l'intérieur de l'anneau reste pur, et rien ne monte jusqu'au menu)
    float clair = max(col.r, max(col.g, col.b)); col = mix(col + quinze * uDerriere * tr * exp(-uCache * clair), max(quinze, col * coin), prise);
`],
  ["  }\n  // l'anneau de lumière, au bord de l'ombre", `  } else col = quinze * mix(uDerriere, 1., prise);
  // l'anneau de lumière, au bord de l'ombre`],
  // (l'anneau est déjà dans la lumière de la version 15 : on n'ajoute que ce qui l'anime, la voix, les cordes et l'éclat)
  ['(uVif + 3.4 * sonne', '(uVif * min(1.6 * uVoix, 1.) + 3.4 * sonne'],
  // derrière un mot, la lumière baisse un peu : on le lit toujours, quel que soit le nuage qui passe
  ['  sortie = vec4(col * sst(-.004, .008, pied), 1.);', '  vec2 mot = vec2(gl_FragCoord.x, uEcranM.y - gl_FragCoord.y) / uEcranM; col *= 1. - uLisible * sst(1.1, 1.3, loin) * (1. - mix(textureLod(uCalmeA, mot, 0.).r, textureLod(uCalmeB, mot, 0.).r, uPasseMots));\n  sortie = vec4(col * sst(-.004, .008, pied), 1.);'],
])
export const IMAGES_ALLIANCE = ['arche.webp', 'ailes.webp']
export const PROGRAMMES_ALLIANCE = { ...PROGRAMMES_GOUFFRE, arche: ARCHE }

export function creerAlliance(gl, O, P, { images: [image, ailes], rien, petit, fin, derriere = 0 }) {
  const F = creerFilm(gl, { image, rien, petit }), N = creerGouffre(gl, O, P, { fin, plus: () => ({ ...F.images, ...mots, uAiles: ailes }) }), { tourner, dessiner, jeter } = N; let mots = { uCalmeA: rien, uCalmeB: rien, uPasseMots: 1, uEcranM: [1, 1] }
  Object.assign(N.R, { uLisible: .4, lent: 1 / 3, lentChute: .55, debut: 8, uDerriere: derriere, uCache: 1.3, uJoint: [1.10, 1.19, 1.16, 1.42], uCoin: [.10, .62, .55, .95] })
  return Object.defineProperties(N, Object.getOwnPropertyDescriptors({
    get lecteurs() { return F.lecteurs }, get joue() { return F.joue }, get neuve() { return F.neuve }, get lecture() { return F.lecture }, jouer: F.jouer, dormir: F.dormir, taire: F.taire, caler: F.caler, source_(nom) { F.source = nom },
    tourner(t, allure) { F.avancer(allure); tourner.call(N, t) }, dessiner(cible, o) { if (o.mots) mots = o.mots; dessiner.call(N, cible, o) }, jeter() { F.taire(); jeter.call(N) },
  }))
}
