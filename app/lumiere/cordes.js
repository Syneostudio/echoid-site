// La harpe : la main pince les fils de lumière du trou noir. Chaque fil touché lance deux aiguilles de lumière, une de chaque côté ; elles courent le long de
// l'arche, plus vite près de l'anneau, tombent dans l'horizon, et l'horizon les emporte jusqu'aux bords de l'écran.
// Rien n'est grossi, rien n'est déplacé : seule la lumière bouge. Chaque aiguille est calculée à l'instant exact, donc aussi nette au départ qu'à l'arrivée.
const FILS = 72, COUPS = 6, LARGE = .72, RIN = 4.5, SMAX = 2.1848020, BC = 5.19615242, ANNEAU = .9906, HORIZON = 1024, FLOUS = 6, PORTEE = 24
// (l'horizon : jusqu'à vingt-quatre rayons de chaque côté, toujours avec la même finesse. On n'en calcule que six, sauf quand l'écran en montre davantage)
const REGLAGES = { vitesse: 2.7, ecart: .85, chute: .30, portee: 3.3, douce: .22, presence: .62, file: 4.4, loin: 2.6 }

export const HARPE = `
uniform sampler2D uCordes; uniform vec4 uChant, uTenue, uCrete, uFeu, uReflet, uOmbre;
// uChant : l'heure, la force (0 : silence), la chute, la portée. uTenue : la main (angle, fil, force) et le souffle retenu. uCrete : longueur de la crête, finesse de sa tête, ce qui reste derrière elle, éclat de la tête
// uFeu : combien la matière s'embrase, la lueur autour du fil, son cœur bleu, son cœur blanc. uReflet : la soie sous la main (force, étendue sur les fils, sur l'arche, part propre). uOmbre : ce que la matière retient (partout ; sous la main ; au creux de la vague ; sur quelle longueur). Loin de la vague et de la main, l'arche garde sa lumière et ses couleurs
// la lumière d'un fil à cet angle : une tête nette, une crête, puis une traîne qui s'éteint ; et le creux qui l'accompagne, court devant elle, plus long derrière
vec2 court(int i, float a, float om, float flou) {
  vec2 l = vec2(0.); for (int k = 0; k < ${COUPS}; k++) { vec4 e = texelFetch(uCordes, ivec2(k, i), 0); if (e.z <= 0.) break; float t = uChant.x - e.y; if (t < 0.) continue;
    float v = om * t * (1. + uChant.z * t), d = v - abs(a - e.x), h = uCrete.y + flou, tete = exp(-.5 * d * d / (h * h * (d < 0. ? .14 : 1.)));
    l = max(l, e.z * exp(-pow(v / uChant.w, 2.)) * sst(0., .05, t) * vec2(uCrete.w * tete + (d < 0. ? 0. : exp(-d / uCrete.x) + uCrete.z * exp(-d / .9)), exp(d < 0. ? d / uOmbre.w : -d / (2.4 * uOmbre.w)))); } return l;
}`

