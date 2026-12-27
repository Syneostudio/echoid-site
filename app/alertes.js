// Les notifications sur cet appareil. Quand le patron dit oui, le navigateur donne une adresse et deux clés : l'agenda les garde, et la porte y envoie les
// alertes, même quand l'application est fermée (veilleur.js). Tant qu'il n'a rien demandé, rien ne s'installe.
import { Souci, demander, exemple, iphone } from './porte.js'

const OUI = 'echoid-alertes'                                  // ce que cet appareil avait choisi
let empreinte = null                                          // de quoi le reconnaître dans la liste de l'agenda
const lire = () => { try { return localStorage.getItem(OUI) } catch { return null } }, garder = (v) => { try { if (v) localStorage.setItem(OUI, v); else localStorage.removeItem(OUI) } catch { /* rien n'est gardé */ } }

// Peut-il en recevoir ? Sinon, quoi faire, en une phrase.
export function empechement() {
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return iphone ? 'Sur un iPhone, mettez d’abord ECHOID sur l’écran d’accueil : « Partager », puis « Sur l’écran d’accueil ».' : 'Ce navigateur ne reçoit pas de notifications.'
  // (ouverte avec son icône, l'application n'a pas de barre d'adresse)
  if (Notification.permission === 'denied') return `Ce navigateur bloque les notifications d’ECHOID. Pour les permettre : ${matchMedia('(display-mode: browser)').matches ? 'le petit signe à gauche de l’adresse, puis « Notifications »' : 'les trois points, en haut de la fenêtre, puis les autorisations du site'}.`
  return ''
}
const nom = () => {
  const u = navigator.userAgent, avec = /Edg/.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : 'Safari'
  return `${/iPad/.test(u) || (iphone && /Mac/.test(u)) ? 'Un iPad' : iphone ? 'Un iPhone' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Un téléphone' : 'Une tablette') : 'Un ordinateur'}, avec ${avec}`
}
const empreinteDe = async (adresse) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(adresse)))].slice(0, 8).map((o) => o.toString(16).padStart(2, '0')).join('')
const abonnement = async () => { const r = await navigator.serviceWorker.getRegistration('./'); return r ? r.pushManager.getSubscription() : null }

export const moi = () => empreinte
export const ici = (tout) => tout.appareils?.find((a) => a.empreinte === empreinte)?.quoi ?? 'jamais'
export const lesAutres = (tout) => (tout.appareils ?? []).filter((a) => a.empreinte !== empreinte)

// Au démarrage : cet appareil retrouve son nom dans la liste. Si le navigateur a perdu ECHOID, il le lui redonne tout seul ; si c'est le patron
// qui l'a retiré, depuis un autre appareil, il ne se remet pas.
export async function seReconnaitre(tout) {
  if (empechement() || !(lire() || await navigator.serviceWorker.getRegistration('./'))) return false
  const a = await abonnement(); empreinte = a && await empreinteDe(a.endpoint)
  if (a) { if (!tout.appareils?.some((x) => x.empreinte === empreinte)) garder(null); return true }
  const quoi = lire(); if (!quoi || Notification.permission !== 'granted') return false
  const r = await demander('appareil', { ...(await sAbonner()), quoi }); return r.ok ? r.tout : false
}

// « Oui » : le navigateur demande au patron, puis donne l'adresse et les clés.
export async function sAbonner() {
  const non = empechement(); if (non) throw new Souci(non)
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
export const retenirLeChoix = (quoi) => garder(quoi === 'jamais' ? null : quoi)

// Un e-mail qui n'est pas parti, dit au patron. (Pour réparer, la fiche 4 donne la cause de chaque phrase.)
export const direSouci = ({ raison }) => ({ email_pas_branche: 'C’est noté, mais l’envoi des e-mails n’est pas encore branché.', email_refuse: 'L’e-mail n’est pas parti. Vérifiez l’adresse.' }[raison] ?? 'C’est noté, mais l’envoi des e-mails ne répond pas pour l’instant.')
