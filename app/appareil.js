// La vraie application, sur un téléphone Android (dossier ANDROID) : la même page, tenue par notre programme au lieu d'un navigateur. Le téléphone reçoit
// lui-même les alertes, écrit ce qu'on lui dicte, donne ses marges et la hauteur du clavier, et garde l'écran allumé. Partout ailleurs, « appareil » est vide, et rien ne change.
const pont = globalThis.EchoidAppareil, attendent = new Map(), ecoutent = new Set()
let numero = 0
export const appareil = pont ? {
  ...JSON.parse(pont.etat()),                                                 // { accord, adresse, marges: [haut, bas], clavier, tablette, dictee }, en points de l'écran
  demander: (geste, donnees) => new Promise((fini) => { attendent.set(++numero, fini); pont.demander(JSON.stringify({ ...donnees, geste, numero })) }),
  dire: (geste) => pont.demander(JSON.stringify({ geste })),                  // (sans attendre de réponse)
  ecouter: (f) => { ecoutent.add(f) },                                        // f(ce qu'il dit, son état a-t-il changé ?)
} : null
if (appareil) {
  let ecoute = null                                                           // la dictée en cours
  globalThis.echoidAppareil = ({ reponse, etat, dictee, ...dit }) => {
    Object.assign(appareil, etat)
    if (dictee) {
      const d = ecoute; if (!d) return
      if (dictee.fin) { ecoute = null; d.onend?.() } else if (dictee.souci) d.onerror?.({ error: dictee.souci }); else if (dictee.mots) d.onresult?.({ results: [[{ transcript: dictee.mots }]] }); else d.onspeechstart?.()
      return
    }
    if (!reponse) for (const f of ecoutent) f(dit, !!etat); else { attendent.get(reponse.numero)?.(reponse); attendent.delete(reponse.numero) }
  }
  // (ici, le navigateur ne sait ni dicter, ni garder l'écran allumé : le téléphone le fait, et la page ne voit pas la différence)
  globalThis.webkitSpeechRecognition = undefined; globalThis.SpeechRecognition = !appareil.dictee ? undefined : class {
    start() { ecoute = this; pont.demander(JSON.stringify({ geste: 'dicter', langue: this.lang })) }
    stop() { if (ecoute === this) appareil.dire('dicter-finir') }
    abort() { if (ecoute === this) { ecoute = null; appareil.dire('dicter-laisser') } }
  }
  if (!navigator.wakeLock) Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { pont.tenirAllume(true); return { release: async () => pont.tenirAllume(false) } } } })
}
// Il est passé du navigateur à la vraie application (android/reprise.js), et l'icône d'avant est encore là : les deux se ressemblent, l'ancienne se présente.
export const ancienneIcone = () => { try { return !appareil && !!localStorage.getItem('echoid-parti') && !matchMedia('(display-mode: browser)').matches } catch { return false } }
// (bloqué deux fois, le micro ne se redemande plus tout seul)
export const MICRO_BLOQUE = 'Le micro est bloqué pour ECHOID. Pour le permettre : les paramètres du téléphone, « Applications », « ECHOID », puis « Autorisations ».'
