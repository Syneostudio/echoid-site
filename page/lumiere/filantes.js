// Les étoiles filantes, comme on les voit la nuit : un point brûlant et sa lueur, tout droit, une demi-seconde ; sa traînée s'éteint en douceur. Petites, et rares : une toutes les deux à cinq minutes.
import { TETE } from './matieres.js'

export const FILANTE = `${TETE}
out vec4 sortie; uniform vec2 uEcranT, uDe, uVers; uniform float uDpr, uU, uDuree, uForce, uPic, uGraine;           // uU : où en est la tête, de 0 à 1, puis au-delà quand il ne reste que la traînée
float tire(float n) { return fract(sin(n * 12.9898 + uGraine) * 43758.5453); }
float grain(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(tire(i), tire(i + 1.), f); }
// l'éclat de la tête à chaque endroit de sa course : elle s'allume peu à peu, s'embrase vers la fin, puis s'éteint
float feu(float s) { return pow(sst(0., uPic, s), 1.6) * (1. - sst(uPic + .03, 1., s)) * (.62 + .9 * exp(-pow((s - uPic) / .07, 2.))) * (.78 + .44 * grain(s * 27.)); }
void main() {
  vec2 px = gl_FragCoord.xy / uDpr, p = vec2(px.x, uEcranT.y - px.y) - uDe, v = uVers - uDe; float l = length(v); v /= l;
  float s = dot(p, v), d = dot(p, vec2(-v.y, v.x)), tete = min(uU, 1.) * l, x = s - tete, ou = clamp(s, 0., tete) / l, age = max(0., (uU - ou) * uDuree), fin = max(.42, .55 / uDpr), m = 0.;
  // la traînée : l'air que la tête vient de traverser, blanc de chaleur, puis bleu ; il s'élargit un peu, ondule à peine, et se défait
  if (s > 0.) {
    float I = feu(ou), net = 1. - sst(-1.5, .5, x), y = d + 1.6 * age * (grain(s * .05 + 40.) - .5), w = fin + .8 * age, y2 = y * y, chaud = 13. * exp(-age / .075) + 3.2 * exp(-age / .20) + .5 * exp(-age / .52) * mix(1., 1.9 * grain(s * .19), sst(.12, .6, age));
    m += I * (chaud * (net * fin / w * exp(-.5 * y2 / (w * w)) + (.5 - .5 * x / sqrt(x * x + y2 + .6)) * (.10 / (1. + y2 / 2.) + .013 / pow(1. + y2 / 40., 1.5))) + net * 9. * exp(-age / .030) * exp(-.5 * y2 / 1.5));          // (sa lueur contourne la tête au lieu de s'arrêter net)
  }
  // la tête : un point brûlant, étiré par sa vitesse, et sa lueur, qui décroît comme dans l'œil ou dans un objectif, plus longue derrière elle
  float file = min(6., l / uDuree / 60.), q = x > 0. ? x : min(0., x + file), r2 = d * d + q * q, k = x * mix(.36, 1.1, sst(-16., 10., x)), g2 = d * d + k * k, H = uU <= 1. ? feu(uU) * (.88 + .24 * grain(uU * 37. + 80.)) : 0.;
  m += H * (32. * exp(-.5 * r2 / .42) + 3. / pow(1. + g2 / 3.4, 1.5) + .20 / pow(1. + g2 / 120., 1.5));
  // au plus fort, elle se brise : trois éclats la suivent, prennent du retard et s'éteignent un à un
  float t = (uU - uPic) * uDuree; if (t > 0.) for (int i = 0; i < 3; i++) { float n = float(i) * 7. + 200., a = 1. - exp(-t / .16); vec2 e = vec2(s - uPic * l - l / uDuree * .16 * a * (.78 - .20 * float(i) - .08 * tire(n)), d - (tire(n + 1.) - .5) * 3.2 * a); float q_ = e.x > 0. ? e.x : e.x * .35; m += (7. - 1.6 * float(i)) * exp(-t / (.07 + .05 * tire(n + 2.))) * (exp(-.5 * (e.y * e.y + q_ * q_) / (fin * fin * 1.2)) + .05 / (1. + (e.y * e.y + q_ * q_) / 1.6)); }
  // la couleur vient de la force de la lumière, avec les bleus de son film : blanc au plus fort, bleu clair, puis bleu profond
  m *= uForce; sortie = vec4(m * mix(mix(vec3(.13, .33, 1.), vec3(.36, .64, 1.), sst(0., .7, m)), vec3(.94, .97, 1.), sst(.7, 3., m)), 1.);
}`

const hasard = (n, k) => { const x = Math.sin(n * 127.1 + k * 311.7 + 1.3) * 43758.5453; return x - Math.floor(x) }, N = 9
export function creerFilantes() {
  let n = 0, vol = null, dans = 38 + 20 * hasard(7, 3)
  // Celles d'une même nuit viennent toutes du même point du ciel, ici en haut à droite, loin hors de l'écran. On garde la première place où le ciel est vraiment vide : ni mot, ni matière
  function tracer(numero, { L, hz, R, boites }) {
    const source = [L * 1.28, hz - 6.4 * R]
    for (let essai = 0; essai < 260; essai++) {
      const h = (k) => hasard(numero * 263 + essai, k), x = 12 + (L - 24) * h(0), y = 10 + (hz - R) * h(1), dx = x - source[0], dy = y - source[1], d = Math.hypot(dx, dy), long = R * (.46 + .40 * h(2)) * (.72 + .30 * d / L); let bon = true
      for (let i = 0; i < N && bon; i++) {
        const X = x + dx / d * long * i / (N - 1), Y = y + dy / d * long * i / (N - 1), u = (X - L / 2) / R; if (X < 10 || Y < 10 || (hz - Y) / R < .5 + 1.75 * Math.exp(-u * u / 7)) bon = false
        for (const [bx, by, bl, bh] of boites) if (X > bx - 34 && X < bx + bl + 34 && Y > by - 28 && Y < by + bh + 28) bon = false
      }
      if (bon) return { de: [x, y], vers: [x + dx / d * long, y + dy / d * long], long, D: .42 + .20 * h(3), pic: .60 + .16 * h(4), force: .85 + .35 * h(5), graine: 6 * h(6), t: 0 }
    }
    return null
  }
  return {
    get vol() { return vol }, tracer,
    // libre : rien d'autre ne traverse l'écran
    avancer(dt, lieu, libre) { if (vol) { vol.t += dt; if (vol.t > vol.D + 2) vol = null; return true } if (!libre || (dans -= dt) > 0) return false; vol = tracer(n++, lieu()); dans = vol ? 120 + 180 * hasard(n, 9) : 20; return !!vol },
    lancer(numero, lieu, part = 0) { vol = tracer(numero, lieu); if (vol) vol.t = part * vol.D; return vol },
  }
}
