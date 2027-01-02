// Les notifications sur cet appareil. Quand le patron dit oui, le navigateur donne une adresse et deux clés : l'agenda les garde, et la porte y envoie les
// alertes, même quand l'application est fermée (veilleur.js). Tant qu'il n'a rien demandé, rien ne s'installe.
// Quand l'application Android est là (appareil.js, « relais »), c'est elle qui s'inscrit et qui les montre : même quand le téléphone dort.
import { appareil, oublierLeRelais, relais } from './appareil.js'
import { Souci, demander, exemple, iphone } from './porte.js'

const OUI = 'echoid-alertes'                                  // ce que cet appareil avait choisi
let empreinte = null                                          // de quoi le reconnaître dans la liste de l'agenda
const lire = () => { try { return localStorage.getItem(OUI) } catch { return null } }, garder = (v) => { try { if (v) localStorage.setItem(OUI, v); else localStorage.removeItem(OUI) } catch { /* rien n'est gardé */ } }

// Peut-il en recevoir ? Sinon, quoi faire, en une phrase : le chemin de cet appareil-là, et un seul.
// Android : quand Chrome bloque les notifications de tous les sites, il ne pose jamais la question, et son petit menu n'en parle pas toujours. Installé,
// ECHOID a son autorisation à lui, et c'est le téléphone qui demande. Seulement depuis Android 13 : avant, il faut passer par les paramètres de Chrome.
const U = navigator.userAgent, ANDROID = /Android/.test(U), CHROME = /Chrome\//.test(U) && !/SamsungBrowser|OPR\/|EdgA\//.test(U) && !navigator.brave
let ancien = false, invite = null, posee = false, change = () => {}
if (ANDROID) {
  navigator.userAgentData?.getHighEntropyValues?.(['platformVersion']).then((d) => { ancien = parseInt(d.platformVersion) < 13; change() }).catch(() => {})
  addEventListener('beforeinstallprompt', (x) => { x.preventDefault(); invite = x; change() })          // (Chrome propose de l'installer : on garde sa question pour la bonne touche)
}
const parIcone = () => !matchMedia('(display-mode: browser)').matches                                    // (ouverte avec son icône, l'application n'a pas de barre d'adresse)
const installable = () => !!invite && !ancien && Notification.permission === 'denied'
async function installer() { const x = invite; invite = null; x.prompt(); posee = (await x.userChoice).outcome === 'accepted'; change() }

// Ce que le patron a répondu : « granted », « denied », ou « default » tant qu'on ne lui a rien demandé.
export const accord = () => (relais ? relais.accord : globalThis.Notification?.permission)
// La touche qui débloque, quand il y en a une.
export const remede = () => (relais ? empechement() && { mot: 'Les permettre', signe: 'fait', faire: () => relais.dire('reglages') } : installable() && { mot: 'Installer ECHOID', signe: 'plus', faire: installer })

export function empechement() {
  if (relais) return accord() === 'denied' ? 'Les notifications d’ECHOID sont bloquées sur cet appareil.' : ''
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return iphone ? 'Sur un iPhone, mettez d’abord ECHOID sur l’écran d’accueil : « Partager », puis « Sur l’écran d’accueil ».' : 'Ce navigateur ne reçoit pas de notifications.'
  if (Notification.permission !== 'denied') return ''
  if (iphone) return 'Les notifications d’ECHOID sont bloquées. Pour les permettre : « Réglages », « Notifications », puis « ECHOID ».'
  if (!ANDROID) return `Ce navigateur bloque les notifications d’ECHOID. Pour les permettre : ${parIcone() ? 'les trois points, en haut de la fenêtre, puis les autorisations du site' : 'tout en haut, le petit signe juste avant l’adresse, puis « Notifications »'}.`
  if (parIcone() && !ancien) return 'Les notifications d’ECHOID sont bloquées. Pour les permettre : les paramètres du téléphone, « Applications », « ECHOID », puis « Notifications ».'
  if (posee) return 'ECHOID s’installe. Ouvrez-le par son icône, puis revenez dans « Vos alertes ».'
  const qui = CHROME ? 'Chrome' : 'Ce navigateur'
  if (!ancien && invite) return `${qui} bloque les notifications. Installez ECHOID sur cet appareil : c’est lui qui vous préviendra.`
  if (!ancien && CHROME) return 'Chrome bloque les notifications. Installez ECHOID : les trois points de Chrome, « Installer et créer un raccourci », puis « Installer ». Ouvrez-le ensuite par son icône.'
  return `${qui} bloque les notifications. Pour les permettre : ${CHROME ? 'les trois points de Chrome, « Paramètres », « Paramètres des sites », puis « Notifications »' : 'ses paramètres, puis les autorisations des sites'}.`
}
// Pendant que l'appareil attend sa réponse.
export const consigne = () => (ANDROID || iphone ? 'Une question s’affiche : touchez « Autoriser ».' : 'Votre navigateur vous demande l’accord, en haut de la fenêtre : touchez « Autoriser ». S’il ne montre rien, touchez la petite cloche.')
// L'accord peut changer pendant que l'application est ouverte, dans les réglages du téléphone : l'écran suit.
export function surveiller(f) {
  let su = accord(); change = f
  const voir = () => { const p = accord(); if (p !== su) { su = p; f() } }
  if (relais) return relais.ecouter(voir)
  document.addEventListener('visibilitychange', voir)
  navigator.permissions?.query({ name: 'notifications' }).then((p) => p.addEventListener('change', voir)).catch(() => {})
}
const nom = () => {
  if (relais) return `${relais.tablette ? 'Une tablette' : 'Un téléphone'}, avec l’application`
  const u = navigator.userAgent, avec = /Edg/.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : 'Safari'
  return `${/iPad/.test(u) || (iphone && /Mac/.test(u)) ? 'Un iPad' : iphone ? 'Un iPhone' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Un téléphone' : 'Une tablette') : 'Un ordinateur'}, avec ${avec}`
}
const empreinteDe = async (adresse) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(adresse)))].slice(0, 8).map((o) => o.toString(16).padStart(2, '0')).join('')
const abonnement = async () => { if (relais) return relais.adresse ? { endpoint: relais.adresse } : null; const r = await navigator.serviceWorker.getRegistration('./'); return r ? r.pushManager.getSubscription() : null }

