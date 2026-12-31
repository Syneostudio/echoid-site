// Le monde en direct, derrière les mots : l'arche qui tourne, l'horizon, le sol noir et ses reflets, les étoiles, le verre et les traits de lumière.
// Le trou noir et son sol sont calculés en direct (trou.js) ; le verre est une image calculée d'avance ; l'horizon, la perle, les étoiles et les
// traits se calculent ici.
import { avancer, CALME, placer, ressort, vers } from '../mouvement.js'
import DECOR from './decor.js'
import { outils } from './gl.js'
import { matiere } from './matiere.js'
import { COMETE, ETOILES, FAISCEAU, FLAQUE, FINIR, FLOU, HALO, LUMIERE, MONTE, TETE } from './matieres.js'
import { ANNEAU, creerTrou, MODELE, PROGRAMMES_TROU } from './trou.js'
import { creerGouffre, PROGRAMMES_GOUFFRE } from './gouffre.js'
import { creerAbime, PROGRAMMES_ABIME } from './abime.js'
import { creerAlliance, IMAGES_ALLIANCE, PROGRAMMES_ALLIANCE } from './alliance.js'
import { creerArche, IMAGES_ARCHE, PROGRAMMES_ARCHE } from './arche.js'
import { creerFilantes, FILANTE } from './filantes.js'

const OUVRE = 'vec3 ouvre(vec3 v) { return (exp2(v * 13.550866) - 1.) / 200.; }'                      // (la lumière est rangée en logarithme : tous les noirs y tiennent)
const REGLAGES = { uLigne: [6, 2, 1.35, .0032], uHalo: [.05, .02, .010, .11], uCoeur: .32, uInstant: [0, 0, 1, 1], uAura: [.85, .26, .24, 10], uAura2: [.14, 0, .28] }
// la lumière que chaque verre laisse sur le sol devant lui (force ; 1 : il est lui-même allumé)
const POSEE = { barre: [1, 0], choix: [1, 0], menu: [.75, 0], rappel: [.4, 0], rappel2: [.4, 0], micro: [1, 1] }
const ASTRES = { ordinateur: { uAstres: [1, 1, 1, 1.35], uMiroir: [2.5, 42, .011, .45] }, telephone: { uAstres: [.9, 1, 2.2, 1.35], uMiroir: [1.7, 32, .011, .45] } }
const MONDE = `${TETE}
out vec4 sortie; uniform vec2 uEcranT; uniform float uDpr, uCx, uHorizon, uR, uPasseMots, uSeul, uCoeur; uniform vec4 uGeoA, uGeoB, uAstreA, uAstreB, uNaissance, uLigne, uHalo, uInstant, uPerle, uVenue; uniform vec3 uOnde, uMain; uniform vec2 uVoix;
uniform float uDevant, uSolDoux; uniform sampler2D uBrumeI, uSol, uAstresA, uAstresB, uCalmeA, uCalmeB, uFile; uniform vec2 uEmporte;                    // ce que l'horizon emporte : jusqu'où, combien
${OUVRE}
${FAISCEAU}${HALO}
vec3 astres(sampler2D s, vec4 g, vec2 q) { float k = g.y / uR; vec2 t = vec2(uCx + q.x * k, g.x + q.y * k) / uEcranT; return any(lessThan(t, vec2(0.))) || any(greaterThan(t, vec2(1.))) ? vec3(0.) : ouvre(textureLod(s, vec2(t.x, 1. - t.y), 0.).rgb); }
void main() {
  vec2 px = gl_FragCoord.xy / uDpr; px.y = uEcranT.y - px.y; vec2 q = vec2(px.x - uCx, px.y - uHorizon), ou = vec2(q.x, -q.y) / uR; float grain = 1. / (uR * uDpr), n = abs(ou.x), large = uEcranT.x * .5 / uR + .6;
  // la naissance : l'horizon se tire depuis le centre
  float trace = 1. - sst(-.6, 0., n - uNaissance.x * large), onde = 1. + uOnde.z * exp(-pow((n - uOnde.x) / uOnde.y, 2.)); vec3 file = vec3(0.);
  // ce que l'horizon emporte vers les bords : un trait qui file, et sa lueur, plus douce à mesure qu'on s'en éloigne
  if (uEmporte.y > 0. && n < uEmporte.x && abs(ou.y) < .6) { float y = abs(ou.y - uLigne.w * .8), s = max(uLigne.w * 1.5, .5 * grain); vec2 h = textureLod(uFile, vec2(n / uEmporte.x, (.5 + clamp(log2(1. + y * 60.), 0., 5.)) / 6.), 0.).rg; file = uEmporte.y * (ou.x < 0. ? h.x : h.y) * (4. * exp(-.5 * y * y / (s * s)) * vec3(.82, .92, 1.) + .55 * exp(-y / .011) * mix(vec3(.24, .56, 1.), vec3(.36, .44, 1.), sst(-.5, .5, ou.x)) + .085 * exp(-y / .085) * mix(vec3(.12, .42, 1.), vec3(.24, .30, 1.), sst(-.5, .5, ou.x))); }
  // l'heure du client : la perle touche l'horizon, et sa lumière court le long de la ligne jusqu'aux deux bords (la même lumière que celle des fils)
  float venue = 0.; if (uVenue.z > 0. && abs(ou.y) < .6) { float e = abs(ou.x - uVenue.x), y = abs(ou.y - uLigne.w * .8), s = max(uLigne.w * 1.5, .5 * grain), k = y * 3.2; venue = uVenue.z * (1. - sst(uVenue.y - .8 - k, uVenue.y - k, e)) + uVenue.w * exp(-pow((e - uVenue.y + .5 + k) / .42, 2.));
    file += venue * (4. * exp(-.5 * y * y / (s * s)) * vec3(.82, .92, 1.) + .55 * exp(-y / .011) * mix(vec3(.24, .56, 1.), vec3(.36, .44, 1.), sst(-.5, .5, ou.x)) + .085 * exp(-y / .085) * mix(vec3(.12, .42, 1.), vec3(.24, .30, 1.), sst(-.5, .5, ou.x))); }
  // la main tient une petite lumière : l'horizon la renvoie quand elle s'en approche, et le sol noir la reflète, étirée vers nous comme tout ce qu'il reflète
  vec2 m = px - uMain.xy; float pres = uMain.z * exp(-abs(uMain.y - uHorizon) / 90.) * exp(-m.x * m.x / 9000.);
  vec3 c = ligne(ou, grain) * trace * onde * (1. + uVoix.x * exp(-pow(max(n - 1., 0.) / 1.4, 2.)) + .55 * pres) + file * trace;
  if (ou.y > -.02) c += perle(ou, grain) * uNaissance.w;
  if (uSeul > 0.) { sortie = vec4(c, 1.); return; }
  if (q.y > -1.) { c += textureLod(uSol, vec2(px.x / uEcranT.x, sqrt(max(q.y, 0.) / uR / 3.6)), 0.).rgb * sst(-1., 1., q.y) * (uSolDoux > 0. ? mix(1. - uSolDoux, 1., mix(textureLod(uCalmeA, px / uEcranT, 0.).r, textureLod(uCalmeB, px / uEcranT, 0.).r, uPasseMots)) : 1.);
    if (venue > 0.) c += venue * sst(-2., 26., q.y) * vec3(.10, .24, .66) * .12 * exp(-q.y / (uR * .18));
    if (uMain.z > 0.) c += uMain.z * .7 * sst(-2., 26., q.y) * vec3(.10, .24, .66) * (.125 * exp(-m.x * m.x / 1500.) * exp(m.y > 0. ? -m.y / 84. : m.y / 30.) + .020 * exp(-m.x * m.x / 26000.) * exp(m.y > 0. ? -m.y / 190. : m.y / 90.)); }
  float k = uNaissance.w; if (uDevant > 0.) k *= exp(-uDevant * max(textureLod(uBrumeI, gl_FragCoord.xy / (uEcranT * uDpr), 0.).r - .03, 0.)); if (k > .004) { k *= mix(textureLod(uCalmeA, px / uEcranT, 0.).r, textureLod(uCalmeB, px / uEcranT, 0.).r, uPasseMots); float a = uAstreA.x * k, b = uAstreB.x * k; if (a > 0.) c += astres(uAstresA, uGeoA, q) * a; if (b > 0.) c += astres(uAstresB, uGeoB, q) * b; }
  sortie = vec4(c + halo(px) * uNaissance.w, 1.);
}`
const CUIRE = `${TETE}${ETOILES}
out vec4 sortie; uniform sampler2D uCiel; uniform vec2 uEcranT; uniform float uDpr;
void main() { vec2 px = gl_FragCoord.xy / uDpr; px.y = uEcranT.y - px.y; sortie = vec4(log2(1. + 200. * etoiles(px, uCiel, uEcranT)) / 13.550866, 1.); }`
// une pièce de verre, ou la lumière qu'elle pose sur le sol. Ses deux bouts gardent leur forme quand on l'allonge.
const PIECE = `${TETE}
out vec4 sortie; uniform sampler2D uAtlas; uniform vec2 uEcranT, uCentre, uTaille, uNaturel; uniform float uDpr, uMele, uEch, uBout, uSurvol; uniform vec4 uDeA, uDeB; uniform vec2 uEtat, uCorps; uniform vec3 uMain; uniform sampler2D uVie;
${OUVRE}
vec4 lis(vec4 de, vec2 t) { vec4 v = textureLod(uAtlas, (de.xy + clamp(t * de.zw, vec2(.5), de.zw - .5)) / vec2(textureSize(uAtlas, 0)), 0.); return vec4(ouvre(v.rgb), (v.a * 255. - 1.) / 254.); }
void main() {
  vec2 px = gl_FragCoord.xy / uDpr; px.y = uEcranT.y - px.y; vec2 p = (px - uCentre) / uEch + uTaille * .5; if (any(lessThan(p, vec2(0.))) || any(greaterThan(p, uTaille))) discard;
  float N = uNaturel.x, x = uBout > 0. && abs(uTaille.x - N) > .01 ? (p.x < uBout ? p.x : p.x > uTaille.x - uBout ? N - (uTaille.x - p.x) : uBout + (p.x - uBout) * (N - 2. * uBout) / max(uTaille.x - 2. * uBout, 1.)) : p.x * N / uTaille.x; vec2 t = vec2(x / N, p.y / uTaille.y);
  vec4 v = uMele <= 0. ? lis(uDeA, t) : uMele >= 1. ? lis(uDeB, t) : mix(lis(uDeA, t), lis(uDeB, t), uMele);
  float vie = dot(textureLod(uVie, vec2(.5 + (px.x / uEcranT.x - .5) * 1.5, .2), 0.).rgb, vec3(.33)); v.rgb *= .84 + .5 * vie / (vie + 1.);
  sortie = vec4(v.rgb * uEtat.x + v.a * uSurvol * vec3(.012, .022, .044), v.a) * uEtat.y;
  // le bord du verre accroche la lumière de la main : le côté qui lui fait face brille, l'autre à peine, et tout s'éteint quand elle s'éloigne
  if (uMain.z > 0.) { vec2 q = p - uTaille * .5, a = vec2(sign(q.x) * max(abs(q.x) - uCorps.x + uCorps.y, 0.), q.y), n = a / max(length(a), 1e-3), l = uMain.xy - px; float d = length(a) - uCorps.y, L = length(l), face = pow((abs(dot(n, l)) + 24.) / (L + 24.), 2.), loin = exp(-L / 72.);
    float arete = exp(-pow((d + 1.) / .8, 2.)) + .20 * exp(-pow((d + 3.4) / 2.6, 2.)), dedans = 1. - sst(-1.6, .2, d); float vif = arete * face * loin; sortie.rgb += uMain.z * uEtat.y * (1.75 * vif * mix(vec3(.10, .34, 1.), vec3(.80, .90, 1.), sst(.10, .75, vif)) + dedans * .062 * exp(-L * L / 1700.) * vec3(.08, .27, 1.)); }                    // (bleu, et blanc seulement à son point le plus vif : un gris paraîtrait chaud)
}`
// aucune étoile derrière un mot : le ciel se calme autour de chaque texte
const FLOUTER = `${TETE}
out vec4 sortie; uniform sampler2D uImage; uniform vec2 uSens;
void main() { vec2 t = 1. / vec2(textureSize(uImage, 0)), p = gl_FragCoord.xy * t; float s = 0., w = 0.; for (int i = -12; i <= 12; i++) { float k = exp(-float(i * i) / 50.); s += textureLod(uImage, p + float(i) * t * uSens, 0.).r * k; w += k; } sortie = vec4(vec3(s / w), 1.); }`

