// Les demandes de l'application à l'agenda, à travers la porte (PARLER/index.ts). Ici, il n'y a aucune clé.
//   - en ligne, le patron entre avec son lien personnel : la fin de l'adresse, après le « # ». Elle ne quitte ce navigateur que pour la porte ;
//   - sur l'ordinateur d'ECHOID, avec la phrase secrète, que ce navigateur garde déjà pour la page « Parler à ECHOID ».
import { relais } from './appareil.js'

const ADRESSE = 'https://eaolazrrztrycostqpha.supabase.co/functions/v1/parler', PHRASE = 'echoid-phrase', LIEN = 'echoid-lien'
export const enLigne = location.hostname !== 'localhost', iphone = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

// « ?exemple » : le salon d'exemple, entier dans l'ordinateur (PATRON/exemple.mjs)
export const exemple = new URLSearchParams(location.search).has('exemple')
export class Souci extends Error {}                       // ce qui ne va pas, dit avec des mots simples ; vide : on a changé d'avis

// Une panne de nos outils, dite au patron : ce que ça change pour lui, jamais leurs noms. Pour réparer, la fiche 5 donne la cause de chaque phrase.
const PANNES = {
  pas_prete: 'L’application attend encore sa phrase secrète.', pas_installe: 'Votre agenda n’est pas encore prêt pour l’application.',
  cle_absente: 'ECHOID ne peut pas parler : il lui manque sa clé.', cle: 'ECHOID ne peut pas parler : sa clé est refusée.', droit: 'ECHOID ne peut pas parler : sa clé n’a pas assez de droits.',
  credits: 'ECHOID ne peut pas parler : il n’a plus de crédits.', version: 'ECHOID est introuvable pour l’instant.', elevenlabs: 'ECHOID ne répond pas. Réessayez dans une minute.',
  guichet: 'ECHOID ne trouve pas votre agenda. Réessayez dans une minute.', agenda: 'L’agenda n’a pas confirmé. Regardez ce qui est noté avant de recommencer.', panne: 'Un souci de notre côté. Réessayez dans une minute.',
}

const lire = (nom) => { try { return localStorage.getItem(nom) ?? '' } catch { return '' } }, garder = (nom, v) => { try { localStorage.setItem(nom, v) } catch { /* rien n'est gardé */ } }
const lienDans = (texte) => texte.match(/(?:^|#)([A-Za-z0-9_-]{43})$/)?.[1]

// Ce avec quoi on entre, dans l'ordre où on l'essaie : le lien de l'adresse, le lien gardé (ici, ou par l'application du téléphone), la phrase gardée.
const venu = lienDans(location.hash), cles = [...new Set([venu, lire(LIEN), relais?.lien])].filter(Boolean).map((lien) => ({ lien }))
if (!enLigne && lire(PHRASE)) cles.push({ phrase: lire(PHRASE) })
// Le lien s'efface de la barre d'adresse. Sauf sur un iPhone : l'icône posée sur l'écran d'accueil a sa mémoire à elle, et c'est l'adresse qui lui donne le lien.
if (venu && !iphone) history.replaceState(history.state, '', location.pathname + location.search)

let saisir = async () => '', saisie = null
export const demanderLaCleAvec = (f) => { saisir = f }

// (la fin d'un essai se dit même si la page se ferme : sinon, tout le temps mis de côté serait compté)
async function envoyer(corps) {
  const reponse = await fetch(exemple ? '/exemple' : ADRESSE, { method: 'POST', body: JSON.stringify(corps), signal: AbortSignal.timeout(15000), keepalive: corps.geste === 'essai_fini' }).catch(() => null)
  if (!reponse) throw new Souci(navigator.onLine ? 'L’agenda ne répond pas. Je réessaie tout seul.' : 'Pas d’internet. Je réessaie tout seul.')
  const contenu = await reponse.json().catch(() => null)
  if (contenu?.ok) return contenu
  if (contenu?.raison) return { ...contenu, explication: corps.geste === 'conversation' && contenu.raison === 'version' ? 'Cette conversation n’existe plus.' : PANNES[contenu.raison] ?? contenu.explication }
  throw new Souci(`L’agenda ne répond pas bien (${reponse.status}). Je réessaie tout seul.`)
}

// La voix du patron a son propre programme (MA_VOIX/index.ts), et la même clé d'entrée. -> sa réponse, ou { ok: true, son: les octets d'un exemple }
const DE_LA_VOIX = {
  places: 'Ce n’est pas possible aujourd’hui. Réessayez demain.', droit: 'ECHOID n’a pas encore le droit d’apprendre une voix.', credits: 'ECHOID ne peut pas apprendre votre voix pour l’instant.', cle: 'ECHOID ne peut pas apprendre votre voix pour l’instant.',
  autre_voix: 'Votre voix n’est pas encore tout à fait prête. Réessayez dans une minute.', absente: 'Votre voix est introuvable. Recommencez l’enregistrement.',
}
export async function demanderMaVoix(geste, donnees = {}, patience = 15_000) {
  const corps = new FormData(); for (const [nom, v] of Object.entries({ ...(exemple ? {} : cles[0]), geste, ...donnees })) corps.append(nom, v)
  const reponse = await fetch(exemple ? '/exemple/ma-voix' : ADRESSE.replace(/parler$/, 'ma-voix'), { method: 'POST', body: corps, signal: AbortSignal.timeout(patience) }).catch(() => null)
  if (!reponse) throw new Souci(navigator.onLine ? 'ECHOID ne répond pas. Réessayez dans une minute.' : 'Pas d’internet. Réessayez quand il revient.')
  if (reponse.ok && reponse.headers.get('content-type') === 'audio/wav') return { ok: true, son: await reponse.arrayBuffer() }
  const contenu = await reponse.json().catch(() => null)
  if (contenu?.ok) return contenu
  if (contenu?.raison) return { ...contenu, explication: DE_LA_VOIX[contenu.raison] ?? PANNES[contenu.raison] ?? contenu.explication }
  throw new Souci('ECHOID ne répond pas bien. Réessayez dans une minute.')
}

// -> la réponse de l'agenda : { ok: true, … } ou { ok: false, raison, explication }
export async function demander(geste, donnees = {}) {
  if (exemple) return envoyer({ geste, donnees })
  let refus = ''
  for (;;) {
    const cle = cles[0], r = cle ? await envoyer({ ...cle, ...(geste && { geste }), donnees }) : null
    if (r && r.raison !== 'phrase' && r.raison !== 'lien') { if (cle.lien) garder(LIEN, cle.lien); else garder(PHRASE, cle.phrase); return r }
    if (r) { refus = r.explication; if (cles[0] === cle) cles.shift() }
    if (cles.length) continue
    const dit = await (saisie ??= saisir(refus).finally(() => { saisie = null })), lien = lienDans(dit)
    if (!dit) throw new Souci('')
    if (cles.length) continue                                                     // (une autre demande attendait la même réponse)
    if (lien || !enLigne) cles.push(lien ? { lien } : { phrase: dit }); else refus = 'Ce n’est pas un lien d’ECHOID. Il se copie en entier.'
  }
}