export const moi = () => empreinte
export const ici = (tout) => tout.appareils?.find((a) => a.empreinte === empreinte)?.quoi ?? 'jamais'
export const lesAutres = (tout) => (tout.appareils ?? []).filter((a) => a.empreinte !== empreinte)

// Au démarrage : cet appareil retrouve son nom dans la liste. Si le navigateur a perdu ECHOID, il le lui redonne tout seul ; si c'est le patron
// qui l'a retiré, depuis un autre appareil, il ne se remet pas.
export async function seReconnaitre(tout) {
  // (Chrome prévenait avant elle : l'application prend sa place, et il ne sonnera plus en double)
  const vieux = relais && !appareil && relais.adresse && accord() === 'granted' && await (await navigator.serviceWorker?.getRegistration('./'))?.pushManager?.getSubscription()
  if (vieux) {
    const ancien = await empreinteDe(vieux.endpoint), quoi = lire() ?? tout.appareils?.find((x) => x.empreinte === ancien)?.quoi, r = quoi && await reprendre({ alertes: quoi, ancien })
    await vieux.unsubscribe(); if (r) return r
  }
  if (empechement() || !(lire() || (relais ? relais.adresse : await navigator.serviceWorker.getRegistration('./')))) return false
  const a = await abonnement(); empreinte = a && await empreinteDe(a.endpoint)
  if (a && tout.appareils?.some((x) => x.empreinte === empreinte)) return true
  if (a && !(relais?.changee && lire())) { garder(null); oublierLeRelais(); return true }          // (changee : ce n'est pas le patron qui l'a retiré, c'est Google qui lui a donné une autre adresse)
  const quoi = lire(); if (!quoi || accord() !== 'granted') return false
  const r = await demander('appareil', { ...(await sAbonner()), quoi }); return r.ok ? r.tout : false
}

// « Oui » : le navigateur demande au patron, puis donne l'adresse et les clés.
export async function sAbonner() {
  const non = empechement(); if (non) throw new Souci(non)
  if (relais) return sInscrire()
  const accord = await Notification.requestPermission()
  if (accord !== 'granted') throw new Souci(accord === 'denied' ? empechement() : 'Sans votre accord, ECHOID ne peut pas vous prévenir ici.')
  try {
    await navigator.serviceWorker.register(`veilleur.js${exemple ? '?exemple' : ''}`, { scope: './', updateViaCache: 'none' })
    const poste = (await navigator.serviceWorker.ready).pushManager, r = await demander('cle_des_alertes'); if (!r.ok) throw new Souci(r.explication)
    const oui = { userVisibleOnly: true, applicationServerKey: r.cle }
    // (un ancien abonnement, fait avec une autre clé, ne servirait à rien : on le refait)
    const a = await poste.subscribe(oui).catch(async (x) => { const vieux = await poste.getSubscription(); if (!vieux) throw x; await vieux.unsubscribe(); return poste.subscribe(oui) }), { endpoint, keys } = a.toJSON()
    empreinte = await empreinteDe(endpoint); return { adresse: endpoint, cle: keys.p256dh, secret: keys.auth, nom: nom() }
  } catch (x) { if (x instanceof Souci) throw x; console.warn('Notifications :', x); throw new Souci('Ce navigateur n’arrive pas à recevoir les notifications. Réessayez dans une minute.') }
}
async function sInscrire() {
  const c = await demander('cle_des_alertes'); if (!c.ok) throw new Souci(c.explication)
  const a = await relais.demander('abonner', { cle: c.cle })
  if (a.souci === 'refus') throw new Souci(empechement() || 'Sans votre accord, ECHOID ne peut pas vous prévenir ici.')
  if (!a.adresse) { console.warn('Notifications :', a.souci); throw new Souci('Ce téléphone n’arrive pas à recevoir les notifications. Réessayez dans une minute.') }
  empreinte = await empreinteDe(a.adresse); return { adresse: a.adresse, cle: a.cle, secret: a.secret, nom: nom() }
}
// Il vient du navigateur, avec son choix : l'application prévient à sa place, et le navigateur ne sonne plus en double.
export async function reprendre({ alertes: quoi, ancien }) {
  if (!relais || !['essentiel', 'tout'].includes(quoi)) return null
  const r = await demander('appareil', { ...(await sAbonner()), quoi }); if (!r.ok) throw new Souci(r.explication)
  garder(quoi); return (/^[0-9a-f]{16}$/.test(ancien ?? '') && ancien !== empreinte && (await demander('appareil', { empreinte: ancien })).tout) || r.tout
}
export const retenirLeChoix = (quoi) => garder(quoi === 'jamais' ? null : quoi)

// Un e-mail qui n'est pas parti, dit au patron. (Pour réparer, la fiche 4 donne la cause de chaque phrase.)
export const direSouci = ({ raison }) => ({ email_pas_branche: 'C’est noté, mais l’envoi des e-mails n’est pas encore branché.', email_refuse: 'L’e-mail n’est pas parti. Vérifiez l’adresse.' }[raison] ?? 'C’est noté, mais l’envoi des e-mails ne répond pas pour l’instant.')
