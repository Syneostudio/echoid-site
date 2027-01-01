// « Utiliser votre propre voix » : le patron lit douze phrases, ECHOID les apprend, puis répond au téléphone avec sa voix. Il la refait ou l'efface quand
// il veut. Tout se passe ici, dans la fiche, sous le trou noir ; la lumière suit sa voix pendant qu'il lit.
// Il s'arrête à tout instant : rien n'est gardé. Le son ne quitte l'appareil qu'une fois la lecture finie.
import { lecture, preparer } from './enregistrement.js'
import { action, h, ico, joli, plein } from './elements.js'
import { TEXTE } from './ma_voix_texte.js'
import { ouvrirLeMicro } from './micro.js'
import { demanderMaVoix } from './porte.js'
import { direDate } from './temps.js'

export const NOM = 'Votre voix'                                   // son nom dans l'agenda (AGENDA/patron.sql)
export const deVous = (c) => (c ? { nom: NOM, copie: c.id, description: `Enregistrée le ${direDate(c.le, { jour: false })}.` } : null)

// Les exemples dits avec elle. Ils sont privés : ils passent par la porte, et restent ici le temps de la visite.
const sons = new Map(), plat = (t) => t.normalize('NFD').replace(/\p{M}/gu, '')
export function unExemple(copie, allure, phrase) {
  const cle = `${copie}/${plat(allure)}/${plat(phrase)}`
  if (!sons.has(cle)) sons.set(cle, demanderMaVoix('ecouter', { copie, allure: plat(allure), exemple: plat(phrase) }, 40_000).then((r) => { if (!r.son) throw new Error(r.explication); return r.son }).catch((erreur) => { sons.delete(cle); throw erreur }))
  return sons.get(cle)
}
// elle vient d'être prise : ses autres exemples se préparent, et l'ancienne s'efface. Si ça ne marche pas, chaque exemple se préparera quand on le touchera.
export const preparerLaSuite = (copie) => demanderMaVoix('preparer', { copie }).catch(() => {})

const SOUCIS = {
  court: 'Je n’ai pas assez entendu votre voix. Rapprochez-vous un peu, et lisez les douze phrases.', bruit: 'Il y a trop de bruit autour de vous. Recommencez dans un endroit plus calme.',
  fort: 'Le son sature. Éloignez un peu le micro, et recommencez.', arret: 'L’enregistrement s’est arrêté. Rien n’est gardé.',
}
const MUET = new Uint8Array(1024), image = () => new Promise(requestAnimationFrame)

// On quitte la fiche ou l'écran : le micro se ferme tout de suite. (Une voix déjà partie finit de s'apprendre : elle attendra dans la fiche.)
export function lacher(ui) { const m = ui.ma; ui.ma = null; m?.fermer?.() }

