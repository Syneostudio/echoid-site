// « L'essayer » : le trou noir en grand, et on l'appelle comme un client. L'anneau gonfle avec les deux voix, et les mots naissent sous l'horizon au
// rythme de la sienne. Le cœur dit ce qu'ECHOID est en train de faire et depuis combien de temps on parle ; la touche pour raccrocher ne bouge pas.
import { appeler, jouerExemple, preparer } from './appel.js'
import { h, joli } from './elements.js'
import { creerParoles } from './paroles.js'
import { MOIS } from './temps.js'
import { exemple as salonExemple, Souci } from './porte.js'
import { oreille } from './espace/oreille.js'

const GESTES = { renseigner: 'Il relit les informations', voir_les_places: 'Il cherche une place', reserver: 'Il demande le rendez-vous', retrouver: 'Il cherche le rendez-vous', deplacer: 'Il demande le changement', annuler: 'Il demande l’annulation', prendre_un_message: 'Il note le message', noter_une_question: 'Il note votre question' }
let x = null, enCours = null, tours = [], paroles = null, boucle = 0, boite = null
let etat = 'repos', petit = '', dit = '0:00'

// Un vrai appel coûte : il y a un temps d'essai par mois, compté par l'agenda (AGENDA/patron.sql). Les clients ne sont jamais concernés.
const SILENCE = 15, BIENTOT = 20                         // (s) personne ne parle : il raccroche ; et il prévient avant la fin
let temps = null, lu = null
const lireLeTemps = () => { if (salonExemple || lu === x) return; const la = lu = x; la.demander('essais').then((r) => { if (r.ok) { temps = r; if (lu === la && la.ici === 'essai' && !enCours) la.redessiner() } }).catch(() => { if (lu === la) lu = null }) }
const finis = () => !salonExemple && temps?.possible === false
const rendreLeTemps = (q) => { if (q) x.demander('essai_fini', { id: q.id }).then((r) => { if (!r.ok) return; temps = r; if (x.ici === 'essai' && !enCours) x.redessiner() }).catch(() => { lu = null }) }
const enMinutes = (s) => (s >= 60 ? `${Math.floor(s / 60)} minute${s >= 120 ? 's' : ''}` : `${s} secondes`)

const coeur = () => (etat === 'repos' && finis() ? { petit: 'Vos essais du mois', geant: 'Terminés', bouton: 'Écouter', signe: 'ecouter', titre: 'Écouter un exemple d’appel' } : etat === 'repos' ? { petit: 'Comme un client', geant: salonExemple ? 'Un exemple' : 'Parlez-lui', bouton: salonExemple ? 'Écouter' : 'Appeler', signe: salonExemple ? 'ecouter' : 'appeler', titre: salonExemple ? 'Écouter un exemple d’appel' : 'Appeler ECHOID' }
  : { petit, geant: dit, chiffres: true, bouton: etat === 'exemple' ? 'Arrêter' : 'Raccrocher', signe: etat === 'exemple' ? 'arreter' : 'raccrocher' })
const direAuCoeur = (o) => x.essentiel({ ...coeur(), toucher: appuyer }, o)
const appuyer = () => (enCours ? terminer(enCours) : salonExemple || finis() ? montrer() : telephoner())
function passer(vers, mot = '') { etat = vers; petit = mot; dit = '0:00'; x.redessiner() }
const direPetit = (mot) => { if (petit !== mot) { petit = mot; direAuCoeur() } }

function commencer(vers, mot) {
  tours = []; paroles.taire()
  const moi = { parle: oreille() }
  enCours = moi; passer(vers, mot); x.ciel.onde(1)
  let avant = performance.now()
  cancelAnimationFrame(boucle)
  const image = (maintenant) => { boucle = requestAnimationFrame(image); const dt = Math.min(0.05, Math.max(0, (maintenant - avant) / 1000)); avant = maintenant; paroles.image(dt, !!moi.ligne && moi.parle(moi.ligne.dite(), dt).sonne) }
  boucle = requestAnimationFrame(image)
  return moi
}
function terminer(moi, message = '') {
  if (enCours !== moi) return
  enCours = null; clearInterval(moi.horloge); clearTimeout(moi.geste); moi.ligne?.raccrocher(); x.ciel.entendre(null); rendreLeTemps(moi.essai)
  paroles.taire(); passer('repos')
  setTimeout(() => { if (!enCours) cancelAnimationFrame(boucle) }, 1800)
  if (message) x.dire(message, null, true)
  if (moi.vrai) setTimeout(x.rafraichir, 900)
}
const noter = (moi) => (qui, texte, vitesse) => { if (enCours !== moi || !joli(texte)) return; if (qui === 'personne') moi.silence = 0; tours.push({ qui, texte: joli(texte) }); paroles.parler(qui, texte, vitesse) }
const brancher = (moi, ligne) => { if (!ligne) return; if (enCours !== moi) return ligne.raccrocher(); moi.ligne = ligne; x.ciel.entendre(ligne) }
const chronometre = (moi) => { const debut = performance.now(); clearInterval(moi.horloge); moi.horloge = setInterval(() => { if (moi.vrai && surveiller(moi, (performance.now() - debut) / 1000)) return; const s = Math.floor((performance.now() - debut) / 1000), t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (t !== dit) { dit = t; direAuCoeur({ vif: true }) } }, 200) }

