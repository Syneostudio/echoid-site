// Le film de l'arche de la version 15 : seize secondes qui tournent sans fin. Il sert à la version 15 (arche.js) et aux deux versions 20 améliorées (alliance.js).
const BOUCLE = 16
// comment on y lit la lumière d'un point (« ou » : en rayons du cercle, depuis le centre, y vers le haut)
export const LIRE = `uniform sampler2D uArche, uArche2; uniform float uFondu, uPetit;
vec3 ouvre(vec3 v) { return (exp2(v * 13.550866) - 1.) / 200.; }                    // (la lumière est rangée en logarithme : tous les noirs y tiennent)
vec3 lue(sampler2D s, vec2 ou) { vec2 t = vec2(ou.x * 452. / 2560. + .5, 1. - (ou.y * 452. + 8.) / 1136.); return any(lessThan(t, vec2(0.))) || any(greaterThan(t, vec2(1.))) ? vec3(0.) : ouvre(textureLod(s, t, 0.).rgb); }
// quand l'arche s'affiche plus petite que son image, chaque point fait la moyenne de quatre lectures : les fils les plus fins ne scintillent pas en tournant
vec3 vue(sampler2D s, vec2 ou) { if (uR > uPetit) return lue(s, ou); vec2 a = vec2(.125, .375) / uR, b = vec2(.375, -.125) / uR; return (lue(s, ou + a) + lue(s, ou - a) + lue(s, ou + b) + lue(s, ou - b)) * .25; }`