// des hasards toujours les mêmes : la harpe garde ses cordes
const alea = (() => { let g = 20261225; return () => { g = (Math.imul(g ^ g >>> 15, 1 | g) + 0x6D2B79F5) | 0; let t = Math.imul(g ^ g >>> 7, 61 | g); t = (t + Math.imul(t ^ t >>> 12, 45 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } })()

// là où la lumière de l'arche se voit vraiment (0 : dans le ciel, à côté d'elle)
const surLaLumiere = (x) => { const t = Math.min(1, Math.max(0, (x - .42) / .16)); return 1 - t * t * (3 - 2 * t) }

export function creerCordes(gl) {
  const R = structuredClone(REGLAGES), W = COUPS + 2, d = new Float32Array(W * (FILS + 1) * 4), fils = [], h = new Float32Array(HORIZON * 2 * FLOUS)
  for (let i = 0; i < FILS; i++) { const c = i + .5 + .60 * (alea() - .5), r = RIN * Math.exp(c / FILS * LARGE * SMAX), voix = alea(); fils.push({ c, r, la: surLaLumiere(c / FILS * LARGE), large: .10 + .16 * voix, timbre: .03 + .97 * voix ** 2.4, om: (RIN / r) ** R.ecart * (.80 + .40 * alea()), pied: r / Math.sqrt(1 - 2 / r) / BC }) }
  fils.push({ c: -9, la: 1, large: 1, timbre: 1, om: 1.5, pied: ANNEAU }); fils.forEach((z, i) => d.set([z.c, z.large, z.timbre, z.om, .16 * (alea() - .5), .035 + .19 * alea() ** 2, .15 + .85 * alea() ** 1.5, 0], (i * W + COUPS) * 4))          // (sa place, sa finesse, son timbre, sa vitesse ; puis la mèche de soie qu'il renvoie : où, combien longue, combien vive)
  const texture = (interne, w, l, forme, donnees, filtre) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filtre], [gl.TEXTURE_MAG_FILTER, filtre], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, interne, w, l, 0, forme, gl.FLOAT, donnees); return t }
  const envoyer = (t, w, l, forme, donnees) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, l, forme, gl.FLOAT, donnees) }
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); const T = texture(gl.RGBA32F, W, FILS + 1, gl.RGBA, d, gl.NEAREST), H = texture(gl.RG16F, HORIZON, FLOUS, gl.RG, h, gl.LINEAR)
  let heure = 0, fin = 0, course = 0, cases = 256, portee = 6, elan = 0, souffle = 0, eclats = [], neuf = false, retenu = 0, tenue = [0, -9, 0], dernier = null
  const duree = (s, om) => { const g = R.chute; return (-1 + Math.sqrt(1 + 4 * g * s / om)) / (2 * g) }

  // un fil est touché : à cet angle, à cet instant, avec cette force
  function toucher(i, a, t, f) {
    const o = i * W * 4, z = fils[i]; if (d[o + 2] > 0 && t - d[o + 1] < .07) return
    d.copyWithin(o + 4, o, o + (COUPS - 1) * 4); d[o] = a; d[o + 1] = t; d[o + 2] = f; d[o + 3] = 0; neuf = true; retenu += f * z.timbre * z.la
    const om = R.vitesse * z.om; for (const cote of [0, 1]) { const s = Math.abs((cote ? 1 : -1) * Math.PI / 2 - a), reste = f * z.timbre * Math.exp(-((s / R.portee) ** 2)); if (reste < .02) continue; const q = t + duree(s, om); eclats.push({ cote, t: q, n: z.pied, f: reste }); fin = Math.max(fin, q + 6 / R.file + .4); course = Math.max(course, q + portee / R.file + .4) }
  }
  return {
    R, fils, texture: T, horizon: H, PORTEE, bord: 0, get souffle() { return souffle },
    // points : par où la main vient de passer, en rayons de l'ombre ; lire(x, y) : le fil et l'angle à cet endroit
    // (bord : où l'écran s'arrête, en rayons ; les cases en plus servent à la lueur, qui s'étale)
    passer(dt, points, tient, lire) {
      cases = this.bord > 6 ? Math.min(HORIZON, Math.ceil((this.bord + 1.6) / PORTEE * HORIZON)) : 256; portee = cases / HORIZON * PORTEE
      heure += dt; if (heure > 900 && heure > course) { heure = 0; fin = 0; course = 0; eclats = []; for (let i = 0; i <= FILS; i++) d.fill(0, i * W * 4, (i * W + COUPS) * 4); neuf = true }
      let long = 0; for (let i = 1; i < points.length; i++) long += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]); let coupes = 0
      const ici = points.at(-1), ou = ici && lire(...ici); const vise = ou ? tient * surLaLumiere(ou.x) : 0, vient = tenue[2] + (vise - tenue[2]) * (1 - Math.exp(-dt * (vise > tenue[2] ? 13 : 8))); tenue = ou ? [ou.a, ou.x / LARGE * FILS, vient] : [tenue[0], tenue[1], vient]; const la = R.presence * vise; souffle = souffle > la ? la + (souffle - la) * Math.exp(-dt / .62) : la + (souffle - la) * Math.exp(-dt / .16)
      if (long > 0) {
        const n = Math.min(28, Math.max(1, Math.ceil(long / .03))), pas = long / n, l = [points[0]]; let reste = pas; for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], q = Math.hypot(b[0] - a[0], b[1] - a[1]); while (reste <= q + 1e-9 && l.length < n) { l.push([a[0] + (b[0] - a[0]) * reste / q, a[1] + (b[1] - a[1]) * reste / q]); reste += pas } reste -= q } l.push(points.at(-1))
        const touches = []; let a = dernier && dernier.p[0] === l[0][0] && dernier.p[1] === l[0][1] ? dernier : { p: l[0], q: lire(...l[0]) }
        for (let i = 1; i < l.length; i++) { const b = { p: l[i], q: lire(...l[i]) }, quand = (u) => heure - dt * (1 - (i - 1 + u) / (l.length - 1))
          if (a.q && b.q && Math.abs(b.q.a - a.q.a) < 1.2) { const na = a.q.x / LARGE * FILS, nb = b.q.x / LARGE * FILS, [m, M] = na < nb ? [na, nb] : [nb, na]; for (let j = Math.max(0, Math.floor(m) - 1); j < Math.min(FILS, M + 1); j++) { const c = fils[j].c; if (c > m && c <= M) { const u = (c - na) / (nb - na); touches.push([j, a.q.a + u * (b.q.a - a.q.a), quand(u) + .03 * alea()]) } } }
          const ra = Math.hypot(...a.p), rb = Math.hypot(...b.p); if ((ra - ANNEAU) * (rb - ANNEAU) < 0 && b.p[1] > 0) touches.push([FILS, Math.atan2(b.p[0], b.p[1]), quand(1)])
          a = b }
        dernier = a; coupes = touches.length / Math.max(dt, .008); elan = Math.max(elan, 0); elan += (Math.min(1, coupes / 260) - elan) * Math.min(1, dt * 22); const x = elan * elan * (3 - 2 * elan); for (const z of touches) toucher(...z, R.douce + (1 - R.douce) * x)
      } else elan *= Math.exp(-dt * 10)
      // (la matière retient son souffle : vite, puis elle le reprend lentement)
      souffle += (1 - souffle) * (1 - Math.exp(-retenu * .22)); retenu = 0; if (neuf) { envoyer(T, W, FILS + 1, gl.RGBA, d); neuf = false }
      // ce que l'horizon emporte : chaque aiguille y entre où son fil le rejoint, puis file vers le bord
      eclats = eclats.filter((z) => heure - z.t < portee / R.file); h.fill(0); let file = false
      for (const z of eclats) { const t = heure - z.t; if (t < 0) continue; file = true; const n = z.n + R.file * t, f = z.f * Math.exp(-(n - z.n) / R.loin) * Math.min(1, t * 30), k = n / PORTEE * HORIZON; for (let j = Math.max(0, Math.floor(k - 26)); j < Math.min(cases, k + 4); j++) { const q = (j + .5 - k) / HORIZON * PORTEE; h[2 * j + z.cote] += f * (q > 0 ? Math.exp(-((q / .03) ** 2)) : Math.exp(q / .22)) * Math.min(1, Math.max(0, ((j + .5) / HORIZON * PORTEE - z.n) / .05)) } }
      if (file || this.file) {
        for (let f = 1; f < FLOUS; f++) { const o = 2 * cases, de = (f - 1) * o, a = f * o, m = 2 ** f; for (const c of [0, 1]) { for (let tour = 0; tour < 2; tour++) { const src = tour ? h.slice(a, a + o) : h.subarray(de, de + o); let s = 0; for (let j = -m; j <= m; j++) s += src[2 * Math.max(0, Math.min(cases - 1, j)) + c]; for (let j = 0; j < cases; j++) { h[a + 2 * j + c] = s / (2 * m + 1); s += src[2 * Math.min(cases - 1, j + m + 1) + c] - src[2 * Math.max(0, j - m) + c] } } } }
        envoyer(H, cases, FLOUS, gl.RG, h)
      } this.file = file
      return heure < course || tenue[2] > .01 || souffle > .004
    },
    valeurs(force = 1) { return { uCordes: T, uChant: [heure, heure < fin || tenue[2] > .01 || souffle > .004 ? force : 0, R.chute, R.portee], uTenue: [...tenue, souffle] } },
    jeter() { gl.deleteTexture(T); gl.deleteTexture(H) },
  }
}
export const FILS_GLSL = { FILS, COUPS, LARGE }