// -> ce que l'écran « Sa voix » pose dans sa fiche et au cœur. entendre(copie) : la faire parler ; prendre(voix) ; autre : qui répondrait sans elle
export function ficheDeVotreVoix(x, { entendre, prendre, autre }) {
  const { tout, ui } = x, { prise, prete } = tout.ma_voix, m = ui.ma ??= { etape: '' }, lire = (t) => h('p', { class: 'lire' }, joli(t)), second = (t, plus = '') => h('p', { class: `second ${plus}` }, joli(t))
  const redessiner = () => { if (x.ici === 'voix') x.redessiner() }, ici = (moi) => ui.ma === moi, vers = (etape, plus) => { ui.ma?.fermer?.(); ui.ma = { etape, ...plus }; redessiner() }
  const rater = (moi, souci, fichier) => { moi.fermer?.(); if (!ici(moi)) return; Object.assign(moi, { etape: 'rate', souci, fichier, fermer: null }); redessiner() }

  // ——— Lire ———
  async function commencer() {
    const moi = { etape: 'ouvre', i: 0, conseil: '', fort: 0 }; lacher(ui); ui.ma = moi; redessiner()
    let micro; try { micro = await ouvrirLeMicro((force, dt, pointe) => suivre(moi, force, dt, pointe), () => rater(moi, SOUCIS.arret)) } catch (erreur) { return rater(moi, erreur.message) }
    if (!ici(moi)) return micro.laisser()                          // (on a refermé pendant que l'appareil demandait le droit d'écouter)
    // l'écran reste allumé pendant la lecture ; si on passe à autre chose, tout s'arrête
    const cache = () => { if (document.hidden) rater(moi, SOUCIS.arret) }; let veille = null
    navigator.wakeLock?.request('screen').then((v) => { veille = v; if (!moi.fermer) v.release() }).catch(() => {}); document.addEventListener('visibilitychange', cache)
    moi.fermer = () => { moi.fermer = null; document.removeEventListener('visibilitychange', cache); veille?.release().catch(() => {}); x.ciel.entendre(null); micro.laisser() }
    Object.assign(moi, { etape: 'lit', micro, suite: lecture(), texte: prompteur(moi) }); moi.suite.phrase(TEXTE[0]); x.ciel.entendre({ dite: () => MUET, recue: micro.lire }); redessiner()
  }
  function suivre(moi, force, dt, pointe) {
    if (moi.etape !== 'lit' || !ici(moi)) return
    if (document.querySelector('#page.derriere')) return rater(moi, SOUCIS.arret)             // (on s'est mis à écrire ou à dicter à ECHOID)
    const r = moi.suite.entendre(force, dt); if (r === 'dite') return suivante(moi)
    moi.fort = pointe > .985 ? 3 : Math.max(0, moi.fort - dt); const c = r === 'muet' ? 'Je vous entends mal. Rapprochez-vous, au calme.' : moi.fort ? 'C’est un peu fort : éloignez le micro.' : ''
    if (c !== moi.conseil) { moi.conseil = c; ui.montrer() }
  }
  // (trop de bruit : on le dit après la première phrase, pas après les douze)
  function suivante(moi) { if (moi.etape !== 'lit') return; if (!moi.i && moi.suite.bruyante) return rater(moi, SOUCIS.bruit); if (++moi.i >= TEXTE.length) return finir(moi); moi.suite.phrase(TEXTE[moi.i]); moi.texte.poser(); ui.montrer() }
  async function finir(moi) {
    Object.assign(moi, { etape: 'apprend', conseil: '' }); const { micro } = moi; moi.fermer(); redessiner(); await image(); await image()
    const son = preparer(await micro.finir()); if (son.raison) return rater(moi, SOUCIS[son.raison])
    return envoyer(moi, son)
  }

  // ——— Apprendre ———
  async function envoyer(moi, son) {
    if (moi.etape !== 'apprend') { Object.assign(moi, { etape: 'apprend', conseil: '' }); redessiner() }
    const lent = setTimeout(() => { moi.conseil = 'Internet est lent ici. Je continue.'; if (ici(moi)) ui.montrer() }, 25_000)
    const r = await demanderMaVoix('copier', { accord: TEXTE[0], son: new Blob([son.fichier], { type: 'audio/wav' }) }, 120_000).catch((erreur) => ({ ok: false, explication: erreur.message })); clearTimeout(lent)
    // (une panne chez nous : l'enregistrement est encore là, on peut le renvoyer sans tout relire)
    if (!r.ok) return rater(moi, r.explication, ['trop_de_copies', 'son_illisible', 'trop_court', 'trop_long', 'verification'].includes(r.raison) ? null : son)
    if (r.son) sons.set(`${r.copie}/naturelle/accueil`, Promise.resolve(Uint8Array.from(atob(r.son), (c) => c.charCodeAt(0)).buffer))
    await x.rafraichir()
    if (!ici(moi)) return x.dire(x.ici === 'voix' ? 'Votre voix est prête.' : 'Votre voix est prête. Elle vous attend dans « Sa voix ».')
    ui.ma = { etape: '', souffle: son.ecart < 22 }; redessiner(); if (r.son) entendre(r.copie)                          // (et il parle : c'est ce qu'on attend)
  }

  // ——— Effacer ———
  async function effacer(copie, dit) {
    vers('efface'); const moi = ui.ma, r = await demanderMaVoix('effacer', copie ? { copie } : {}, 40_000).catch((erreur) => ({ ok: false, explication: erreur.message }))
    if (r.ok) await x.rafraichir(); if (ici(moi)) { ui.ma = { etape: '' }; if (r.ok && !copie) ui.ouvert = null; redessiner() }
    x.dire(!r.ok ? r.explication : dit ?? (r.effacee ? 'Votre voix est effacée.' : 'Votre voix ne répond plus. Elle finit de s’effacer toute seule.'), null, !r.ok)
  }

  const conseil = h('p', { class: 'second conseil', 'aria-live': 'polite' }), refaire = (mot = 'Recommencer') => action(mot, () => vers('avant'), { 'data-cle': 'ma-refaire' }), parler = prise && !prete ? prise.id : prete?.id
  const coeur = (petit, geant, plus = {}) => ({ petit, ras: true, geant, ...plus })
  const ETAPES = {
    avant: () => tout.ma_voix.des_le ? [coeur('Pas avant le', direDate(tout.ma_voix.des_le, { jour: false })), lire('Vous avez déjà enregistré votre voix cinq fois ce mois-ci.'), second(`Vous pourrez recommencer le ${direDate(tout.ma_voix.des_le, { jour: false })}.`)] : [coeur(['Au téléphone, ce sera', 'Bientôt, ce sera'], 'vous'), lire('Lisez douze phrases à voix haute, comme si vous répondiez à un client.'), second('Une minute et demie, au calme, sans oreillettes. Une erreur ? Continuez, ce n’est pas grave.'),
      plein('Commencer', commencer, { 'data-cle': 'ma-commencer' }), second('La première phrase donne votre accord. Vous pourrez effacer votre voix quand vous voudrez.')],
    ouvre: () => [coeur('Autorisez', 'le micro'), lire('Votre appareil demande si ECHOID peut vous écouter : acceptez.')],
    lit: () => [coeur('Lisez à voix haute', `${m.i + 1} sur ${TEXTE.length}`, { quoi: 'Arrêter', signe: 'arreter', titre: 'Arrêter l’enregistrement', toucher: () => vers('avant') }), m.texte.boite, conseil, h('button', { type: 'button', class: 'action suite', 'data-cle': 'ma-suite', surClick: () => suivante(m) }, h('span', {}, 'Phrase suivante'), ico('apres'))],
    apprend: () => [coeur('ECHOID apprend', 'votre voix', { quoi: 'Quelques secondes' }), lire('Merci. Restez ici : il va vous parler.'), conseil],
    rate: () => [coeur('Pas encore', 'votre voix'), lire(m.souci), m.fichier ? [plein('Réessayer', () => envoyer(m, m.fichier), { 'data-cle': 'ma-renvoyer' }), refaire('Tout relire')] : plein('Recommencer', () => vers('avant'), { 'data-cle': 'ma-refaire' })],
    efface: () => [coeur('J’efface', 'votre voix'), lire('Un instant…')],
    sur: () => [coeur('Effacer', 'votre voix'), lire('L’effacer pour de bon ?'), second(prise ? `${autre} répondra à votre place, dès le prochain appel.` : 'Pour l’avoir de nouveau, il faudra relire les douze phrases.'),
      h('div', { class: 'touches' }, action('La garder', () => vers(''), { 'data-cle': 'ma-garder' }), action('Oui, l’effacer', () => effacer(), { 'data-cle': 'ma-effacer-oui' }))],
    // elle est prête, mais ce n'est pas elle qui répond
    prete: () => [coeur('C’est bien vous ?', 'votre voix', { quoi: 'Écouter', signe: 'ecouter', titre: 'Écouter votre voix', toucher: () => entendre(prete.id) }), lire(prise ? 'Votre nouvelle voix est prête.' : 'Votre voix est prête.'), plein('Prendre cette voix', () => prendre(deVous(prete)), { 'data-cle': 'ma-prendre' }),
      second('Vos clients l’entendront dès le prochain appel.'), m.souffle && second('Il y avait un peu de bruit autour de vous. Au calme, elle vous ressemblerait encore plus.'), h('div', { class: 'touches' }, refaire(), prise ? action('Garder celle d’avant', () => effacer(prete.id, 'Votre voix d’avant répond toujours.'), { 'data-cle': 'ma-ancienne' }) : action('Effacer', () => vers('sur'), { 'data-cle': 'ma-effacer' }))],
    // c'est elle qui répond
    prise: () => [null, lire('C’est votre voix qui répond au téléphone.'), second(`${deVous(prise).description} ECHOID dit toujours qu’il est une IA.`), h('div', { class: 'touches' }, refaire('La refaire'), action('L’effacer', () => vers('sur'), { 'data-cle': 'ma-effacer' }))],
  }
  const [auCoeur, ...contenu] = ETAPES[m.etape || (prete ? 'prete' : prise ? 'prise' : 'avant')]()
  return { parler, coeur: () => (m.etape === 'lit' ? { ...auCoeur, geant: `${m.i + 1} sur ${TEXTE.length}` } : auCoeur), montrer: () => { conseil.textContent = m.conseil ?? '' }, fiche: { cle: 'ma-voix', nom: 'Votre propre voix', contenu } }
}

// Le texte défile tout seul : la phrase à lire est blanche, celle d'avant et celle d'après restent là, plus sombres. On ne perd donc jamais sa place.
function prompteur(moi) {
  const lignes = TEXTE.map((t) => h('p', {}, joli(t))), bande = h('div', { class: 'bande' }, lignes), boite = h('div', { class: 'prompteur' }, bande)
  const poser = () => { lignes.forEach((l, j) => { l.className = j === moi.i ? 'ici' : j < moi.i ? 'dite' : ''; l.ariaHidden = String(j !== moi.i) }); bande.style.translate = `0 ${-lignes[Math.min(moi.i, lignes.length - 1)].offsetTop}px` }
  poser(); new ResizeObserver(poser).observe(bande)
  return { boite, poser }
}