export function creerFilm(gl, { image, rien, petit = () => false }) {
  // le mouvement : un seul lecteur, et son film qu'on recolle à sa propre fin avant qu'il n'y arrive. Il ne s'arrête et ne recommence jamais.
  // (un appareil qui ne sait pas recoller, comme un vieil iPhone, prend deux lecteurs qui se relaient)
  const Flux = globalThis.MediaSource ?? globalThis.ManagedMediaSource, adresse = (nom) => new URL(`${nom}-${petit() ? 1280 : 2560}.mp4`, import.meta.url).href; let flux = !!Flux, pannes = 0
  async function derouler(v) {
    const bande = await (await fetch(adresse('boucle'))).arrayBuffer(), o = new Uint8Array(bande), i = o.findIndex((x, k) => x === 97 && o[k + 1] === 118 && o[k + 2] === 99 && o[k + 3] === 67), type = `video/mp4; codecs="avc1.${[5, 6, 7].map((k) => o[i + k].toString(16).padStart(2, '0')).join('')}"`; if (!Flux.isTypeSupported(type)) throw new Error(type)
    const m = new Flux(); v.src = URL.createObjectURL(m); await new Promise((r) => m.addEventListener('sourceopen', r, { once: true })); URL.revokeObjectURL(v.src); const b = m.addSourceBuffer(type); let n = 0
    const suite = () => { if (b.updating || m.readyState !== 'open') return; const t = v.currentTime; if (t > 24 && b.buffered.start(0) < t - 20) b.remove(0, t - 6); else if (n * BOUCLE < t + 10) { b.timestampOffset = BOUCLE * n++; b.appendBuffer(bande) } }
    await new Promise((r) => { b.addEventListener('updateend', r, { once: true }); suite() }); v.currentTime = b.buffered.start(0); b.addEventListener('updateend', suite); v.addEventListener('timeupdate', suite)
  }
  const toile = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t }
  const L = []; let tient = 0, melange = false, fondu = 0, joue = false, vue = image, avant = 0, regle = 0, rang = -1
  const copier = (l) => { gl.bindTexture(gl.TEXTURE_2D, l.t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, l.v); l.neuve = false; l.vue = true }
  const ouvrir = async () => { for (let i = 0; i < (flux ? 1 : 2); i++) { const v = Object.assign(document.createElement('video'), { ...(flux ? {} : { src: adresse(F.source ?? 'arche') }), muted: true, playsInline: true, preload: 'auto', disableRemotePlayback: true }), l = { v, t: toile(), neuve: false, vue: false }, suivre = () => { l.neuve = true; if (L.length) v.requestVideoFrameCallback(suivre) }; L.push(l); v.requestVideoFrameCallback?.(suivre); v.addEventListener('ended', () => { if (joue && L[tient] === l && !melange) { v.currentTime = 0; v.play().catch(() => {}) } }) } if (flux) { const v = L[0].v; v.addEventListener('error', () => { if (L[0]?.v !== v) return; F.taire(); if (++pannes > 1) flux = false; F.jouer() }); await derouler(v) } }
  const F = {
    // une nouvelle image du film attend-elle d'être montrée ?
    get lecteurs() { return L.map((l) => l.v) }, get joue() { return joue }, get neuve() { return L.some((l) => l.neuve) }, get lecture() { return { tient, melange, a: L[tient]?.v.currentTime, vitesse: L[tient]?.v.playbackRate } },
    async jouer() { if (joue && !L[tient].v.paused) return; if (!L.length) try { await ouvrir() } catch { if (!L.length) return; F.taire(); flux = false; await ouvrir() } const l = L[tient]; if (!l?.v.requestVideoFrameCallback) return; l.v.play().then(() => { if (L[tient] === l) { joue = true; avant = 0 } }, () => {}) },
    // la page passe derrière une autre : le film s'arrête, et repart d'où il en était
    dormir(oui) { for (const l of L) if (oui) { l.tenait = !l.v.paused; l.v.pause() } else if (l.tenait) l.v.play().catch(() => {}) },
    taire() { joue = false; for (const l of L.splice(0)) { l.v.pause(); l.v.removeAttribute('src'); l.v.load(); gl.deleteTexture(l.t) } },
    // (pour filmer la page image par image : l'arche se place exactement à l'instant demandé. « source » : une copie du film où chaque image est complète, bien plus rapide à parcourir)
    async caler(t) { if (flux) { F.taire(); flux = false } if (!L.length) await ouvrir(); joue = false; L.forEach((l) => l.v.pause()); if (L[0].v.readyState < 2) await new Promise((r) => L[0].v.addEventListener('loadeddata', r, { once: true })); const l = L[0], n = Math.floor((t % BOUCLE + BOUCLE) % BOUCLE * 30); if (n === rang) return; rang = n; await new Promise((r) => { l.v.addEventListener('seeked', r, { once: true }); l.v.currentTime = (n + .5) / 30 }); copier(l); vue = l.t; melange = false },
    // allure : une fois et demie quand la main donne de l'élan à la matière, puis de nouveau une. (Sur un appareil lent, le film garde son allure : il saute des images, il ne ralentit pas)
    avancer(allure = 1) {
      const n = performance.now(), dt = Math.min(.25, (n - (avant || n)) / 1000); avant = n; if (!joue) return
      if (n - regle > 100) { const x = Math.min(4, Math.max(.25, allure)); regle = n; for (const l of L) if (Math.abs(l.v.playbackRate - x) > .06) l.v.playbackRate = Math.abs(x - 1) < .08 ? 1 : x }
      for (const l of L) if (l.neuve) copier(l); const l = L[tient], a = L[1 - tient]; if (l.vue) vue = l.t
      if (a && !melange && l.v.currentTime >= BOUCLE) { melange = true; fondu = 0; a.vue = false; a.v.currentTime = l.v.currentTime - BOUCLE; a.v.play().catch(() => {}) }
      if (melange && a.vue) { fondu += dt * 4; if (fondu >= 1) { l.v.pause(); l.v.currentTime = 0; l.vue = l.neuve = false; tient = 1 - tient; vue = a.t; melange = false; fondu = 0 } }
    },
    // ce que l'arche montre à cet instant
    get images() { return { uArche: vue, uArche2: melange ? L[1 - tient].t : rien, uFondu: melange ? Math.min(1, fondu) : 0, uPetit: vue !== image && petit() ? 200 : 400 } },
  }
  return F
}