// L'essai s'arrête tout seul : au bout de son temps (ECHOID finit sa phrase), ou quand plus personne ne parle. Le bruit d'un salon compte comme
// une voix : dans ce cas, c'est la durée qui arrête. Quand ECHOID parle, on n'attend rien de personne : ce temps-là n'est pas du silence.
function surveiller(moi, s) {
  const son = moi.ligne?.recue(), dt = s - (moi.vu ?? s), limite = moi.essai?.secondes ?? 120; moi.vu = s
  if (son) moi.silence = (moi.entend ??= oreille())(son, dt).sonne ? 0 : (moi.silence ?? 0) + dt
  if (s >= limite && (son || s >= limite + 5)) return terminer(moi, limite >= (temps?.par_appel ?? 120) ? `C’est la fin de l’essai : ${enMinutes(limite)} par appel.` : 'C’est la fin de vos minutes d’essai du mois.'), true
  if (moi.silence >= SILENCE) return terminer(moi, 'Plus personne ne parlait : l’appel s’est arrêté, pour garder vos minutes d’essai.'), true
  if (!moi.bientot && s >= limite - BIENTOT) { moi.bientot = true; direPetit(enLigne(moi)) }
  return false
}
const enLigne = (moi) => (moi.bientot ? 'Bientôt la fin' : 'En ligne')
// Il quitte la page, ou verrouille son téléphone : l'appel s'arrête tout de suite.
for (const nom of ['visibilitychange', 'pagehide']) (nom === 'pagehide' ? window : document).addEventListener(nom, () => { if ((document.hidden || nom === 'pagehide') && enCours?.vrai && etat === 'appel') terminer(enCours, 'L’appel s’est arrêté quand vous avez quitté la page.') })

async function montrer() {
  const moi = commencer('exemple', 'Un exemple')
  try { brancher(moi, await jouerExemple({ surParole: noter(moi), surFin: () => terminer(moi) })); if (enCours === moi) chronometre(moi) } catch (erreur) { console.error(erreur); terminer(moi, 'L’exemple ne se charge pas.') }
}

async function telephoner() {
  const moi = commencer('sonne', 'Ça sonne')
  moi.vrai = true
  try {
    brancher(moi, await appeler({
      ici: () => enCours === moi,
      surEssai(q) { if (enCours === moi) moi.essai = q; else rendreLeTemps(q) },
      surDecroche() { if (enCours !== moi) return; if (document.hidden) return terminer(moi); passer('appel', 'En ligne'); chronometre(moi) },
      surParole: noter(moi),
      surGeste(geste) {
        if (enCours !== moi || !GESTES[geste]) return
        tours.push({ qui: 'geste', texte: GESTES[geste] }); clearTimeout(moi.geste); direPetit(GESTES[geste])
        moi.geste = setTimeout(() => { if (enCours === moi) direPetit(enLigne(moi)) }, 2500)
        setTimeout(x.rafraichir, 1600)                    // ce qu'il vient de noter arrive tout de suite dans l'agenda
      },
      surCoupure: () => paroles.couper(),
      surCorrection(texte) { const dernier = tours.findLast((t) => t.qui === 'echoid'); if (dernier) dernier.texte = joli(texte) },
      surFin: (cause) => terminer(moi, cause),
    }))
  } catch (erreur) {
    if (!(erreur instanceof Souci)) console.error(erreur)
    lu = null                                             // (un autre appareil a pu finir le mois : on relit ce qui reste)
    terminer(moi, erreur instanceof Souci ? erreur.message : 'ECHOID n’a pas décroché. Rappelez dans une minute.')
  }
}

export const essai = {
  nom: 'L’essayer', grand: true,
  exemples: () => [],
  occupe: () => !!enCours,
  quitter() { if (enCours) terminer(enCours); tours = []; lu = null },
  dessiner(contexte) {
    x = contexte; lireLeTemps()
    if (!boite) { boite = h('div', { id: 'paroles', 'aria-live': 'polite' }); paroles = creerParoles(boite, () => (innerWidth < 700 ? 62 : 96)); if (!salonExemple) preparer().catch(() => {}) }         // (préparé d'avance : l'appel partira plus vite)
    return {
      essentiel: { ...coeur(), toucher: appuyer }, fiche: null, titre: 'L’essayer', sous: '', entier: [boite],
      court: etat === 'repos' && !salonExemple && !finis() && 'Un vrai appel, noté dans votre agenda.',        // (la même phrase, au téléphone)
      dessous: etat === 'repos' && finis() ? [`Vos minutes d’essai reviennent le 1er ${MOIS[Number(temps.retour.slice(5, 7)) - 1]}.`, 'Vos clients, eux, peuvent toujours l’appeler.'] : etat === 'repos' ? [salonExemple ? 'Une conversation enregistrée, avec sa voix.' : 'Un vrai appel : ce qu’il réserve est noté dans votre agenda.', salonExemple ? 'Dans votre application, vous l’appelez vraiment.' : 'Parlez-lui normalement, il répond.', !salonExemple && temps && `Encore ${enMinutes(temps.reste)} d’essai ce mois-ci.`].filter(Boolean) : null,
      bas: etat === 'repos' ? [!salonExemple && !finis() && { cle: 'ecouter', signe: 'ecouter', mot: 'Écouter un exemple', faire: montrer }, tours.length > 0 && { cle: 'relire', signe: 'relire', mot: 'Relire l’appel', faire: () => x.montrerLesTours('Votre appel', tours) }].filter(Boolean) : [],
    }
  },
}