// la hauteur de l'œil au-dessus du disque, en degrés
const EL = 3, EMBALLE = 3.6          // (la main donne de l'élan à la matière : elle accélère, puis se calme)
export function creerMonde(toile, { telephone = false, fige = false, matiere: choix = '', filantes = false } = {}) {
  const ciel = filantes ? creerFilantes() : null, lieu = () => ({ L: E.L, hz: E.hz.x, R: E.R.x, boites })
  const quinze = choix === 'quinze', abime = choix === 'abime', duo = choix === 'vingt' || choix === 'vingt-quinze', neuf = abime || duo || choix === 'gouffre', forme = telephone ? 'telephone' : 'ordinateur', D = DECOR[forme], ici = (f) => new URL(f, import.meta.url).href
  const E = { L: 1920, H: 1080, ppt: 2, qualite: 1, hz: ressort(492), R: ressort(226), passe: ressort(1), mots: ressort(1, 16), naissance: [1, 1, 1, 1], ne: -1, onde: null, porte: null, main: { x: ressort(0, 26), y: ressort(0, 26), f: ressort(0, 7) }, voix: ressort(0, 26), souffle: ressort(0, 1.5), el: ressort(EL, 2.6), chemin: [], chante: false, vague: null, dt: 0, courant: ressort(1, 5), emballe: ressort(1, 5), matiere: 5, vit: false, perle: [0, 1, 70, ANNEAU], A: null, B: null, traits: new Map(), pieces: new Map(), lueurs: new Map(), prevu: 0, avant: 0, t: 0, lent: 1, mort: false, vues: 0, vu: 0 }
  let gl, O, P, C, T, N, boites = []
  const images = new Map(), astres = new Map()
  const lireImage = async (f) => createImageBitmap(await (await fetch(ici(f))).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const texture = (source, w = 1, h = 1) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t }
  // une image à remplir, en nuances ordinaires (les étoiles, le voile des mots)
  const cible8 = (w, h) => { const t = texture(null, w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h } }

  async function batir() {
    if (!fige) reprendreLaFinesse()
    gl = toile.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: fige }); if (!gl) throw new Error('pas de carte graphique')
    O = outils(gl); T = { rien: texture(new ImageData(1, 1)), plein: texture(new ImageData(new Uint8ClampedArray([255, 255, 255, 255]), 1, 1)) }; C = null
    const prets = O.programmes({ monde: MONDE, cuire: CUIRE, piece: PIECE, flaque: FLAQUE, flouter: FLOUTER, lumiere: LUMIERE, comete: COMETE, flou: FLOU, monte: MONTE, finir: FINIR, ...(ciel ? { filante: FILANTE } : {}), ...(quinze ? PROGRAMMES_ARCHE : duo ? PROGRAMMES_ALLIANCE : abime ? PROGRAMMES_ABIME : neuf ? PROGRAMMES_GOUFFRE : PROGRAMMES_TROU) })
    const nom = `verre-${forme}.webp`, i = images.get(nom) ?? await lireImage(nom); images.set(nom, i); T.atlas = texture(i); const m = quinze || duo ? await Promise.all((quinze ? IMAGES_ARCHE(forme) : IMAGES_ALLIANCE).map(async (n) => { const x = images.get(n) ?? await lireImage(n); images.set(n, x); return texture(x) })) : neuf ? null : await matiere(gl, ici); P = await prets
    const fin = !telephone || E.ppt * E.R.but > 300; N?.taire?.(); N = quinze ? creerArche(gl, O, P, { images: m, forme, rien: T.rien, petit: () => telephone && E.R.but * E.ppt <= 300 }) : duo ? creerAlliance(gl, O, P, { images: m, rien: T.rien, petit: () => telephone && E.R.but * E.ppt <= 300, fin: !telephone, derriere: choix === 'vingt-quinze' ? 1.3 : 0 }) : neuf ? (abime ? creerAbime : creerGouffre)(gl, O, P, { fin: !telephone }) : creerTrou(gl, O, P, m, { fin }); if (neuf) placer(E.el, N.R.uEl); if (choix === 'avant') Object.assign(N.R, { uSoie: [0, .9, 3.5, 7], modele: MODELE }); N.tourner(E.matiere);          // (« avant » : les pieds de l'arche gardent leurs amas, comme sur l'image du 25 décembre)
    T.calmeA = T.calmeB = T.plein
  }

  // ----- La taille -----
  function cadrer({ L, H, ppt }) {
    Object.assign(E, { L, H, ppt }); const m = E.qualite, W = Math.max(2, Math.round(L * ppt * m)), h = Math.max(2, Math.round(H * ppt * m)); if (C && C.W === W && C.h === h) return
    if (C) { O.jeter(C.tout); [...C.flous, ...C.monte].forEach(O.jeter); for (const a of astres.values()) { O.jeter(a.c); if (a.ciel) O.jeter(a.ciel) } astres.clear(); [C.voile, C.voile2, C.voile3].forEach(O.jeter) }
    toile.width = W; toile.height = h; C = { W, h, d: W / L, tout: O.cible(W, h, { fin: false }), flous: [], monte: [] }
    for (let i = 0, w = W >> 1, k = h >> 1; i < 9 && Math.min(w, k) > 4; i++, w >>= 1, k >>= 1) C.flous.push(O.cible(w, k, { fin: false }))
    for (let i = 0; i < C.flous.length - 1; i++) C.monte.push(O.cible(C.flous[i].w, C.flous[i].h, { fin: false }))
    const lv = Math.ceil(L / 2), hv = Math.ceil(H / 2); C.voile = cible8(lv, hv); C.voile2 = cible8(lv, hv); C.voile3 = cible8(lv, hv); T.calmeA = T.calmeB = T.plein; if (boites.length) masquer(boites, true); demander()
  }

  // ----- Les étoiles : une seule fois par place de l'arche, morceau par morceau, sans jamais retenir une image -----
  const cleGeo = (g) => `${g.horizon.toFixed(2)}/${g.rayon.toFixed(2)}`
  const TRANCHES = 32
  function cuire(g, tout = false) {
    const cle = cleGeo(g); let a = astres.get(cle); if (!a) { if (astres.size > 3) { const [vieux, o] = astres.entries().next().value; O.jeter(o.c); if (o.ciel) O.jeter(o.ciel); astres.delete(vieux) } a = { c: cible8(C.W, C.h), fait: 0 }; O.effacer(a.c); astres.set(cle, a) }
    if (!a.fait && !a.ciel) { a.ciel = O.cible(Math.ceil(C.W / 3), Math.ceil(C.h / 3), { fin: false }); const d = a.ciel.w / E.L; if (neuf) O.effacer(a.ciel); else N.dessiner(a.ciel, { centre: [E.L / 2 * d, (E.H - g.horizon) * d], rayon: g.rayon * d }); O.dessine(P.monde, a.ciel, { ...commun(), uDpr: d, uSeul: 1, uHorizon: g.horizon, uR: g.rayon, uNaissance: [1, 1, 1, 1], uOnde: [0, 1, 0], uVoix: [0, 0] }, { ajoute: true }) }
    while (a.fait < TRANCHES) { O.dessine(P.cuire, a.c, { uCiel: a.ciel, uEcranT: [E.L, E.H], uDpr: C.d, uCalme: T.plein, uHorizon: g.horizon, uCx: E.L / 2, uR: g.rayon, ...ASTRES[forme] }, { zone: [a.fait / TRANCHES, (a.fait + 1) / TRANCHES] }); a.fait++; if (!tout) break }
    if (a.fait === TRANCHES && a.ciel) { O.jeter(a.ciel); a.ciel = null } return a.fait === TRANCHES
  }
  const prete = (g) => astres.get(cleGeo(g))?.fait === TRANCHES

  // ----- Où sont les mots -----
  function masquer(liste, tout = false) {
    boites = liste; if (!C) return; const w = C.voile.w, h = C.voile.h, c = masquer.c ??= new OffscreenCanvas(w, h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h } const k = c.getContext('2d'), m = telephone ? 8 : 14; k.fillStyle = '#fff'; k.fillRect(0, 0, w, h); k.fillStyle = '#000'
    for (const [x, y, l, z] of liste) k.fillRect(x / 2 - m, y / 2 - m * .75, l / 2 + 2 * m, z / 2 + m * 1.5)
    const brut = texture(c); O.dessine(P.flouter, C.voile3, { uImage: brut, uSens: [1, 0] }); gl.deleteTexture(brut)
    const libre = T.calmeB === C.voile.t ? C.voile2 : C.voile; O.dessine(P.flouter, libre, { uImage: C.voile3, uSens: [0, 1] }); T.calmeA = tout || E.mots.x < .5 ? (tout ? libre.t : T.calmeA) : T.calmeB; T.calmeB = libre.t; placer(E.mots, tout ? 1 : 0); vers(E.mots, 1); demander()
  }

  // ----- Ce qui se pose, se déplace et s'en va. Chaque chose a une clé : la même clé glisse d'une place à l'autre -----
  function poser(ou, liste, champs, w, tout, decale = 0) {
    const vus = new Set()
    for (const o of liste) { vus.add(o.cle); let m = ou.get(o.cle); if (!m) { m = { quand: decale && o.sol ? E.t + 130 + .17 * Math.max(0, o.y - E.hz.but) + .13 * Math.abs((o.x + (o.x2 ?? o.x)) / 2 - E.L / 2) : 0, la: ressort(tout ? 1 : 0, 14), eclat: ressort(1, 24), ech: ressort(1, 30), survol: ressort(0, 22) }; for (const c of champs) m[c] = ressort((o.de?.[c] ?? o[c] ?? 0) + (c[0] === 'y' && o.sol ? decale : 0), w); ou.set(o.cle, m) } m.o = o; m.la.w = o.w ?? 14; if (!m.quand) vers(m.la, 1); for (const c of champs) { vers(m[c], o[c] ?? 0); m[c].w = o.sol && decale ? 12 : o.w ?? w; if (tout) placer(m[c], o[c] ?? 0) } }
    for (const [cle, m] of ou) if (!vus.has(cle)) { m.quand = 0; m.la.w = 34; vers(m.la, 0); if (tout) ou.delete(cle) }
    demander()
  }

  const commun = () => ({ ...REGLAGES, uEcranT: [E.L, E.H], uDpr: C.d, uCx: E.L / 2, uPerle: E.perle, uVenue: [0, 0, 0, 0], uSol: T.rien, uBrumeI: T.rien, uDevant: 0, uFile: T.rien, uEmporte: [1, 0], uAstresA: T.rien, uAstresB: T.rien, uCalmeA: T.calmeA, uCalmeB: T.calmeB, uLueurs: [0, 1, 2, 3].map(() => [0, 0, 1, 0]), uAllonge: [0, 0, 0, 0] })
  const vueDe = (g) => D.vues[g.vue] ?? D.vues.jour, geo = (g) => [g.horizon, g.rayon, 0, 0]

  // ----- Une image -----
  function dessiner() {
    const A = E.A ?? E.B, B = E.B, p = E.passe.x, VA = vueDe(A), VB = vueDe(B), a = astres.get(cleGeo(A)), b = astres.get(cleGeo(B)), lueurs = [...E.lueurs.values()].slice(0, 4), pret = (x) => x?.fait === TRANCHES, S = (x) => Math.min(1, Math.max(0, x))
    const main = [E.main.x.x, E.main.y.x, E.main.f.x < .004 ? 0 : E.main.f.x]
    const mots = { uCalmeA: T.calmeA, uCalmeB: T.calmeB, uPasseMots: E.mots.x }, onde = E.onde ? [E.onde.x, .55, E.onde.f] : [0, 1, 0]
    // la matière, l'arche, puis le sol qui reflète ce qu'on vient de voir
    const [hz, R] = [E.hz.x, E.R.x], bas = Math.floor((E.H - hz - .02 * R) * C.d), x0 = Math.max(0, Math.floor((E.L / 2 - (neuf ? 7.5 : 5.6) * R) * C.d)); N.eveiller(E.dt, E.vague && vagueA(E.avant)); if (!fige) E.chante = pincer(E.dt); E.dt = 0; N.tourner(E.matiere, E.courant.x * E.emballe.x); O.effacer(C.tout)
    N.dessiner(C.tout, { centre: [E.L / 2 * C.d, (E.H - hz) * C.d], rayon: R * C.d, cadre: [x0, Math.max(0, bas), C.W - 2 * x0, C.h - Math.max(0, bas)], naitre: neuf && E.ne >= 0 ? E.nait : [E.naissance[1], E.naissance[3]], voix: voix(), el: E.el.x, mots: { ...mots, uEcranM: [C.W, C.h] } }); const devant = neuf ? N.voiler(C.tout) : null, sol = N.refleter(C.flous[1], { horizon: (E.H - hz) / E.H, rayon: R / E.H, large: R * C.d / 4, vues: [A.vue, B.vue], passe: p }), vie = sol.b
    O.dessine(P.monde, C.tout, { ...commun(), ...mots, uSeul: 0, uHorizon: hz, uR: R, uSol: sol.sol, uBrumeI: devant ?? T.rien, uDevant: devant ? 9 : 0, uSolDoux: quinze ? .44 : duo ? .3 : 0, uGeoA: geo(A), uGeoB: geo(B), uAstresA: a?.c ?? T.rien, uAstresB: b?.c ?? T.rien, uAstreA: [p < 1 && pret(a) ? S(1 - p * 2.2) : 0, 0, 0, 0], uAstreB: [pret(b) ? S((p - .55) / .45) * E.B.astres.x : 0, 0, 0, 0], uNaissance: E.naissance, ...(E.venue ? { uVenue: E.venue.v, uPerle: E.venue.p } : E.eclot != null ? { uPerle: E.perle.map((x, i) => (i === 2 ? x * S((E.t - E.eclot) / 900) ** 2 : x)) } : {}), uOnde: onde, uFile: N.harpe.horizon, uEmporte: [N.harpe.PORTEE, N.harpe.file ? 1.1 : 0], uVoix: [voix(), 0], uMain: main,
      uLueurs: [0, 1, 2, 3].map((i) => { const l = lueurs[i]; return l ? [l.x.x, l.y.x, l.r.x, l.f.x * l.la.x * l.eclat.x] : [0, 0, 1, 0] }), uAllonge: [0, 1, 2, 3].map((i) => lueurs[i]?.a.x ?? 0) }, { ajoute: true })
    const boite = (cx, cy, l, h) => { const x = Math.max(0, Math.floor((cx - l / 2) * C.d) - 1), y = Math.max(0, Math.floor((E.H - cy - h / 2) * C.d) - 1); return [x, y, Math.min(C.W, Math.ceil((cx + l / 2) * C.d) + 1) - x, Math.min(C.h, Math.ceil((E.H - cy + h / 2) * C.d) + 1) - y] }
    // (une première fois à vide, à l'ouverture : la carte graphique a tout préparé quand la première étoile passe)
    const vol = ciel?.vol ?? (ciel && !E.rode ? { de: [90, 90], vers: [92, 91], t: 0, D: 1, force: 0, pic: .6, graine: 0 } : null); E.rode = true
    if (vol) { const v = vol, [a, b] = v.de, [c, d] = v.vers; O.dessine(P.filante, C.tout, { uEcranT: [E.L, E.H], uDpr: C.d, uU: v.t / v.D, uDuree: v.D, uForce: v.force * E.naissance[3], uPic: v.pic, uGraine: v.graine, uDe: v.de, uVers: v.vers }, { ajoute: true, cadre: boite((a + c) / 2, (b + d) / 2, Math.abs(c - a) + 130, Math.abs(d - b) + 130) }) }
    // la lumière que le verre pose sur le sol, puis le verre
    const depart = (V, nom) => V.pieces[nom]
    for (const m of E.pieces.values()) { const la = m.la.x * E.naissance[3], f = POSEE[m.o.type]; if (!f || la <= .002) continue; const h = (depart(VB, m.o.type) ?? depart(VB, 'rappel')).h / 2, l = m.l.x / 2, y = m.y.x; O.dessine(P.flaque, C.tout, { uEcranT: [E.L, E.H], uDpr: C.d, uCentre: [m.x.x, y], uCorps: [l, h], uForce: f[0] * m.eclat.x * la, uFeu: f[1], uVie: vie }, { ajoute: true, cadre: boite(m.x.x, y + 60, 2 * l + 360, 2 * h + 300) }) }
    for (const m of E.pieces.values()) { const o = m.o, la = m.la.x * E.naissance[3]; if (la <= .002) continue; const pA = depart(VA, o.type) ?? depart(VB, o.type) ?? depart(VB, 'rappel'), pB = depart(VB, o.type) ?? pA, l = m.l.x + 2 * pB.m, h = pB.h + 2 * pB.m
      O.dessine(P.piece, C.tout, { uAtlas: T.atlas, uEcranT: [E.L, E.H], uDpr: C.d, uCentre: [m.x.x, m.y.x], uTaille: [l, h], uNaturel: [pB.l + 2 * pB.m, h], uEch: m.ech.x, uBout: pB.h * .8 + pB.m, uVie: vie, uSurvol: m.survol.x, uCorps: [m.l.x / 2, pB.h / 2], uMain: main, uDeA: pA.de, uDeB: pB.de, uMele: p, uEtat: [m.eclat.x, la] }, { pose: true, cadre: boite(m.x.x, m.y.x, l * Math.max(1, m.ech.x), h * Math.max(1, m.ech.x)) }) }
    for (const m of E.traits.values()) { const f = m.la.x * m.eclat.x * E.naissance[3] * (m.o.voyage ? 1 / (1 + ((m.y.v - E.hz.v) / 26) ** 2) : 1); if (f <= .002) continue; const [f0, f1, f2, f3] = m.o.f, e = f2 * 16 + 12, x0 = m.x.x, x1 = Math.max(x0, m.x2.x), y0 = m.y.x, y1 = Math.max(y0, m.y2.x), trous = m.o.trous ? ouvrir(m.o.trous, x0, x1, y0) : []; O.dessine(P.lumiere, C.tout, { uEcranT: [E.L, E.H], uDpr: C.d, uN: trous.length, ...(trous.length && { uTrous: trous }), uBouts: [x0, y0, x1, y1], uForce: [f0 * f, f1 * f, f2, f3], uEpais: m.o.e, uSuit: m.o.suit ? [main[0], 120, main[2]] : [0, 1, 0] }, { ajoute: true, cadre: boite((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 + 2 * e, y1 - y0 + 2 * e) }) }
    if (E.porte) { const q = E.porte, n = Math.max(0, E.avant - q.t0), reste = 1 - lisse((n - q.fin) / 1000), [hx, hy] = surLeChemin(q, q.S(n)), vive = lisse((n - q.T0) / 180) * (1 - lisse((n - q.T4) / 520)) * reste
      // ce qu'elle a déjà souligné reste allumé un moment, puis la tête et sa traîne
      if (n > q.T3) { const f = q.debout ? [2, .16, 3.2, 0] : [2.4, .34, 3.6, .78], e = 72; O.dessine(P.lumiere, C.tout, { uEcranT: [E.L, E.H], uDpr: C.d, uBouts: [q.x, q.y, hx, hy], uForce: [f[0] * reste, f[1] * reste, f[2], f[3]], uEpais: .75, uN: 0, uSuit: [0, 1, 0] }, { ajoute: true, cadre: boite((q.x + hx) / 2, (q.y + hy) / 2, hx - q.x + 2 * e, hy - q.y + 2 * e) }) }
      if (vive > .002) { const s1 = q.S(n), s0 = Math.min(s1 - 1, Math.max(q.S(n - 170), s1 - 130)), l = Array.from({ length: 28 }, (_, i) => [...surLeChemin(q, s0 + (s1 - s0) * i / 27), i / 27]), xs = l.map((z) => z[0]), ys = l.map((z) => z[1]), [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; O.dessine(P.comete, C.tout, { uEcranT: [E.L, E.H], uDpr: C.d, uVive: vive, uPoints: l, uN: 28 }, { ajoute: true, cadre: boite((a + b) / 2, (c + d) / 2, b - a + 190, d - c + 190) }) } }
    // la lueur d'un objectif, puis la pellicule
    let s = C.tout; C.flous.forEach((k, i) => { O.dessine(P.flou, k, { uImage: s, uPas: [1 / k.w, 1 / k.h], uBorne: i ? 1e6 : 40 }); s = k })
    let d = C.flous.at(-1); for (let i = C.monte.length - 1; i >= 0; i--) { const k = C.monte[i]; O.dessine(P.monte, k, { uImage: C.flous[i], uDessous: d, uPas: [1 / k.w, 1 / k.h], uPart: .62 }); d = k }
    O.dessine(P.finir, null, { uImage: C.tout, uLueur: d, uTaille: [C.W, C.h], uExpose: 1.22, uLueurs: .12, uPied: .004 }); E.vues++
  }

  // ----- La lumière porte une nouvelle : elle se détache de l'anneau, glisse jusqu'à l'horizon, file dessus, descend au bord de la colonne et souligne la place où le nom s'écrit -----
  // un fil de lumière passe derrière les mots : à l'approche d'un nom il s'efface, puis il se referme derrière lui (à chaque image, selon l'endroit où il est vraiment)
  const ouvrir = (mots, x0, x1, y) => { const l = []; for (const [a, b, h] of mots) { const k = 1 - lisse((Math.abs(h - y) - 7) / 3); if (k > .01 && b > x0 - 20 && a < x1 + 20 && l.length < 24) l.push([(a + b) / 2, (b - a) / 2, k]) } return l }
  const lisse = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
  // une seule courbe de vitesse pour tout le trajet : elle ne s'arrête et ne saute jamais
  const allure = (t, s) => { const n = t.length, d = [], m = [0]; for (let i = 0; i < n - 1; i++) d[i] = (s[i + 1] - s[i]) / (t[i + 1] - t[i]); for (let i = 1; i < n - 1; i++) m[i] = 2 * d[i - 1] * d[i] / (d[i - 1] + d[i] || 1); m[n - 1] = d[n - 2] * .35
    return (x) => { if (x <= t[0]) return s[0]; if (x >= t[n - 1]) return s[n - 1]; let i = 0; while (x > t[i + 1]) i++; const h = t[i + 1] - t[i], u = (x - t[i]) / h, v = u * u, w = v * u; return (2 * w - 3 * v + 1) * s[i] + (w - 2 * v + u) * h * m[i] + (3 * v - 2 * w) * s[i + 1] + (w - v) * h * m[i + 1] } }
  const surLeChemin = ({ p, l }, s) => { if (s <= 0) return p[0]; let i = 0; while (i < l.length - 2 && l[i + 1] < s) i++; const k = Math.min(1, (s - l[i]) / (l[i + 1] - l[i] || 1)); return [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k] }
  function porter({ x, y, x2, y2 = y, horizon: hz, rayon, tenir = 3600, air = 14 }) {
    const cx = E.L / 2, R = rayon * ANNEAU, debout = y2 > y, X = debout ? x : x - air, cote = X < cx ? -1 : 1, borne = (v, a, b) => Math.min(b, Math.max(a, v)), Q = Math.PI / 2, tours = [0, 1, 2, 3, 4, 5, 6].map((i) => i / 6 * Q), p = []
    // (si la perle du prochain client est sur l'anneau, la lumière se détache d'elle)
    const ici_ = Math.atan2(E.perle[1], cote * E.perle[0]), f0 = E.perle[2] > 0 && ici_ > .7 && ici_ < 2.3 ? ici_ : Q; for (let i = 0; i <= 30; i++) { const f = f0 * (1 - i / 30); p.push([cx + cote * R * Math.cos(f), hz - R * Math.sin(f)]) } const i1 = p.length - 1
    const v = Math.sign(X - p[i1][0]) || 1, r1 = Math.min(16, Math.abs(X - p[i1][0]) * .5, (y - hz) * .4), r2 = debout ? 0 : Math.min(air, (y - hz) * .4); for (const q of tours) p.push([X - v * r1 * (1 - Math.sin(q)), hz + r1 * (1 - Math.cos(q))]); const i2 = p.length - 1
    if (debout) p.push([x, y]); else for (const q of tours) p.push([X + air * (1 - Math.cos(q)), y - r2 * (1 - Math.sin(q))]); const i3 = p.length - 1; p.push(debout ? [x, y2] : [x2, y])
    const l = [0]; for (let i = 1; i < p.length; i++) l[i] = l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])
    const T0 = 430, T1 = T0 + 620, T2 = T1 + borne((l[i2] - l[i1]) * .55, 90, 290), T3 = T2 + borne((l[i3] - l[i2]) * 1.05, 160, 430), T4 = T3 + (debout ? borne((y2 - y) * 4, 300, 460) : borne((x2 - x) * 1.35, 380, 720)), S = allure([T0, T1, T2, T3, T4], [0, l[i1], l[i2], l[i3], l.at(-1)])
    E.porte = { p, l, S, T0, T1, T3, T4, x, y, debout, t0: performance.now(), fin: T4 + tenir }; E.vague = { t0: performance.now(), d: T0 + 40 }; demander()
    // où elle en est de la ligne à chaque instant, et quand elle passe à un endroit : c'est elle qui écrit
    const ou = (t) => x + (x2 - x) * (debout ? borne((t - T3) / (T4 - T3), 0, 1) : borne((S(t) - l[i3]) / (l.at(-1) - l[i3]), 0, 1))
    return { ou, quand: (z) => { let a = T3, b = T4; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (ou(m) < z) a = m; else b = m } return b }, arrive: T3, fin: T4 }
  }

  // ----- La main pince les cordes : on lui donne son vrai chemin depuis la dernière image, point par point -----
  function pincer(dt) {
    const l = E.chemin, R = E.R.x, la = E.main.f.but && E.ne < 0; E.chemin = la ? l.slice(-1) : []
    return N.passer(dt, la ? l.map(([x, y]) => [(x - E.L / 2) / R, (E.hz.x - y) / R]) : [], E.main.f.x)
  }
  const vagueA = (t) => { const p = Math.min(1, Math.max(0, (t - E.vague.t0) / E.vague.d)); return [16 - 11.2 * p ** 1.7, .24 - .13 * p, (.35 + .75 * p) * Math.min(1, p * 5)] }

  // ce que l'anneau montre : une voix qui parle, ou le souffle lent d'une conversation en cours (un tour en 4,6 secondes)
  const voix = () => Math.min(1, E.voix.x + E.souffle.x * (CALME.matches || fige ? .22 : .05 + .17 * (1 - Math.cos(E.t * 2 * Math.PI / 4600))))

  // ----- Le temps -----
  const BIRTH = [[0, 620], [140, 1500], [420, 800], [900, 700]], sortie = (x) => 1 - (1 - x) ** 3
  const venue = (n) => { const u = Math.min(1, n / 1.9), d = Math.min(1, n / .12); return { v: [ANNEAU, .1 + (E.L / 2 / E.R.x + 1.9) * (1 - (1 - u) ** 2), 1.2 * d / (1 + Math.exp((n - 2.8) / .42)), d * (1 - u)], p: [1, 0, 70 * (1 + .9 * Math.exp(-(((n - .07) / .07) ** 2))) * Math.exp(-n / .5), ANNEAU] } }
  function pas(t) {
    const dt = Math.min(.05, Math.max(0, (t - E.avant) / 1000)) / E.lent; E.avant = t; t = E.t += dt * 1000; let bouge = false; const a = (r) => { if (avancer(r, dt)) bouge = true }
    ;[E.hz, E.R, E.passe, E.mots, E.voix, E.main.x, E.main.y, E.main.f].forEach(a); avancer(E.courant, dt); if (!fige) { const s = 1 + (neuf || quinze ? .4 : choix === 'avant' ? .56 : 1) * EMBALLE * N.harpe.souffle; E.emballe.w = s > E.emballe.x ? 5 : 1.8; vers(E.emballe, s); avancer(E.emballe, dt); if (E.emballe.x > 1.25) bouge = true } avancer(E.el, dt); avancer(E.souffle, dt); E.dt = Math.min(.1, E.dt + dt); if (E.chante) bouge = true; if (E.vague) { bouge = true; if (E.avant - E.vague.t0 > E.vague.d) E.vague = null } if (Math.abs(E.courant.x - 1) > .3) bouge = true; if (E.B) a(E.B.astres)
    for (const l of [E.traits, E.pieces, E.lueurs]) for (const [cle, m] of l) { if (m.quand) { bouge = true; if (t >= m.quand) { m.quand = 0; vers(m.la, 1) } } for (const c in m) if (c !== 'o' && c !== 'quand') a(m[c]); if (!m.quand && m.la.but === 0 && m.la.x < .003) l.delete(cle) }
    if (E.ne >= 0) { const n = t - E.ne; E.naissance = BIRTH.map(([d, m]) => sortie(Math.min(1, Math.max(0, (n - d) / m)))); bouge = true; if (neuf) { const d = (a, b) => { const x = Math.min(1, Math.max(0, (n - a) / b)); return x * x * (3 - 2 * x) }; E.nait = [d(60, 2100), d(1500, 1000)] } if (n > (neuf ? 2600 : 1700)) { E.naissance = [1, 1, 1, 1]; E.ne = -1 } }
    if (E.porte) { const q = E.porte, n = E.avant - q.t0; bouge = true; vers(E.voix, n > q.T0 - 130 && n < q.T0 + 260 ? .85 : 0); if (!q.onde && n > q.T1 - 70) { q.onde = true; M.onde(.8) } if (n > q.fin + 1000) E.porte = null }
    if (E.vit) E.matiere += dt * E.courant.x * E.emballe.x
    if (ciel && E.vit && E.B && ciel.avancer(dt, lieu, E.ne < 0 && !E.porte && E.passe.x > .99)) bouge = true          // (une étoile filante : soixante images par seconde pendant qu'elle passe)
    // l'heure du client : la perle s'écrase doucement sur l'horizon, la lumière part des deux côtés, tient un instant, puis tout se calme
    if (E.venue) { const n = E.venue.n ?? (t - E.venue.t) / 1000; bouge ||= E.venue.n == null; Object.assign(E.venue, venue(n)); if (n > 5.4) E.venue = null }
    if (E.eclot != null) { bouge = true; if (t - E.eclot > 900) E.eclot = null }
    if (E.onde) { const n = (t - E.onde.t) / 1000; E.onde.x = 1 + n * 4.6; E.onde.f = 2.2 * E.onde.k * Math.exp(-n * 1.7) * Math.min(1, n * 8); bouge = true; if (n > 2.6) E.onde = null }
    if (E.B && C) { const attente = !prete(E.B); if (attente && E.ne < 0 && E.passe.x > .5) { cuire(E.B); bouge = true } else if (!attente && E.B.astres.but === 0) { vers(E.B.astres, 1); bouge = true } }
    if (!bouge && C && E.avance?.length && !fige) { const g = E.avance[0]; if (prete(g) || cuire(g)) E.avance.shift(); bouge = E.avance.length > 0 }
    return bouge
  }
  // (quand rien d'autre que la matière ne bouge, trente images par seconde suffisent : l'ordinateur reste frais toute la journée ; l'abîme en montre soixante tant que quelqu'un est là, une minute après son dernier geste, et pendant chaque étoile)
  function image(t) { E.prevu = 0; if (E.mort || !C || !E.B) return; const b = pas(t), plein = b || abime && E.vit && (N.agite || t < E.actif); if (plein || (N.joue ? N.neuve : t - E.vu > 30)) { suivreLaCadence(t - E.vu, b); dessiner(); E.vu = t } if (b || E.vit) demander() }
  // un appareil peu puissant calcule la lumière un peu moins finement : c'est la fluidité qui compte d'abord. Le texte, lui, reste toujours parfaitement net
  const PALIERS = [1, .75, .56, .42], cadence = { calme: [0, 0], vive: [0, 0], b: null, lentes: 0, vu: {}, ref: {}, sur: 0, fini: false, bien: false, essai: false, refus: [0, 0, 0] }
  function finesse(k) { E.qualite = PALIERS[k]; cadrer(E); if (E.B) placer(E.B.astres, 0); retenirLaFinesse() }
  // la finesse que cet appareil suit est gardée d'un jour à l'autre : l'ouverture est fluide tout de suite. De loin en loin, à l'ouverture, elle retente un cran plus fin, au cas où ce n'était qu'un mauvais moment ;
  // à chaque refus, elle attend deux fois plus longtemps avant de réessayer (un jour, deux, quatre… trente-deux au plus)
  function retenirLaFinesse() { try { localStorage.setItem('echoid-finesse', JSON.stringify([E.qualite, Date.now(), cadence.fini, cadence.refus])) } catch { /* rien n'est gardé */ } }
  function reprendreLaFinesse() {
    try {
      const [q, le, fini, refus] = JSON.parse(localStorage.getItem('echoid-finesse') ?? '[]'), c = cadence, k = PALIERS.indexOf(q), jours = (Date.now() - le) / 864e5; if (k < 0) return
      c.refus = c.refus.map((_, i) => Number.isInteger(refus?.[i]) ? refus[i] : 4); c.sur = k; c.fini = !!fini && jours < 1          // (gardée par une version d'avant, elle a déjà été retrouvée jour après jour)
      c.essai = k > 0 && !(jours < 2 ** Math.min(5, Math.max(0, c.refus[k - 1] - 1))); c.lentes = c.essai ? 1 : 0; E.qualite = PALIERS[c.essai ? k - 1 : k]
    } catch { /* rien n'est gardé */ }
  }
  function suivreLaCadence(ms, b) {
    const c = cadence; if (E.occupe) { c.b = null; return } if (c.fini || E.ne >= 0 || E.avance?.length) return; if (ms > 260 || b !== c.b) { c.b = b; return }          // (au repos et en mouvement, deux comptes séparés ; jamais pendant que d'autres écrans se préparent : ce ne serait pas elle qu'on mesure)
    const g = b ? 'vive' : 'calme', l = c[g]; l[1] += ms; if (++l[0] < (b ? 22 : 45)) return; const m = l[1] / l[0], k = PALIERS.indexOf(E.qualite), lent = m > (b ? 27 : 43); l[0] = l[1] = 0; c.bien = !lent
    // (si l'alléger n'a rien changé, ce n'est pas lui qui est lent : un téléphone qui s'économise, par exemple. On lui rend la finesse qui servait à quelque chose, et on n'y touche plus)
    if (c.ref[g]) { if (lent && m > c.ref[g] * .9) { c.fini = true; c.refus[k - 1] = Math.max(0, c.refus[k - 1] - 1); return finesse(c.sur) } c.sur = k; c.ref = {} }
    c.vu[g] = m; if (!lent) { c.lentes = 0; if (b && c.essai) { c.essai = false; c.refus[k] = 0; c.sur = k; retenirLaFinesse() } return }          // (un cran plus fin, et il suit aussi en mouvement : c'est lui qu'on garde)
    if (++c.lentes > 1 && k < PALIERS.length - 1) { c.ref = c.vu; c.vu = {}; c.lentes = 0; c.essai = false; c.refus[k]++; finesse(k + 1) }
  }
  const present = () => { E.actif = performance.now() + 6e4 }
  function demander() { if (!E.prevu && !fige) { E.prevu = requestAnimationFrame(image) } }

  const M = {
    async ouvrir() { await batir(); if (abime) for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focus']) addEventListener(e, present, { passive: true }); let perte = 0; toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); C = null; clearTimeout(perte); const voir = () => { if (C) return; if (document.hidden || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) perte = setTimeout(voir, 4000); else location.reload() }; perte = setTimeout(voir, 9000) });          // (elle ne revient pas toute seule : la page se rouvre, une fois personne en train d'écrire)
      toile.addEventListener('webglcontextrestored', async () => { astres.clear(); await batir(); if (E.vit) N.jouer?.(); cadrer(E); masquer(boites, true) }); if (quinze || duo) addEventListener('pointerdown', () => { if (E.vit) N.jouer() }, { passive: true }); document.addEventListener('visibilitychange', () => { N?.dormir?.(document.hidden); if (!document.hidden) { E.avant = performance.now(); demander() } }); return M },
    cadrer, masquer, demander,
    // la matière tourne sans fin
    tourner() { if (!fige && !CALME.matches) { E.vit = true; N?.jouer?.(); present(); demander() } },
    // aller vers une autre place de l'arche
    aller(g, tout = false) { const n = { ...g, astres: ressort(0, 5) }; if (E.B && cleGeo(E.B) === cleGeo(n) && E.B.vue === n.vue) { if (E.hz.but !== g.horizon || E.R.but !== g.rayon || E.passe.but !== 1) { const f = tout ? placer : vers; f(E.hz, g.horizon); f(E.R, g.rayon); f(E.passe, 1); demander() } return } if (E.B && !(E.passe.x < .5 && E.A)) E.A = E.B; E.B = n; if (tout || !E.A) { E.A = n; placer(E.hz, g.horizon); placer(E.R, g.rayon); placer(E.passe, 1); if (fige || prete(n)) placer(n.astres, 1) } else { vers(E.hz, g.horizon); vers(E.R, g.rayon); placer(E.passe, 0); vers(E.passe, 1); if (prete(n)) placer(n.astres, 1) } demander() },
    // quelque part entre deux places de l'arche, au bout du doigt
    entre({ a, b, p }) { const G = (g) => ({ ...g, astres: ressort(prete(g) ? 1 : 0, 5) }), m = (x, y) => x + (y - x) * p; if (!E.A || cleGeo(E.A) !== cleGeo(a)) E.A = G(a); if (!E.B || cleGeo(E.B) !== cleGeo(b)) E.B = G(b); placer(E.hz, m(a.horizon, b.horizon)); placer(E.R, m(a.rayon, b.rayon)); placer(E.passe, p); demander() },
    traits: (l, tout, decale) => poser(E.traits, l.map((o) => ({ y2: o.y, ...o })), ['x', 'x2', 'y', 'y2'], 15, tout, decale), pieces: (l, tout) => poser(E.pieces, l, ['x', 'y', 'l'], 12, tout), lueurs: (l, tout) => poser(E.lueurs, l, ['x', 'y', 'r', 'f', 'a'], 12, tout),
    // (dans la version avec les étoiles filantes, la perle du client suivant naît doucement au lieu d'apparaître d'un coup)
    perle(angle, force = 70) { const p = [-Math.cos(angle), Math.sin(angle), force, ANNEAU]; if (ciel && !fige && force && (!E.perle[2] || Math.hypot(p[0] - E.perle[0], p[1] - E.perle[1]) > .1)) E.eclot = E.t; E.perle = p; demander() },
    arrivee(n) { if (!ciel || CALME.matches && !fige) return; E.venue = { t: E.t, n, ...venue(n ?? 0) }; demander() }, arrive: () => !!E.venue,
    naitre() { E.nait = [0, 0]; E.ne = E.t; E.avant = performance.now(); E.naissance = [0, 0, 0, 0]; placer(E.courant, 7); E.courant.w = 2.2; vers(E.courant, 1); placer(E.el, neuf ? N.R.uEl + 10 : 8.5); E.el.w = 2.9; vers(E.el, neuf ? N.R.uEl : EL); demander() },
    cacher() { E.naissance = [0, 0, 0, 0]; E.ne = -1 },
    repeter() { if (!C) return; E.naissance = [1, 1, 1, 1]; dessiner(); M.cacher(); dessiner() },
    onde(k = 1) { if (!CALME.matches) { E.onde = { t: E.t, k, x: 1, f: 0 }; demander() } },
    // rend de quoi écrire les mots au passage ; sans rien : elle s'éteint doucement
    porter(o) { if (!o) { if (E.porte) { E.porte.fin = Math.min(E.porte.fin, performance.now() - E.porte.t0); vers(E.voix, 0); demander() } return null } return fige || CALME.matches || !C ? null : porter(o) },
    // où est la main (en points) ; sans rien : elle s'en va
    main(x, y) { const { main: m } = E; if (x == null) { if (!m.f.but) return; vers(m.f, 0); E.chemin = [] } else { if (m.f.x < .02) { placer(m.x, x); placer(m.y, y); E.chemin = [] } vers(m.x, x); vers(m.y, y); vers(m.f, 1); E.chemin.push([x, y]); if (E.chemin.length > 60) E.chemin.shift() } demander() },
    voix(x) { vers(E.voix, x); demander() },
    // quelqu'un est au téléphone avec ECHOID : l'anneau respire, d'un même souffle, jusqu'à la fin
    souffler(oui) { if (fige) placer(E.souffle, oui ? 1 : 0); else vers(E.souffle, oui ? 1 : 0); demander() },
    courant(x) { if (!E.vit) return; E.courant.w = 5; vers(E.courant, x); clearTimeout(M.t); M.t = setTimeout(() => { E.courant.w = 2.2; vers(E.courant, 1) }, 420); demander() },
    toucher(cle, { survol, presse } = {}) { for (const l of [E.pieces, E.lueurs]) { const m = l.get(cle); if (!m) continue; if (survol !== undefined) { vers(m.eclat, survol ? 1.22 : 1); vers(m.survol, survol ? 1 : 0) } if (presse !== undefined) vers(m.ech, presse ? .965 : 1) } demander() },
    ralentir(n) { E.lent = n },
    filer(numero, part = 0) { const v = ciel?.lancer(numero, lieu(), part); demander(); return v }, volent: () => !!ciel?.vol, courses: (n) => Array.from({ length: n }, (_, i) => ciel.tracer(i, lieu())), lieu,
    avancerA(t) { E.matiere = t }, une() { dessiner() }, arreter() { E.vit = false }, dedans: () => E,
    // les autres places de l'arche, à préparer pendant que rien ne bouge
    preparer(l) { E.avance = l.filter((g) => !prete(g)); demander() },
    // tout préparer et rendre une seule image, à l'arrêt (pour les contrôles)
    figer() { E.naissance = [1, 1, 1, 1]; E.ne = -1; placer(E.el, neuf ? N.R.uEl : EL); for (const g of [E.B]) while (!cuire(g, true)); E.avant = 0; dessiner(); dessiner(); gl.finish(); const e = gl.getError(); if (e) throw new Error('la carte graphique dit ' + e) },
    get enRoute() { return !!E.porte }, get alaise() { const c = cadence; return c.fini || !Object.keys(c.ref).length && (c.bien || E.qualite === PALIERS.at(-1)) }, occuper(oui) { E.occupe = oui },          // (à l'aise : la lumière a trouvé son allure, le reste peut se préparer)
    get etat() { return { vues: E.vues, passe: E.passe.x, horizon: E.hz.x, rayon: E.R.x, taille: C && [C.W, C.h], matiere: E.matiere, vit: E.vit, astres: [...astres].map(([k, a]) => [k, a.fait]) } },
    gl: () => gl, get trou() { return N }, pose: () => !!E.B && E.ne < 0 && E.naissance[3] === 1 && prete(E.B) && E.B.astres.x > .98,          // (tout est arrivé, étoiles comprises)
   
  }
  return M
}
