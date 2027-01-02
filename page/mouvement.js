// Un seul geste pour tout ce qui bouge : un ressort sans rebond. Il part vite, il se pose doucement, et on peut le reprendre en route.
// w : sa nervosité. 12 pour le monde (six dixièmes de seconde), 22 pour les petites choses.
export const ressort = (x, w = 12) => ({ x, v: 0, but: x, w })
export const vers = (r, but) => { r.but = but; return r }
export const placer = (r, x) => { r.x = r.but = x; r.v = 0; return r }
export function avancer(r, dt) {
  if (r.x === r.but && r.v === 0) return false
  const a = r.x - r.but, b = r.v + r.w * a, e = Math.exp(-r.w * dt), p = (a + b * dt) * e; r.v = (b - r.w * (a + b * dt)) * e; r.x = r.but + p
  if (Math.abs(p) < 1e-4 * Math.max(1, Math.abs(r.but)) && Math.abs(r.v) < 1e-3 * Math.max(1, Math.abs(r.but))) { r.x = r.but; r.v = 0 }
  return true
}
// la même courbe, pour les mots de la page
export const duree = (w = 12) => Math.round(7.4 / w * 1000)
const points = Array.from({ length: 33 }, (_, i) => { const t = i / 32 * 7.4; return i === 32 ? 1 : +((1 - (1 + t) * Math.exp(-t)) / (1 - 8.4 * Math.exp(-7.4))).toFixed(4) })
export const COURBE = globalThis.CSS?.supports?.('animation-timing-function', 'linear(0, 1)') ? `linear(${points.join(', ')})` : 'cubic-bezier(.22, .9, .32, 1)'
// Moins de mouvements, pour qui les supporte mal : son téléphone ou son Mac le demande, ou il l'a réglé ici.
// (Windows coupe souvent les animations pour aller plus vite, sans que personne ne l'ait voulu : là, seul le réglage d'ECHOID compte.)
const demande = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'), windows = /Windows/.test(globalThis.navigator?.userAgent ?? '')
let voulu = null; try { voulu = localStorage.getItem('echoid-mouvements') } catch { /* rien n'est gardé */ }
export const CALME = { get matches() { return voulu ? voulu === 'calmes' : !windows && !!demande?.matches }, regler(v) { voulu = v; try { v ? localStorage.setItem('echoid-mouvements', v) : localStorage.removeItem('echoid-mouvements') } catch { /* tant pis */ } } }
