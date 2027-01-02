// Un appareil dont la carte graphique ne sait pas calculer le trou noir : on le montre en photo. Il ne bouge pas, mais tout est à sa place, et tout le reste marche.
// (la même façon de parler que monde.js : l'application ne voit pas la différence)
import DECOR from './decor.js'
// la photo : outils/s_photo.mjs, la vue du jour dans une fenêtre très large (en pixels de la photo)
const PHOTO = { l: 3200, h: 1350, cx: 1600, horizon: 615, rayon: 282.5 }

export async function creerMondeFixe(toile, { telephone = false } = {}) {
  const forme = telephone ? 'telephone' : 'ordinateur', D = DECOR[forme], lire = async (f) => createImageBitmap(await (await fetch(new URL(f, import.meta.url).href)).blob()), [photo, verre] = await Promise.all([lire('fixe.webp'), lire(`verre-${forme}.webp`)])
  // (une toile que la carte graphique a déjà prise ne sait plus dessiner autrement : on en met une neuve)
  const neuve = toile.cloneNode(); toile.replaceWith(neuve); const k = neuve.getContext('2d', { alpha: false })
  // les bords de la photo s'éteignent : quand l'arche est petite, on ne voit pas où elle s'arrête
  const douce = new OffscreenCanvas(PHOTO.l, PHOTO.h), d = douce.getContext('2d'); d.drawImage(photo, 0, 0); d.globalCompositeOperation = 'destination-in'; const bord = d.createLinearGradient(0, 0, PHOTO.l, 0); for (const [x, a] of [[0, 0], [.12, 1], [.88, 1], [1, 0]]) bord.addColorStop(x, `rgb(0 0 0 / ${a})`); d.fillStyle = bord; d.fillRect(0, 0, PHOTO.l, PHOTO.h)
  const E = { L: 1920, H: 1080, ppt: 1, vue: 'jour', horizon: 492, rayon: 226, traits: [], pieces: [], lueurs: [], perle: null, voix: 0, souffle: false, survol: '', prevu: 0, vues: 0 }

  function piece(p) {
    const g = D.vues[E.vue]?.pieces?.[p.type] ?? D.vues.jour.pieces[p.type]; if (!g) return; const [x, y, w, h] = g.de, u = w / (g.l + 2 * g.m), l = p.l ?? g.l, X = p.x - l / 2 - g.m, Y = p.y - g.h / 2 - g.m, H = g.h + 2 * g.m, c = Math.min(g.h * .8 + g.m, g.l / 2 + g.m), m = l + 2 * g.m - 2 * c
    k.filter = `brightness(${p.cle === E.survol ? 2.1 : 1.7})`
    if (Math.abs(l - g.l) < 1) k.drawImage(verre, x, y, w, h, X, Y, l + 2 * g.m, H); else { k.drawImage(verre, x, y, c * u, h, X, Y, c, H); k.drawImage(verre, x + c * u, y, w - 2 * c * u, h, X + c, Y, m, H); k.drawImage(verre, x + w - c * u, y, c * u, h, X + c + m, Y, c, H) }
    k.filter = 'none'
  }
  const lueur = (x, y, r, couleur, a) => { const g = k.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgb(${couleur} / ${a})`); g.addColorStop(.4, `rgb(${couleur} / ${a * .34})`); g.addColorStop(1, `rgb(${couleur} / 0)`); k.fillStyle = g; k.fillRect(x - r, y - r, 2 * r, 2 * r) }
  function dessiner() {
    E.prevu = 0; E.vues++; const { L, H, ppt } = E, cx = L / 2, hz = E.horizon, R = E.rayon, e = R / PHOTO.rayon
    k.setTransform(ppt, 0, 0, ppt, 0, 0); k.globalCompositeOperation = 'source-over'; k.fillStyle = '#000'; k.fillRect(0, 0, L, H); k.imageSmoothingQuality = 'high'; k.drawImage(douce, cx - PHOTO.cx * e, hz - PHOTO.horizon * e, PHOTO.l * e, PHOTO.h * e); k.globalCompositeOperation = 'lighter'
    // l'horizon va jusqu'aux bords de l'écran
    const z = k.createLinearGradient(0, 0, L, 0); for (const [x, a] of [[0, .16], [.3, .55], [.5, .8], [.7, .55], [1, .16]]) z.addColorStop(x, `rgb(150 188 255 / ${a})`); k.fillStyle = z; k.fillRect(0, hz - .8, L, 1.6)
    const v = Math.max(E.voix, E.souffle ? .2 : 0); if (v > .02) { k.strokeStyle = `rgb(200 220 255 / ${Math.min(.9, .3 + v)})`; k.lineWidth = 1.5 + 9 * v; k.shadowColor = 'rgb(90 150 255)'; k.shadowBlur = 30 * v * ppt; k.beginPath(); k.arc(cx, hz, R * (1 + .02 * v), Math.PI, 2 * Math.PI); k.stroke(); k.shadowBlur = 0 }
    if (E.perle) { const x = cx + E.perle[0] * R, y = hz - E.perle[1] * R; lueur(x, y, 20, '120 170 255', .8); lueur(x, y, 5, '255 255 255', 1) }
    for (const l of E.lueurs) lueur(l.x, l.y, l.r * 2.3, '70 130 255', .62 * Math.min(1, l.f))
    for (const p of E.pieces) piece(p)
    for (const t of E.traits) { const l = t.x2 - t.x, g = k.createLinearGradient(t.x, 0, t.x2, 0), long = l > 60; for (const [x, a] of long ? [[0, .3], [.5, 1], [1, .3]] : [[0, .9], [1, .9]]) g.addColorStop(x, `rgb(236 243 255 / ${a})`); k.shadowColor = 'rgb(80 140 255)'; k.shadowBlur = 14 * ppt; k.fillStyle = g; const h = Math.max(1.6, 2 * (t.e ?? .75)); k.fillRect(t.x, t.y - h / 2, l, h); k.fillRect(t.x, t.y - h / 2, l, h); k.shadowBlur = 0 }
  }
  const demander = () => { E.prevu ||= requestAnimationFrame(dessiner) }, rien = () => {}
  const M = {
    fixe: true, cadrer({ L, H, ppt }) { Object.assign(E, { L, H, ppt }); neuve.width = Math.round(L * ppt); neuve.height = Math.round(H * ppt); demander() }, demander, masquer: rien, tourner: rien, arreter: rien, cacher: rien, naitre: demander, repeter: rien, preparer: rien, courant: rien, onde: rien, porter: () => null, main: rien, ralentir: rien, avancerA: rien, arrivee: rien, arrive: () => false, filer: rien, volent: () => false,
    aller(g) { Object.assign(E, { vue: g.vue, horizon: g.horizon, rayon: g.rayon }); demander() }, entre({ a, b, p }) { Object.assign(E, { vue: a.vue, horizon: a.horizon + (b.horizon - a.horizon) * p, rayon: a.rayon + (b.rayon - a.rayon) * p }); demander() },
    traits(l) { E.traits = l; demander() }, pieces(l) { E.pieces = l; demander() }, lueurs(l) { E.lueurs = l; demander() }, perle(angle, force = 70) { E.perle = force ? [-Math.cos(angle), Math.sin(angle)] : null; demander() },
    voix(x) { E.voix = x; demander() }, souffler(oui) { E.souffle = !!oui; demander() }, toucher(cle, { survol } = {}) { if (survol === undefined) return; E.survol = survol ? cle : E.survol === cle ? '' : E.survol; demander() },
    une: dessiner, figer: dessiner, dedans: () => E, lieu: () => ({ L: E.L, hz: E.horizon, R: E.rayon, boites: [] }), gl: () => null, get enRoute() { return false }, get etat() { return { vues: E.vues, taille: [neuve.width, neuve.height] } },
  }
  return M
}
