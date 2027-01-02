// La vraie application, sur un téléphone Android (dossier ANDROID). Le navigateur du téléphone montre la page en plein écran, et l'application reçoit les
// alertes : c'est « relais », plus bas. Sur les rares téléphones sans navigateur capable de le faire, l'application montre la page elle-même : elle écrit
// alors ce qu'on lui dicte, donne ses marges et la hauteur du clavier, et garde l'écran allumé. C'est « appareil ». Partout ailleurs, les deux sont vides, et rien ne change.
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
// ——— L'application reçoit les alertes, et le navigateur montre la page (ANDROID, Accueil.java) ———
// Elle lui passe, après le « # », ce que seul le téléphone connaît : où envoyer les alertes, et l'alerte qu'on vient de toucher. La page ne la croit que si
// c'est elle qui l'a ouverte : sinon, un lien piégé pourrait faire prévenir un autre téléphone que celui du patron.
const APPLI = 'echoid-appli', lu = (f) => { try { return f() } catch { return null } }
if (document.referrer.startsWith('android-app://fr.echoid.app')) lu(() => { sessionStorage.setItem(APPLI, 'oui'); localStorage.setItem('echoid-parti', '1') })
const parElle = lu(() => sessionStorage.getItem(APPLI)) === 'oui'
const passage = () => {
  const m = location.hash.match(/^#appareil=([\w-]+)$/); if (!m) return null
  history.replaceState(history.state, '', location.pathname + location.search); if (!parElle) return null
  const d = lu(() => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))))); if (!d) return null
  const { alerte, lien, ...appli } = d, avant = lu(() => JSON.parse(localStorage.getItem(APPLI)))?.adresse; lu(() => localStorage.setItem(APPLI, JSON.stringify(appli)))
  return { ...appli, alerte, lien, changee: !!avant && avant !== appli.adresse }          // (changee : Google a donné une autre adresse à ce téléphone. Très rare.)
}
// (dans Chrome, sur le même téléphone, on se souvient de l'application : un seul des deux prévient)
const appli = appareil ? null : passage() ?? lu(() => JSON.parse(localStorage.getItem(APPLI)))
// Ce qui prévient sur ce téléphone, quand c'est l'application : { accord, adresse, tablette }, et « pour », la clé d'ECHOID avec laquelle elle s'est inscrite.
export const relais = appareil ?? (appli && {
  ...appli,
  async demander(geste, { cle }) {                                            // « abonner », la seule chose qu'on lui demande
    const pret = () => relais.accord === 'granted' && relais.adresse && relais.pour === cle
    if (!pret() && navigator.userActivation?.isActive) { const revient = new Promise((f) => { const une = () => { ecoutent.delete(une); f() }; ecoutent.add(une) }); relais.dire('reglages'); await revient }
    return pret() ? { adresse: relais.adresse, cle: relais.cle, secret: relais.secret } : { souci: relais.accord === 'granted' ? 'pas encore' : 'refus' }
  },
  dire() { location.href = 'intent://alertes#Intent;scheme=echoid;package=fr.echoid.app;end' },          // (elle pose sa question, ou ouvre les réglages du téléphone, puis revient)
  ecouter: (f) => { ecoutent.add(f) },
})
// Une alerte touchée, ou la réponse du téléphone, la page déjà ouverte : pour la lui passer, le navigateur ajoute une étape à son histoire, comme si l'on avait
// changé de page. On l'enlève aussitôt : sinon la fiche ouverte se refermerait, et la touche « retour » demanderait un appui de trop.
if (relais && !appareil) {
  const arrive = () => location.hash.startsWith('#appareil='); let ajoutee = false, enlevee = null
  globalThis.navigation?.addEventListener('currententrychange', (ev) => { if (arrive()) ajoutee = ev.navigationType === 'push' })
  addEventListener('popstate', (ev) => { if (!enlevee && !arrive()) return; ev.stopImmediatePropagation(); enlevee?.() }, true)
  addEventListener('hashchange', async () => {
    const d = passage(), enTrop = ajoutee; ajoutee = false; if (!d) return
    if (enTrop) { await new Promise((f) => { enlevee = f; history.back(); setTimeout(f, 800) }); enlevee = null }
    Object.assign(relais, d); for (const f of [...ecoutent]) f(d.alerte ? { ouvrir: d.alerte } : {}, true)
  })
}
export const oublierLeRelais = () => { if (relais && !appareil && !parElle) lu(() => localStorage.removeItem(APPLI)) }          // (elle n'est plus là)

// L'application ouvre la page derrière un voile noir. Chrome le retire à la première image de la page, ou dès que la page se dit chargée : si l'image tarde,
// on voyait du blanc, une seconde. Jusqu'à cette première image, la page ne se dit donc pas chargée (un cadre vide et caché, laissé ouvert, suffit à la retenir),
// et la lumière, qui occupe toute la carte graphique dès qu'elle se prépare, attend aussi. Cinq secondes au plus.
export const noirAffiche = !relais || appareil || !parElle ? null : new Promise((f) => {
  const cadre = Object.assign(document.createElement('iframe'), { hidden: true }), fini = () => { f(); cadre.contentDocument?.close(); setTimeout(() => cadre.remove()) }
  try { document.body.append(cadre); cadre.contentDocument.open(); setTimeout(fini, 5000); new PerformanceObserver((l, o) => { o.disconnect(); fini() }).observe({ type: 'paint', buffered: true }) } catch { fini() }
})

// Il est passé du navigateur à la vraie application, et l'icône d'avant est encore là : les deux se ressemblent, l'ancienne se présente.
export const ancienneIcone = () => { try { return !appareil && !parElle && !!localStorage.getItem('echoid-parti') && !matchMedia('(display-mode: browser)').matches } catch { return false } }
// (bloqué deux fois, le micro ne se redemande plus tout seul)
export const MICRO_BLOQUE = 'Le micro est bloqué pour ECHOID. Pour le permettre : les paramètres du téléphone, « Applications », « ECHOID », puis « Autorisations ».'
