// « Dites-le à ECHOID » : comprendre une phrase du patron, sans IA et sans crédit. La règle : on relit toujours avant d'écrire, et quand on
// n'est pas sûr, on le dit. Rien n'est jamais deviné en silence.
//
//   comprendre(phrase, tout, ecran) -> { dit, geste, donnees, defaire, note, fait }     prêt : on relit « dit », puis « Oui »
//                                      { question, options: [les mêmes] }               deux façons de comprendre : on choisit
//                                      { dit, plusieurs: [{ geste, donnees, defaire }] } plusieurs gestes d'un coup
//                                      { reponse: 'phrase' }                            c'était une question
//                                      { manque: 'phrase' }                             il manque quelque chose, ou c'est impossible
//                                      { corriger, quoi, donne }                        l'écran ouvre ce rendez-vous au bon endroit : le patron y écrit la suite
//                                      null                                             pas compris
import { deNom } from './ecriture.js'
import { direCorrection, le, prestationDAvant, unePose } from './journal.js'
import { enAttente } from './journal.js'
import * as T from './temps.js'

const plat = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’ʼ`]/g, '\'').replace(/œ/g, 'oe').replace(/€/g, ' euros ').replace(/\u00a0|\u202f/g, ' ').replace(/\s+/g, ' ').trim()
const MOIS = T.MOIS.map(plat), JOURS = T.JOURS, J = JOURS.join('|'), M = MOIS.join('|')
const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1)

// ----- Les nombres écrits en lettres : « vingt-cinq euros », « une demi-heure », « deux heures » -----
const UNITES = { zero: 0, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16 }
const DIZAINES = { vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, 'quatre-vingts': 80, 'quatre-vingt': 80, 'quatre vingt': 80 }
function enChiffres(p) {
  const u = Object.keys(UNITES).sort((a, b) => b.length - a.length).join('|')
  p = p.replace(new RegExp(`\\b(${Object.keys(DIZAINES).sort((a, b) => b.length - a.length).join('|')})(?:(?:-| et |-et-| )(un|une|onze|dix-(?:sept|huit|neuf)|${u}))?\\b`, 'g'), (_, d, r) => String(DIZAINES[d] + (!r ? 0 : /^une?$/.test(r) ? 1 : r.startsWith('dix-') ? 10 + UNITES[r.slice(4)] : UNITES[r])))
  p = p.replace(new RegExp(`\\bdix-(sept|huit|neuf)\\b`, 'g'), (_, r) => String(10 + UNITES[r])).replace(new RegExp(`\\b(${u})\\b`, 'g'), (_, r) => String(UNITES[r]))
  return p.replace(/\bcent\b/g, '100').replace(/\bune? (?=(heure|minute|euro|jour|semaine|mois|rendez-vous)s?\b)/g, '1 ')
    .replace(/\bentre midi et 2\b(?! ?h)/g, 'de 12 h a 14 h').replace(new RegExp(`\\b(?:le |les )?(\\d{1,2})(?:er)?( et | ou |, ?)(?:le )?(\\d{1,2})(?:er)? (${M})\\b`, 'g'), 'le $1 $4 et le $3 $4')
    .replace(/\b(?:une )?demi[- ]heure\b/g, '30 minutes').replace(/\btrois quarts d'heure\b|\b3 quarts d'heure\b/g, '45 minutes').replace(/\bun quart d'heure\b/g, '15 minutes')
}

// ----- Les heures et les durées -----
const deux = (n) => String(n).padStart(2, '0')
const HEURE = '(?:(\\d{1,2}) ?(?:h|heures?|:) ?(\\d{2})?( et demie?| et quart| moins le quart)?|(midi|minuit)( et demie?)?)(?![a-z0-9])'
function lireHeure(m, i = 1) {
  if (!m) return null
  let h = m[i] != null ? Number(m[i]) : m[i + 3] === 'midi' ? 12 : 0, n = Number(m[i + 1] ?? 0)
  const plus = m[i + 2] ?? m[i + 4] ?? ''
  if (/demi/.test(plus)) n = 30; else if (/et quart/.test(plus)) n = 15; else if (/moins/.test(plus)) { h--; n = 45 }
  return h < 0 || h > 23 || n > 59 ? null : `${deux(h)}:${deux(n)}`
}
const chercherHeure = (p, avant) => lireHeure(p.match(new RegExp(`(?:${avant}) ?${HEURE}`)))
const premiereHeure = (p) => lireHeure(p.match(new RegExp(`(?:^|[^\\d])${HEURE}`)))
function lireDuree(p) {
  let m = p.match(/(\d{1,2}) ?(?:h|heures?)(?: ?(?:et )?(\d{2})(?! ?(?:euros|h))| (et demie?))?(?![a-z])/)
  if (m) return Number(m[1]) * 60 + (m[3] ? 30 : Number(m[2] ?? 0))
  m = p.match(/(\d{1,3}) ?(?:min|minutes?|mn)\b/)
  return m ? Number(m[1]) : null
}
const lirePrix = (p) => { const m = p.match(/(\d{1,4})(?:[.,](\d{1,2}))? ?(?:euros?|eur)\b(?: ?(\d{2})\b)?/); return m ? Number(`${m[1]}.${m[2] ?? m[3] ?? 0}`) : null }

// ----- Les jours -----
// une date écrite : « le 24 », « 24 décembre », « mardi 29 », « 24/12 », « demain », « samedi »… -> { jour, mot, fin (où elle finit dans la phrase) }
const DATE = `(?:(apres-demain|demain|aujourd'hui|ce (?:matin|midi|soir)|cet apres-midi)|(?:(?:ce |le )?(${J}) )?(?:le )?(\\d{1,2})(?:er)?(?: (${M})| ?/ ?(\\d{1,2}))(?: ?/? ?(20\\d\\d))?|(?:(?:ce |le )?(${J}) )(\\d{1,2})(?!\\d)(?! ?(?:h|heures?|:|min|euros|%))(?:er)?|\\ble (\\d{1,2})(?!\\d)(?:er)?(?! ?(?:h|heures?|:|min|euros|%))|(?:ce )?\\b(${J})( prochain| en huit| suivant)?|dans (\\d{1,2}) (jours?|semaines?))`
function lireDate(m, maintenant, i = 1) {
  if (!m) return null
  const auj = T.dateDe(maintenant), g = (n) => m[i + n]
  if (g(0)) return g(0) === 'demain' ? T.plusJours(auj, 1) : g(0) === 'apres-demain' ? T.plusJours(auj, 2) : auj
  const futur = (mo, j, a) => { const annee = Number(auj.slice(0, 4)); for (const y of a ? [Number(a)] : [annee, annee + 1]) { const d = `${y}-${deux(mo)}-${deux(j)}`; if (T.dateExiste(d) && (a || d >= auj)) return d } return null }
  if (g(2)) return futur(g(3) ? MOIS.indexOf(g(3)) + 1 : Number(g(4)), Number(g(2)), g(5))
  const seul = g(7) ?? g(8)
  if (seul) { let [a, mo] = auj.split('-').map(Number); for (let k = 0; k < 4; k++) { const d = `${a}-${deux(mo)}-${deux(Number(seul))}`; if (T.dateExiste(d) && d >= auj && (!g(6) || T.jourDe(d) === g(6))) return d; if (++mo > 12) { mo = 1; a++ } } return null }
  if (g(9)) { let d = T.plusJours(auj, 1); while (T.jourDe(d) !== g(9)) d = T.plusJours(d, 1); if (!g(10) && T.jourDe(auj) === g(9)) return auj; return / huit/.test(g(10) ?? '') ? T.plusJours(d, 7) : d }
  if (g(11)) return T.plusJours(auj, Number(g(11)) * (/semaine/.test(g(12)) ? 7 : 1))
  return null
}
const uneDate = (p, maintenant) => { const m = p.match(new RegExp(DATE)); return m ? { jour: lireDate(m, maintenant), mot: m[0], flou: / prochain/.test(m[0]) } : null }

// une période de jours entiers : « du 10 au 17 août », « la semaine prochaine », « ce week-end », « jusqu'au 4 janvier », « pendant 3 jours »
function lirePeriode(p, maintenant) {
  const auj = T.dateDe(maintenant)
  let m = p.match(new RegExp(`(?:\\b(?:du|de|depuis|a partir du?) (?:le )?|: ?|, ?|^)(\\d{1,2})(?:er)? au (${DATE})`))
  if (m) {                                                                    // « du 10 au 17 août » : le mois est dit une seule fois
    const fin = lireDate(m[2].match(new RegExp(DATE)) ?? `le ${m[2]}`.match(new RegExp(DATE)), maintenant)
    if (!fin) return null
    let debut = `${fin.slice(0, 8)}${deux(m[1])}`
    if (debut > fin || !T.dateExiste(debut)) { const [a, mo] = fin.split('-').map(Number); debut = `${mo === 1 ? a - 1 : a}-${deux(mo === 1 ? 12 : mo - 1)}-${deux(m[1])}` }
    return T.dateExiste(debut) ? { debut, fin } : null
  }
  m = p.match(new RegExp(`\\b(?:du|de) (\\d{1,2})(?:er)? au (\\d{1,2})(?:er)?(?! ?(?:h|:))`))
  if (m) { const debut = lireDate(`le ${m[1]}`.match(new RegExp(DATE)), maintenant); if (!debut) return null; let fin = `${debut.slice(0, 8)}${deux(m[2])}`; if (fin < debut) fin = lireDate(`le ${m[2]}`.match(new RegExp(DATE)), `${debut}T00:00`); return fin && T.dateExiste(fin) ? { debut, fin } : null }
  m = p.match(new RegExp(`\\b(?:du|de|entre|a partir (?:du|de)) ?(${DATE})(?:.*?) (?:au|a|et|jusqu'au|jusqu'a) (${DATE})`))
  if (m) { const debut = uneDate(m[1], maintenant)?.jour, n = debut && uneDate(m[1 + 14], `${debut}T00:00`)?.jour; return debut && n && n >= debut ? { debut, fin: n } : null }
  // « mardi et mercredi », « le 2 et le 3 janvier » : deux jours qui se suivent
  let ici = maintenant
  const dates = [...p.matchAll(new RegExp(DATE, 'g'))].map((y) => { const d = lireDate(y, y[10] && ici !== maintenant ? `${T.plusJours(ici, 1)}T00:00` : maintenant); if (d) ici = d; return d }).filter(Boolean).filter((d, i, l) => l.indexOf(d) === i)
  if (dates.length > 1 && dates[0] === auj && !/aujourd'hui|ce (?:matin|soir|midi)|cet apres/.test(p) && T.joursEntre(dates[0], dates[1]) > 1 && T.joursEntre(dates[0], dates[1]) < 7) { /* « mercredi et mardi » : un ordre inhabituel, on garde les deux */ }
  if (dates.length > 1) { const [un, ...reste] = dates; if (reste.every((d) => d < un)) dates.sort() }
  if (dates.length > 1 && / et |,/.test(p)) return dates.every((d, i) => !i || T.joursEntre(dates[i - 1], d) === 1) ? { debut: dates[0], fin: dates.at(-1) } : { separes: dates }
  if (/\b(toute )?la semaine prochaine\b/.test(p)) { let d = T.plusJours(auj, 1); while (T.jourDe(d) !== 'lundi') d = T.plusJours(d, 1); return { debut: d, fin: T.plusJours(d, 6) } }
  if (/\bcette semaine\b/.test(p)) { let d = auj; while (T.jourDe(d) !== 'dimanche') d = T.plusJours(d, 1); return { debut: auj, fin: d } }
  if (/\bce week-?end\b/.test(p)) { let d = auj; while (!['samedi', 'dimanche'].includes(T.jourDe(d))) d = T.plusJours(d, 1); return { debut: d, fin: T.jourDe(d) === 'samedi' ? T.plusJours(d, 1) : d } }
  m = p.match(new RegExp(`\\bjusqu'(?:au|a) (?:le )?(${DATE})`)) ?? p.match(new RegExp(`\\bjusqu'au (\\d{1,2})(?:er)?(?! ?(?:h|:))`))
  if (m) { const fin = lireDate((/^\d+$/.test(m[1]) ? `le ${m[1]}` : m[1]).match(new RegExp(DATE)), maintenant); const de = uneDate(p.slice(0, m.index), maintenant)?.jour ?? auj; return fin && fin >= de ? { debut: de, fin } : null }
  m = p.match(new RegExp(`\\b(\\d{1,2}) (jours?|semaines?) a partir (?:du|de) (?:le )?(${DATE}|\\d{1,2})`))
  if (m) { const de = lireDate((/^\d+$/.test(m[3]) ? `le ${m[3]}` : m[3]).match(new RegExp(DATE)), maintenant); if (de) return { debut: de, fin: T.plusJours(de, Number(m[1]) * (/semaine/.test(m[2]) ? 7 : 1) - 1) } }
  m = p.match(/\bpendant (\d{1,2}) (jours?|semaines?)\b/)
  if (m) { const de = uneDate(p, maintenant)?.jour ?? auj; return { debut: de, fin: T.plusJours(de, Number(m[1]) * (/semaine/.test(m[2]) ? 7 : 1) - 1) } }
  return null
}

// des jours de chaque semaine : « le samedi », « tous les lundis », « du mardi au vendredi »
function joursDeLaSemaine(p, large = false) {
  const m = p.match(new RegExp(`\\b(?:du|de) (${J}) (?:au|a) (${J})\\b(?! \\d)`))
  if (m) { const a = JOURS.indexOf(m[1]), b = JOURS.indexOf(m[2]); return JOURS.filter((_, i) => a <= b ? i >= a && i <= b : i >= a || i <= b) }
  if (/\btous les jours\b/.test(p)) return JOURS
  const l = [...p.matchAll(new RegExp(`\\b(le|les|chaque|tous les)( ${J.split('|').join('s?| ')}s?)((?:,| et| ou|,? le|,? les| ${J.split('|').join('s?| ')}s?)*)(?! ?\\d| prochain)`, 'g'))]
  const trouves = l.flatMap((y) => [...`${y[2]}${y[3]}`.matchAll(new RegExp(`(${J})`, 'g'))].map((z) => z[1]))
  if (trouves.length) return JOURS.filter((j) => trouves.includes(j))
  return large ? JOURS.filter((j) => new RegExp(`\\b${j}s\\b`).test(p)) : []
}

// ----- Les prestations et les clients du salon -----
const VIDES = new Set(['et', 'de', 'du', 'des', 'la', 'le', 'les', 'a', 'pour', 'avec', 'd', 'l'])
const motsDe = (t) => plat(t).split(/[^a-z0-9]+/).filter((m) => m && !VIDES.has(m)), racine = (m) => m.replace(/[sx]$/, '').replace(/e$/, '')
function trouverPrestation(p, tout) {
  const mots = motsDe(p).map(racine)
  const l = tout.prestations.map((x) => { const siens = motsDe(x.nom).map(racine); return { x, n: siens.length, la: siens.every((m) => mots.includes(m)), unMot: siens.some((m) => m.length > 4 && mots.includes(m)) } })
  const entiers = l.filter((y) => y.la).sort((a, b) => b.n - a.n), partiels = l.filter((y) => y.unMot)
  return entiers[0]?.x ?? (partiels.length === 1 ? partiels[0].x : null)                             // (« un chignon » : « Mariage et chignons », s'il n'y a qu'elle)
}
const VERBES = /^(tous|toute|chaque|pass|cout|est|sont|dur|prend|fera|va|augment|baiss|mont|descend|monte|coutera|durera|sera|seront|maintenant|desormais|commenc|demarr|a|au|en|de|par|min|minute|heure|euro|\d+|qui|ne|n|plus|moins|partir|environ|seulement|uniquement|jusqu|que|c|ca|reserv|disponib|propos|le|la|mais|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)/
// le mot collé après le nom : « la coupe homme passe à 30 » n'est pas « la coupe »
function motInconnu(p, prestation) {
  const siens = motsDe(prestation.nom).map(racine), tous = p.split(/[^a-z0-9']+/), i = tous.map((m, k) => (siens.includes(racine(m)) ? k : -1)).filter((k) => k >= 0).at(-1)
  const suivant = tous[i + 1]
  return suivant && !VIDES.has(suivant) && !VERBES.test(suivant) ? suivant : null
}
function trouverRendezVous(p, tout, passes = false) {
  const suite = tout.agenda.filter((r) => r.statut === 'confirmé' && r.fin > tout.maintenant !== passes)
  const mots = p.split(/[^a-z0-9]+/), complets = suite.filter((r) => { const n = motsDe(r.nom); return n.length && n.every((m) => mots.includes(m)) })
  if (complets.length) return complets
  return suite.filter((r) => motsDe(r.nom).some((m) => m.length > 2 && mots.includes(m)))
}
const nomPrestation = (tout, r) => tout.prestations.find((y) => y.id === r.prestation)?.nom ?? 'rendez-vous'
// le premier client qui empêche de noter « voulu » à ce moment. (deux clients peuvent se croiser pendant la pose de l'un)
const quiGene = (tout, voulu, sauf = null) => tout.agenda.filter((y) => y.statut === 'confirmé' && y.id !== sauf && T.empeche(y, voulu)).sort((a, b) => (a.debut < b.debut ? -1 : 1))[0]
const dejaPris = (pris, debut, fin) => ({ manque: T.laPose(pris) && T.laPose(pris)[0] <= debut && T.laPose(pris)[1] > debut ? `Il faut ${T.direDuree(T.minutesEntre(debut, fin))}, et la pose ${deNom(pris.nom)} finit à ${T.direHeure(T.laPose(pris)[1])}.` : pris.debut > debut ? `Il faut ${T.direDuree(T.minutesEntre(debut, fin))} : ça déborderait sur ${pris.nom}, à ${T.direHeure(pris.debut)}.` : `Cette heure est prise : ${pris.nom}, de ${T.direHeure(pris.debut)} à ${T.direHeure(pris.fin)}.` })
const direRdv = (tout, r) => `${r.nom}, ${T.direJour(r.debut, tout.maintenant)} à ${T.direHeure(r.debut)}`

// ----- Fermer -----
// ce qui est déjà fermé de bout en bout : une fermeture notée, ou un jour de repos. On ne ferme pas deux fois : « Revenir en arrière » rouvrirait la première.
function dejaFerme(tout, debut, fin) {
  const f = tout.agenda.find((r) => r.statut === 'indisponible' && r.debut <= debut && r.fin >= fin)
  if (f) return `C’est déjà fermé : ${T.direPeriode(f.debut, f.fin)}${f.note ? ` (${f.note.toLowerCase()})` : ''}.`
  const jours = Array.from({ length: Math.min(8, T.joursEntre(debut, fin) + 1) }, (_, i) => T.plusJours(T.dateDe(debut), i))
  return jours.length < 8 && !jours.some((d) => T.plages(tout, d).some(([a, b]) => a < fin && b > debut)) ? `Le salon est déjà fermé ${T.direPeriode(debut, fin)}.` : null
}
export function preparerFermeture(tout, debut, fin, note) {
  if (fin <= tout.maintenant) return { manque: 'Ce moment est déjà passé.' }
  const deja = dejaFerme(tout, debut, fin); if (deja) return { manque: deja, deja: true }
  const touches = tout.agenda.filter((r) => r.statut === 'confirmé' && r.fin > tout.maintenant && r.debut < fin && r.fin > debut)
  return {
    dit: `Fermer ${T.direPeriode(debut, fin)}.`, geste: 'fermer', donnees: { debut, fin, note }, defaire: (r) => (r.deja_note ? null : ['rouvrir', { id: r.id }]), fait: 'C’est fermé. ECHOID ne proposera plus ces heures.',
    note: !touches.length ? 'Aucun rendez-vous à déplacer.' : touches.length === 1 ? `Un rendez-vous est déjà pris : ${touches[0].nom}. Il reste dans l’agenda, à déplacer.`
      : `${touches.length} rendez-vous sont déjà pris : ${touches.slice(0, 3).map((r) => r.nom).join(', ')}${touches.length > 3 ? ` et ${touches.length - 3} de plus` : ''}. Ils restent dans l’agenda, à déplacer.`,
  }
}
const direTouches = (n) => !n ? 'Aucun rendez-vous à déplacer.' : n === 1 ? 'Un rendez-vous est déjà pris : il reste dans l’agenda, à déplacer.' : `${n} rendez-vous sont déjà pris : ils restent dans l’agenda, à déplacer.`
const PAS_LA = new RegExp(`\\bpas (?:dispo\\w*|la(?= (?:${J}|demain|aujourd|apres|avant|ce|cet|cette|de|du|le|les|la semaine|a|au|aux|entre|jusqu|pendant|pour|en|toute?|\\d)|,|$))`)
const raisonDe = (p) => /vacances|conge/.test(p) ? 'Vacances' : /formation/.test(p) ? 'Formation' : /malade/.test(p) ? 'Malade' : /medecin|dentiste|rendez-vous (?:perso|medical)/.test(p) ? 'Rendez-vous personnel' : /absent|m'absente/.test(p) || PAS_LA.test(p) ? 'Absent' : null

function unMoment(p, tout, date) {
  // la partie du jour concernée : -> [début, fin], ou tout le jour
  const jour = date.jour, heures = T.plages(tout, jour)
  if (!heures.length) return { manque: `Le salon est déjà fermé ${T.direDate(jour)}.` }
  const ouvre = heures[0][0], ferme = heures.at(-1)[1], a = (h) => `${jour}T${h}`, ouvrir = /\b(ouvr|ouvert|commence|arrive|demarre|j'attaque)/.test(p) && !/\bferm/.test(p)
  const de = chercherHeure(p, 'de|entre|a partir de|des|apres|depuis'), jusqua = chercherHeure(p, 'a|et|jusqu\'a|avant'), seule = premiereHeure(p)
  const deux2 = p.match(new RegExp(`(?:de|entre) ?${HEURE} ?(?:a|et|jusqu'a) ?${HEURE}`))
  if (deux2) { const x = lireHeure(deux2, 1), y = lireHeure(deux2, 6); return x && y && y > x ? [a(x), a(y)] : { manque: 'Ces heures ne vont pas ensemble.' } }
  if (/\b(a partir de|des|apres|depuis)\b/.test(p) && de) return [a(de), ferme > a(de) ? ferme : a('23:59')]
  if (/\b(jusqu'a|avant)\b/.test(p) && jusqua) return [ouvre < a(jusqua) ? ouvre : a('00:00'), a(jusqua)]
  if (ouvrir && seule) return a(seule) > ouvre ? [ouvre, a(seule)] : { manque: a(seule) === ouvre ? `Le salon ouvre déjà à ${T.direHeure(ouvre)}.` : `ECHOID ne sait pas encore ouvrir plus tôt un seul jour. Pour chaque semaine, dites : le ${T.jourDe(jour)} j’ouvre à ${T.direHeure(seule)}.` }
  if (seule && raisonDe(p) === 'Rendez-vous personnel') return { manque: 'Jusqu’à quelle heure ?' }
  if (seule) return a(seule) < ferme ? [a(seule), ferme] : { manque: `Le salon ferme déjà à ${T.direHeure(ferme)} ${T.direDate(jour)}.` }
  if (/\b(cet |l'|en |cette )?apres-midi\b/.test(p)) return ferme > a('12:00') ? [a('12:00'), ferme] : { manque: `Le salon est déjà fermé l’après-midi, ${T.direDate(jour)}.` }
  if (/\bmatin(ee)?\b/.test(p)) return ouvre < a('12:00') ? [ouvre, a('12:00')] : { manque: `Le salon est déjà fermé le matin, ${T.direDate(jour)}.` }
  if (/\bce midi\b|\b(a|le) midi\b/.test(p)) return [a('12:00'), a('14:00')]
  if (/\bsoir(ee)?\b/.test(p)) return ferme > a('18:00') ? [a('18:00'), ferme] : { manque: `Le salon est déjà fermé le soir, ${T.direDate(jour)}.` }
  return [a('00:00'), `${T.plusJours(jour, 1)}T00:00`]
}

// ----- Les horaires de chaque semaine -----
const direJours = (l) => l.length === 7 ? 'tous les jours' : l.length > 2 && JOURS.indexOf(l.at(-1)) - JOURS.indexOf(l[0]) === l.length - 1 ? `du ${l[0]} au ${l.at(-1)}` : `le ${l.join(', le ').replace(/, le ([^,]*)$/, ' et le $1')}`
const direPlages = (l) => l.length ? l.map(([a, b]) => `de ${T.direHeure(a)} à ${T.direHeure(b)}`).join(' et ') : 'fermé'
function semaine(tout, jours, change) {
  const avant = {}, apres = {}
  if (jours.length === 7) jours = jours.filter((j) => tout.horaires.some(([y]) => y === j))
  for (const j of jours) { avant[j] = tout.horaires.filter(([x]) => x === j).map(([, a, b]) => [a, b]); const n = change(avant[j]); if (n?.manque) return n; apres[j] = n }
  if (jours.every((j) => JSON.stringify(avant[j]) === JSON.stringify(apres[j]))) return { manque: 'C’est déjà réglé comme ça.' }
  const groupes = []
  for (const j of jours) { const g = groupes.find((y) => JSON.stringify(y.l) === JSON.stringify(apres[j])); g ? g.jours.push(j) : groupes.push({ jours: [j], l: apres[j] }) }
  return { dit: groupes.map((g) => `${maj(direJours(g.jours))} : ${direPlages(g.l)}.`).join(' '), note: 'Chaque semaine, à partir de maintenant.', geste: 'horaires', donnees: { semaine: apres }, defaire: ['horaires', { semaine: avant }], fait: 'Vos horaires sont à jour.' }
}

// ----- Ce qu'ECHOID sait déjà sur un sujet : la ligne qui partage le plus de mots avec la phrase -----
const VAGUES = new Set('salon client clientes rendez vous votre notre nous jour semaine pour dans avec plus tout tous toute toutes toujours aussi sont etre faut peut peuvent minute heure quand devant apres avant demande demander deux cinq parler moins souci note dire accepte accepter prend prendre prenons place maintenant desormais gratuit offert possible chez comme tres bien fait faire vient cela cette celui leur leurs sans chaque seulement compris'.split(' ').map(racine))
const cles = (texte) => [...new Set(motsDe(texte).map(racine).filter((m) => m.length > 3 && !VAGUES.has(m)))]
function ceQuIlSait(tout, texte) {
  const siens = cles(texte), l = (tout.salon.connaissances ?? '').split('\n').filter((y) => y.trim()).map((ligne) => ({ ligne, n: cles(ligne).filter((m) => siens.includes(m)).length })).sort((a, b) => b.n - a.n)[0]
  return l?.n ? l.ligne.trim() : null
}
const nomDe = (message) => message.nom ?? 'Sans nom'
// quelqu'un qu'on veut joindre : un client de l'agenda, ou une personne qui a laissé un message
function joindre(p, tout) {
  const mots = p.split(/[^a-z0-9]+/), un = (nom) => motsDe(nom).some((m) => m.length > 2 && mots.includes(m)), venus = trouverRendezVous(p, tout), c = venus.find((r) => r.telephone) ?? (venus.length ? null : tout.clients.find((y) => motsDe(y.nom).every((m) => mots.includes(m))) ?? tout.clients.find((y) => un(y.nom)))
  if (c) return c
  const m = tout.messages.find((y) => y.nom && y.telephone && un(y.nom))
  return m ? { nom: m.nom, telephone: m.telephone } : venus[0] ?? null          // (noté sans son numéro)
}
const sansNumero = (c) => `${c.nom} : vous n’avez pas encore son numéro.`
const direSemaine = (tout) => { const g = []; for (const j of JOURS) { const l = tout.horaires.filter(([y]) => y === j).map(([, a, b]) => [a, b]), d = g.at(-1); d && JSON.stringify(d.l) === JSON.stringify(l) ? d.jours.push(j) : g.push({ jours: [j], l }) } return g.map((y) => `${maj(direJours(y.jours))} : ${direPlages(y.l)}.`).join(' ') }

const regler = (tout, cle, valeur, dit, fait) => ({ dit, geste: 'regler', donnees: { reglages: { [cle]: valeur } }, defaire: ['regler', { reglages: { [cle]: tout.salon[cle] } }], fait })
export function retenir(tout, texte) {
  let t = maj(texte.trim()); if (!/[.!?…]$/.test(t)) t += '.'
  const avant = tout.salon.connaissances ?? ''
  if (plat(avant).includes(plat(t).slice(0, -1))) return { manque: 'ECHOID le sait déjà.' }
  const su = ceQuIlSait(tout, t)
  return { ...regler(tout, 'connaissances', `${avant}${avant ? '\n' : ''}${t}`, `ECHOID saura : « ${t} »`, 'ECHOID le sait.'), note: su ? `Il sait déjà : « ${su} » Si les deux se contredisent, corrigez l’ancienne dans « Ce qu’ECHOID sait ».` : 'Il pourra le dire à vos clients.' }
}

// ----- Répondre à une question sur l'agenda -----
function repondre(p, tout, { prestation, date, periode }) {
  const maintenant = tout.maintenant, l = trouverRendezVous(p, tout), jour = date?.jour ?? T.dateDe(maintenant), dit = T.direJour(jour, maintenant)
  const de = (r) => `${T.direHeure(r.debut)}, ${r.nom}`
  if (/\b(numero|telephone|tel|joindre|contact)\b/.test(p)) {
    const c = joindre(p, tout)
    return c?.telephone ? { reponse: `${c.nom} : ${c.telephone}.`, appeler: c.telephone } : { manque: c ? sansNumero(c) : 'Je ne trouve personne à ce nom.' }
  }
  // les messages, et ce qu'ECHOID a fait
  const questions = enAttente(tout).filter((y) => y.question), posees = questions.length === 1 ? `Une question vous attend : « ${questions[0].question} »` : `${questions.length} questions vous attendent : ${questions.slice(0, 3).map((y) => `« ${y.question} »`).join(', ')}${questions.length > 3 ? '…' : '.'}`
  if (/\bquestions?\b/.test(p)) return { reponse: questions.length ? posees : 'Aucune question ne vous attend.' }
  if (/\bmessages?\b|\b(?:qui|combien)\b.*\brappeler\b/.test(p)) {
    const attente = tout.messages.filter((y) => !y.traite && !y.question), mots = p.split(/[^a-z0-9]+/), un = tout.messages.find((y) => !y.question && motsDe(y.nom ?? '').some((m) => m.length > 2 && mots.includes(m)))
    if (un) return { reponse: un.texte }
    return { reponse: attente.length ? `${attente.length === 1 ? 'Un message vous attend' : `${attente.length} messages vous attendent`} : ${attente.slice(0, 5).map(nomDe).join(', ')}.${questions.length ? ` Et ${questions.length > 1 ? `${questions.length} questions` : 'une question'}.` : ''}` : questions.length ? posees : 'Aucun message ne vous attend.' }
  }
  if (/\bqui (?:a|m'a|t'a|nous a) (?:\w+ )?(?:appele|telephone|reserve|pris|annule)|\b(?:qu'est-ce que|qu'as|qu'a|quoi)\b.*\b(?:fait|note|pris)\b|\btu as (?:fait|note|pris)\b/.test(p)) {
    const faits = tout.faits.filter((y) => T.dateDe(y.le) === jour).map((f) => { const r = tout.agenda.find((y) => y.id === f.rendez_vous), quand = r && `${T.direJour(r.debut, maintenant)} à ${T.direHeure(r.debut)}`; return !r?.nom ? f.texte : f.type === 'rendez-vous annulé' ? `${r.nom} a annulé` : f.type === 'rendez-vous déplacé' ? `${r.nom} passe à ${quand}` : `${r.nom} vient ${quand}` })
    const tous = [...faits, ...tout.messages.filter((y) => T.dateDe(y.le) === jour).map((y) => (y.question ? `une question, « ${y.question} »` : `un message de ${nomDe(y)}`))]
    return { reponse: tous.length ? `${maj(dit)}, ECHOID a noté : ${tous.slice(0, 6).join(' ; ')}.` : `${maj(dit)}, ECHOID n’a encore rien noté.` }
  }
  if (l.length && !/\bcombien\b/.test(p)) return { reponse: l.slice(0, 3).map((r) => `${r.nom} : ${T.direJour(r.debut, maintenant)} à ${T.direHeure(r.debut)}, ${nomPrestation(tout, r).toLowerCase()}`).join('. ') + '.' }
  if (/\b(?:prochaine?|suivante?)\b/.test(p) && /\b(?:client\w*|rendez-vous|personne)\b/.test(p) && !date && !periode) {
    const r = tout.agenda.filter((y) => y.statut === 'confirmé' && y.debut > maintenant).sort((a, b) => (a.debut < b.debut ? -1 : 1))[0]
    return { reponse: r ? `${direRdv(tout, r)}, ${nomPrestation(tout, r).toLowerCase()}.` : 'Personne pour l’instant.' }
  }
  if (/\b(?:je |j')(?:vais |peux )?(fini\w*|termine\w*|arrete\w*|commence\w*|attaque\w*)\b/.test(p) && /\b(?:a quelle heure|quand)\b/.test(p)) {
    const fin = /\b(?:fini|termin|arret)/.test(p), du = T.rendezVousDu(tout, jour), r = fin ? [...du].sort((a, b) => (a.fin < b.fin ? -1 : 1)).at(-1) : du[0]
    return { reponse: r ? `${maj(dit)}, votre ${fin ? 'dernier rendez-vous finit' : 'premier rendez-vous est'} à ${T.direHeure(fin ? r.fin : r.debut)} : ${r.nom}.` : `Aucun rendez-vous ${dit}.` }
  }
  if (prestation && /\bcombien\b|\bprix\b|\btarif|\bcoute|\bduree?\b/.test(p) && !/\b(?:rendez-vous|clients?|personnes|monde)\b/.test(p)) return { reponse: `${prestation.nom} : ${prestation.prix == null ? 'pas de prix noté' : T.direPrix(prestation.prix, prestation.a_partir_de)}${prestation.duree ? `, ${T.direDuree(prestation.duree)}` : ''}${prestation.pose ? `, dont ${T.direDuree(prestation.pose)} de pose` : ''}.${prestation.reservable ? '' : ' ECHOID prend un message.'}` }
  if (/\bhoraires?\b|\bheures d'ouverture\b/.test(p)) return { reponse: direSemaine(tout) }
  if (/\badresse\b|\bou (?:est|se trouve) (?:le|mon|notre) salon\b/.test(p)) return { reponse: tout.salon.adresse ? `Votre adresse : ${tout.salon.adresse}.` : 'Vous n’avez pas encore écrit votre adresse. Elle se règle dans « Mon salon ».' }
  if (/\b(libre|place|places|trou|trous|dispo\w*|creneau\w*)\b/.test(p) || (prestation && /\b(?:quand|caler|caser|possible)\b/.test(p))) {
    if (date?.jour && !T.plages(tout, jour).length) return { reponse: `${maj(dit)}, le salon est fermé.` }
    const y = prestation?.duree ? prestation : { duree: Math.min(...tout.prestations.map((q) => q.duree ?? 999)) }
    const jours = date || periode ? (periode?.debut ? Array.from({ length: Math.min(31, T.joursEntre(periode.debut, periode.fin) + 1) }, (_, i) => T.plusJours(periode.debut, i)) : [jour]) : Array.from({ length: Math.min(60, tout.salon.jours_max) }, (_, i) => T.plusJours(maintenant, i))
    if (prestation) { const m = jours.flatMap((d) => T.creneaux(tout, y, d, null, { delai: 0 }))[0]; return { reponse: m ? `${prestation.nom} : la première place est ${T.direJour(m, maintenant)} à ${T.direHeure(m)}.` : `${prestation.nom} : aucune place sur cette période.` } }
    const d = jours.find((q) => T.journee(tout, q).some((z) => z.genre === 'libre' && z.fin > maintenant)), trous = d ? T.journee(tout, d).filter((z) => z.genre === 'libre' && z.fin > maintenant) : []
    return { reponse: d ? `${maj(T.direJour(d, maintenant))}, vous êtes libre ${trous.map((z) => `de ${T.direHeure(z.debut < maintenant ? maintenant : z.debut)} à ${T.direHeure(z.fin)}`).join(', ')}.` : `Il n’y a plus de place ${date ? dit : 'sur cette période'}.` }
  }
  if (/\b(ouvert|ouverte|ferme|fermee|ouvre)\b/.test(p) && /\b(je|on|le salon|nous)\b/.test(p)) { const l2 = T.plages(tout, jour); return { reponse: T.estOuvert(tout, jour) ? `${maj(dit)}, le salon est ouvert ${direPlages(l2)}.` : `${maj(dit)}, le salon est fermé.` } }
  if (/\bcombien\b.*\b(rendez-vous|clients?|personnes|monde|coute|prix|euros)|\bprix\b|\btarif|\bqui\b|\b(rendez-vous|clients?|journee|programme|planning|j'ai quoi)\b/.test(p)) {
    if (periode?.debut) { const n = tout.agenda.filter((r) => r.statut === 'confirmé' && T.dateDe(r.debut) >= periode.debut && T.dateDe(r.debut) <= periode.fin).length; return { reponse: `${n || 'Aucun'} rendez-vous du ${T.direDate(periode.debut)} au ${T.direDate(periode.fin)}.` } }
    const h = premiereHeure(p), du = T.rendezVousDu(tout, jour).filter((r) => jour !== T.dateDe(maintenant) || r.fin > maintenant)
    if (h) { const la = du.filter((q) => q.debut <= `${jour}T${h}` && q.fin > `${jour}T${h}`), r = la.find((q) => T.occupe(q).some(([a, b]) => a <= `${jour}T${h}` && b > `${jour}T${h}`)) ?? la[0], pose = la.find((q) => q !== r); return { reponse: r ? `${maj(dit)} à ${T.direHeure(h)} : ${r.nom}, ${nomPrestation(tout, r).toLowerCase()}${pose ? `, pendant la pose ${deNom(pose.nom)}` : ''}.` : `Personne ${dit} à ${T.direHeure(h)}.` } }
    return { reponse: du.length ? `${maj(dit)}, ${du.length} rendez-vous : ${du.slice(0, 6).map(de).join(' ; ')}${du.length > 6 ? '…' : ''}.` : `Aucun rendez-vous ${dit}.` }
  }
  const su = ceQuIlSait(tout, p); if (su) return { reponse: `ECHOID sait : « ${su} »` }
  return null
}

// ----- Corriger un rendez-vous : « le numéro d'Emma est le 06… », « Emma s'appelle Emma Leblanc », « mets une heure pour Emma », « Emma veut une coupe et barbe » -----
// Il ne manque que la bonne valeur (« change le numéro d'Emma ») : l'écran s'ouvre au bon endroit.
const AUTOUR = new Set('un une veut voudrait souhaite prefere prend prendra fait fera aura passe change changer changez modifie modifier modifiez corrige corriger corrigez rectifie remplace remplacer remplacez mets met mettez mettre est ce c s sera finalement plutot juste seulement simple en au lieu rendez vous prestation service par sa son lui il faut me compte comptez prevois prevoyez prevoir bloque garde dure durera duree doit durer jusqu rallonge rallonger allonge prolonge raccourcis raccourcir raccourci h heure heures min mn minute minutes'.split(' '))
function corriger(p, brute, tout, ecran, telephone, telBrut) {
  const verbe = /^(?:corrige|change|modifie|rectifie)[rz]?\b/.test(p), maintenant = tout.maintenant, sansTel = telBrut ? p.replace(plat(telBrut), ' ') : p, date = uneDate(sansTel, maintenant)
  if (/\b(?:annul|supprim|enlev|retir|deplac|decal|repouss|report|avanc)/.test(p) || /^(?:appel|rappel|telephon|contact|join|envo|ecri|previen|sms)/.test(p) || (ecran === 'savoir' && !verbe)) return null
  // la personne : son prochain rendez-vous (ou celui du jour dit), sinon le dernier passé
  const trouver = (t) => {
    let l = trouverRendezVous(t, tout).sort((a, b) => (a.debut < b.debut ? -1 : 1)); if (!l.length) l = trouverRendezVous(t, tout, true).sort((a, b) => (a.debut > b.debut ? -1 : 1))
    const noms = [...new Set(l.map((r) => r.nom))]; return !l.length ? null : noms.length > 1 ? { manque: `Il y en a plusieurs : ${noms.slice(0, 4).join(', ')}. Dites-moi le nom entier.` } : { r: l.find((r) => date?.jour && T.dateDe(r.debut) === date.jour) ?? l[0] }
  }
  const prete = (r, quoi, rendez_vous, dit, note) => ({ dit, note, geste: 'corriger', donnees: { id: r.id, rendez_vous }, defaire: (x) => ['corriger', { id: r.id, rendez_vous: x.avant }], fait: (x) => direCorrection(x, r.id, quoi) }), quand = (r) => `${T.direJour(r.debut, maintenant)} à ${T.direHeure(r.debut)}`

  // son nom, ou quelqu'un d'autre à sa place
  let m = brute.match(/^(.{2,60}?) (?:s['’]appelle|s['’][ée]crit|se nomme)(?: en fait| plut[oô]t| maintenant)?,? (.{2,80})$/i) ?? brute.match(/^(?:corrige|change|modifie|rectifie|remplace)[rz]? (?:le nom (?:de |d['’]))?(.{2,60}?) (?:en|par|pour) (.{2,80})$/i) ?? brute.match(/^le (?:vrai |bon )?nom (?:de |d['’])(.{2,60}?) (?:est|c['’]est|:) (.{2,80})$/i)
  if (m) {
    let nom = (telBrut ? m[2].replace(telBrut, '') : m[2]).replace(/^[«"“\s]+|[\s,:.!»"”]+$/g, ''); if (!/\p{Lu}/u.test(nom)) nom = nom.replace(/(^|[\s'’-])(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase())
    if (/^\p{L}[\p{L}'’ .-]*$/u.test(nom) && nom.split(' ').length < 6 && !/^(?:une?|des?|du|le|la|les|au|à|a|ce|cet|son|sa|demain|après-demain)\b/i.test(nom) && !trouverPrestation(plat(nom), tout)) {
      const q = trouver(plat(m[1])); if (q?.manque) return q
      if (q) {
        const { r } = q, connus = tout.clients.filter((c) => plat(c.nom) === plat(nom))
        if (nom === r.nom && (!telephone || telephone === r.telephone)) return { manque: 'C’est déjà son nom.' }
        if (/^remplac/.test(p)) { const tel = telephone ?? (connus.length === 1 ? connus[0].telephone : null); return tel ? prete(r, 'nom', { nom, telephone: tel }, `${nom} prend la place ${deNom(r.nom)}, ${quand(r)}.`, `${nomPrestation(tout, r)}. ${tel}.`) : { corriger: r.id, quoi: 'numero', donne: { nom, telephone: '' } } }
        return prete(r, 'nom', { nom, ...(telephone && { telephone }) }, `Corriger son nom : ${nom}, au lieu ${deNom(r.nom)}.`, `${maj(quand(r))}, ${nomPrestation(tout, r).toLowerCase()}.${telephone ? ` ${telephone}.` : ''}`)
      }
    }
  }
  // son numéro
  const parle = /\b(?:numero|telephone|portable|tel)\b/.test(p)
  if (parle || (telephone && !date && !premiereHeure(sansTel) && !/^(?:not|inscri|reserv|prend|met|ajout|rendez-vous)/.test(p))) {
    const q = trouver(sansTel); if (!q || q.manque) return q && (telephone || verbe) ? q : null
    if (!telephone) return verbe || /\b(?:change de|nouveau|mauvais|pas le bon) (?:numero|telephone|portable)\b|\bfaux\b/.test(p) ? { corriger: q.r.id, quoi: 'numero' } : null
    return telephone === q.r.telephone ? { manque: 'C’est déjà son numéro.' } : prete(q.r, 'numero', { telephone }, `${q.r.telephone ? 'Corriger' : 'Ajouter'} le numéro ${deNom(q.r.nom)} : ${telephone}.`, q.r.telephone ? `Au lieu du ${q.r.telephone}.` : '')
  }
  // la prestation ou la durée : seulement si la phrase ne dit rien d'autre (« Emma veut un balayage la prochaine fois » reste un mot à garder)
  const q = trouver(p); if (!q) return null
  const siens = new Set([...(q.r ? motsDe(q.r.nom) : []), ...tout.prestations.flatMap((x) => motsDe(x.nom)).map(racine)]), autres = (date?.mot ? p.replace(date.mot, ' ') : p).split(/[^a-z0-9]+/).filter((w) => w && !VIDES.has(w) && !AUTOUR.has(w) && !siens.has(w) && !siens.has(racine(w)) && !/^\d+(?:h\d*|min|mn)?$/.test(w) && w !== 'nom')
  if (autres.length || q.manque) return verbe && !autres.length ? q : null
  const { r } = q, avant = T.minutesEntre(r.debut, r.fin), plus = /\b(?:rallong|allong|prolong)/.test(p), moins = /\braccourci/.test(p), jusqua = chercherHeure(p, "jusqu'a"), ditQui = `${r.nom}, ${quand(r)}`
  let duree = jusqua ? T.minutesEntre(r.debut, `${T.dateDe(r.debut)}T${jusqua}`) : /\b(?:a|vers) \d{1,2} ?(?:h|heures?|:)/.test(p) && !plus && !moins ? null : lireDuree(p)
  if (duree && !jusqua && (plus || moins) && !/\ba \d/.test(p)) duree = avant + (plus ? duree : -duree)
  if (duree != null) {
    const fin = T.plusMinutes(r.debut, duree), pris = quiGene(tout, { ...T.poseDe(r.pose ? r : tout.prestations.find((y) => y.id === r.prestation)), debut: r.debut, fin }, r.id)
    if (duree < 5 || duree > 600) return { manque: 'La durée doit être entre 5 minutes et 10 heures.' }
    return duree === avant ? { manque: 'C’est déjà sa durée.' } : pris ? dejaPris(pris, r.debut, fin) : prete(r, 'duree', { duree }, `${ditQui} : ${T.direDuree(duree)}, au lieu de ${T.direDuree(avant)}.`, `${nomPrestation(tout, r)}, jusqu’à ${T.direHeure(fin)}.`)
  }
  if (plus || moins || /\bduree\b/.test(p)) return { corriger: r.id, quoi: 'duree' }
  const mots = motsDe(p).map(racine), l = tout.prestations.filter((x) => x.id !== r.prestation).map((x) => ({ x, siens: motsDe(x.nom).map(racine) })).filter((y) => y.siens.every((w) => mots.includes(w))).sort((a, b) => b.siens.length - a.siens.length), seule = l.length && l[1]?.siens.length !== l[0].siens.length ? l[0].x : l.length ? null : trouverPrestation(p, tout)
  if (seule && seule.id === r.prestation && !verbe) return { manque: 'C’est déjà sa prestation.' }
  if (seule && seule.id !== r.prestation) {
    const veut = seule.duree ?? avant, arrive = quiGene(tout, { ...T.poseDe(seule), debut: r.debut, fin: T.plusMinutes(r.debut, veut) }, r.id)
    return prete(r, 'prestation', { prestation: seule.id }, `${ditQui} : ${seule.nom.toLowerCase()}, au lieu de ${nomPrestation(tout, r).toLowerCase()}.`, arrive ? `${T.direDuree(T.minutesEntre(r.debut, arrive.debut))} seulement : ${arrive.nom} arrive à ${T.direHeure(arrive.debut)}.` : `${T.direDuree(veut)}, jusqu’à ${T.direHeure(T.plusMinutes(r.debut, veut))}.`)
  }
  return verbe && (!date?.jour || T.dateDe(r.debut) === date.jour) && !premiereHeure(p) && !/^change[rz]? .*rendez-vous/.test(p) ? { corriger: r.id, quoi: /\bnom\b/.test(p) ? 'nom' : /\b(?:prestation|service)\b/.test(p) || l.length ? 'prestation' : null } : null
}

// =====================================================================
const garderUnMot = (tout, r, mot) => ({ dit: `Garder ce mot pour ${direRdv(tout, r)} : « ${mot}. »`, note: 'Pour vous seul : ECHOID ne le dit jamais.', geste: 'note', donnees: { id: r.id, note: r.note ? `${r.note.replace(/\.$/, '')}. ${mot}` : mot }, defaire: ['note', { id: r.id, note: r.note }], fait: 'C’est gardé avec son rendez-vous.' })
export function comprendre(phrase, tout, ecran = 'jour') {
  const brute = phrase.replace(/\s+/g, ' ').trim().replace(/^(?:(?:bonjour|bonsoir|salut|coucou|s['’]il (?:te|vous) pla[iî]t|stp)[ ,!]+|echoid[ ,!:]+)+(?=\S+ \S+)/i, ''), p = enChiffres(plat(brute).replace(/[.!?…]+$/, '').replace(/^(?:echoid|dis|stp|s'il te plait|s'il vous plait)[ ,]+/, '').trim())
  if (p.length < 3) return null
  const maintenant = tout.maintenant, salon = tout.salon

  // 0. La politesse, et le mode d'emploi
  if (/^(?:merci|super|parfait|genial|top|cool|nickel|bravo|excellent)\b/.test(p) && p.split(' ').length < 5) return { reponse: 'Avec plaisir.' }
  if (/^(?:bonjour|bonsoir|salut|coucou|hello)\b/.test(p) && p.split(' ').length < 4) return { reponse: 'Bonjour ! Dites-moi ce que je dois changer, ou posez-moi une question.' }
  if (/^(?:aide|aidez|a l'aide|au secours|help)\b|\bque (?:peux|sais)-tu\b|\bqu'est-ce que (?:tu (?:peux|sais)|je peux|vous (?:pouvez|savez))\b|\bcomment (?:ca marche|tu marches|tu fonctionnes)\b|\bje (?:peux|dois) (?:te |vous )?(?:dire|demander) quoi\b/.test(p)) return { aide: true }

  // une note sur quelqu'un qui vient : « Note pour Emma : préfère le matin », « Ajoute une note à Camille : reflets miel »
  const pourUnClient = brute.match(/^(?:(?:ajoute|ajoutez|mets|mettez|écris|ecris|écrivez|garde|gardez) (?:une |la )?note|note|notez|une note) (?:pour|sur|à|a|chez) ([^:\d]{2,40}?) ?(?::|, | que | qu['’]) ?(.{3,})$/i)
  if (pourUnClient) {
    const siens = trouverRendezVous(plat(pourUnClient[1]), tout).sort((a, b) => (a.debut < b.debut ? -1 : 1)), aVenir = siens.filter((r) => r.fin > maintenant), [r] = aVenir.length ? aVenir : siens
    if (r && new Set(siens.map((y) => y.nom)).size === 1) return garderUnMot(tout, r, maj(pourUnClient[2].replace(/[.!]+$/, '')))
  }

  // 1. Retenir quelque chose
  let m = brute.match(/^(?:retiens|note|notez|sache|sachez|retenez|dis|dites|précise|precise|rappelle|il faut (?:savoir|dire))(?:[ -](?:leur|lui|aux clients|à tout le monde))?(?: bien)? (?:que |qu['’])(.+)$/i)
  if (m) { const r = comprendre(m[1], tout, 'autre'); return r && (r.plusieurs || r.question || (r.geste && r.geste !== 'regler')) ? r : retenir(tout, m[1]) }
  m = brute.match(/^(?:retiens|retenez) ?(?:ça|ceci|bien)? ?: ?(.+)$/i)
  if (m) return retenir(tout, m[1])

  // 2. Sa voix et sa façon de parler
  m = brute.match(/^(?:quand (?:tu|vous) décroche[sz]?|pour décrocher|(?:ta|ton|votre) (?:accueil|phrase d['’]accueil|première phrase))[ ,]*(?:dis|dites|c['’]est|devient|sera|:)?[ :]*[«"“]?\s*(.+?)\s*[»"”]?$/i)
  if (m) return /\bIA\b|intelligence artificielle/i.test(m[1]) ? regler(tout, 'accueil', m[1], `En décrochant, ECHOID dira : « ${m[1]} »`, 'Il décrochera comme ça dès le prochain appel.') : { manque: 'Cette phrase doit dire que c’est une IA : c’est la loi.' }
  // (la voix du patron : elle se prend d'une phrase ; l'enregistrer, la refaire ou l'effacer se fait à l'écran, jamais par surprise)
  if (tout.ma_voix && /\b(?:ma|notre) (?:propre )?voix\b/.test(p) && !/\b(?:entend|reconnai|compren)/.test(p)) {
    if (/\b(?:efface|supprime)/.test(p) && !(tout.ma_voix.prise || tout.ma_voix.prete)) return { manque: 'Vous n’avez pas enregistré votre voix : il n’y a rien à effacer.' }
    if (/\b(?:efface|supprime|refai|enregistre|recommence|change|copie)/.test(p) || !(tout.ma_voix.prise || tout.ma_voix.prete)) return { manque: `Ouvrez « Sa voix », puis touchez « ${tout.ma_voix.prise || tout.ma_voix.prete ? 'Refaire ou effacer votre voix' : 'Utiliser votre propre voix'} ».` }
    if (/\b(?:prends|prenez|mets|mettez|choisis|utilise|utilisez|reponds|repondez|parle|parlez|veux|prefere|passe|reprends|avec|remets)\b/.test(p)) return tout.ma_voix.prete ? regler(tout, 'voix', 'Votre voix', 'ECHOID parlera avec votre voix.', 'Sa voix : la vôtre.') : { manque: 'C’est déjà votre voix.' }
  }
  // (des clients ont les mêmes prénoms que les voix. « Prends la voix de Claire » : c'est la voix, même si une cliente s'appelle Claire. « Mets Claire » :
  // la voix, si aucune cliente ne s'appelle ainsi. « Mets Claire jeudi à 10 h » : jamais la voix. Et « une voix claire » n'est pas celle de Claire)
  const ou = (v) => p.search(new RegExp(`\\b${plat(v.nom)}\\b`)), voix = tout.voix.filter((v) => ou(v) >= 0).sort((a, b) => ou(b) - ou(a))[0], son = voix && plat(voix.nom)
  const dite = voix && new RegExp(`\\b(?:la|sa|ta) voix (?:de |d'|pour |a |(?:.* )?(?:par|pour) (?:celle (?:de |d'))?)?${son}\\b|\\b${son} (?:comme|pour) (?:la |sa |ta )?voix\\b`).test(p)
  const seule = voix && new RegExp(`^(?:prends|mets|choisis|je veux|je prefere|passe a|utilise|avec) (?:plutot )?${son}(?: (?:au telephone|a la place|plutot|maintenant|stp|svp|s'il (?:te|vous) plait))*[ .!]*$`).test(p)
  if (dite || (seule && (ecran === 'voix' || !trouverRendezVous(p, tout).length))) return salon.voix === voix.nom || (!salon.voix && voix === tout.voix[0]) ? { manque: `${voix.nom} est déjà sa voix.` } : regler(tout, 'voix', voix.nom, `ECHOID parlera avec la voix ${deNom(voix.nom)}.`, `Sa voix : ${voix.nom}.`)
  const tu = /\btuto(?:ie|yer|yez)/.test(p), vous = /\bvouvo(?:ie|yer|yez)/.test(p)
  if (tu || vous) {
    // « tutoie les enfants », « tutoie les habitués mais vouvoie les autres » : une consigne, telle quelle
    const suite = brute.replace(/[.!]+$/, '')
    if ((tu && vous) || /\b(?:tuto|vouvo)(?:ie|yer|yez) (?:que |seulement |juste |pas |plus |jamais )?(?!pas |plus |jamais |tout le monde|(?:les|mes|nos|tous les|tous mes|tes) client)[a-z']+/.test(p)) return regler(tout, 'ton', `${tout.dit.ton.replace(/\s+$/, '')} ${maj(suite)}.`, `ECHOID suivra cette consigne : « ${maj(suite)}. »`, 'Il en tiendra compte dès le prochain appel.')
    const non = /\b(?:ne|n'|pas|jamais|arrete|evite|cesse)\b.*\b(?:tuto|vouvo)/.test(p), il = tu !== non ? 'tutoie' : 'vouvoie', phrase = `Tu ${il}s tout le monde.`, avant = tout.dit.ton
    if (avant.includes(phrase)) return { manque: `Il ${il} déjà tout le monde.` }
    return regler(tout, 'ton', /Tu (?:tuto|vouvo)ies tout le monde\./.test(avant) ? avant.replace(/Tu (?:tuto|vouvo)ies tout le monde\./, phrase) : `${phrase} ${avant}`, `ECHOID ${il.replace(/e$/, 'era')} tout le monde.`, `Il ${il}, dès le prochain appel.`)
  }
  if (/^(?:parle|parlez)\b.*\b(?:fort|bas)$/.test(p)) return { manque: 'Le volume de sa voix ne se règle pas : chacun règle son téléphone.' }
  if (/^(?:ralentis|ralentissez|accelere[rz]?)\b|^(?:parle|parlez)\b.*\b(?:vite|rapidement|lentement|doucement)$/.test(p)) {
    // son allure (« Sa voix ») : posée, naturelle, vivante. D'un cran à la fois, dans le sens demandé.
    const vite = /^accelere/.test(p) || /\b(?:vite|rapidement)$/.test(p), sens = vite === /\bmoins\b/.test(p) ? -1 : 1, v = salon.expressivite, la = v == null ? 1 : v < 34 ? 0 : v > 66 ? 2 : 1, ici = la + sens
    if (ici < 0 || ici > 2) return { manque: `Il parle déjà le plus ${sens < 0 ? 'lentement' : 'vite'} possible.` }
    return regler(tout, 'expressivite', [20, null, 80][ici], `ECHOID parlera plus ${sens < 0 ? 'lentement' : 'vite'}.`, 'Il parlera comme ça dès le prochain appel.')
  }
  m = p.match(/^(?:sois|soyez|reste|parle|sonne)(?: un peu)?(?: plus| tres| encore plus)? (.+)$/)
  if (m && !/\bferm|\bouvert/.test(p)) { const suite = brute.replace(/[.!]+$/, ''); return regler(tout, 'ton', `${tout.dit.ton.replace(/\s+$/, '')} ${maj(suite)}.`, `ECHOID suivra cette consigne : « ${maj(suite)}. »`, 'Il en tiendra compte dès le prochain appel.') }

  // 3. Les messages : « c'est fait pour Nguyen », « j'ai rappelé Nguyen »
  if (/\b(c'est (?:fait|regle|bon) (?:pour|avec)|j'ai (?:rappele|appele|vu|eu))\b/.test(p)) {
    const l = tout.messages.filter((y) => !y.traite && motsDe(y.nom ?? '').some((w) => w.length > 2 && p.split(/[^a-z]+/).includes(w))), messages = l.filter((y) => !y.question), siens = messages.length ? messages : l.slice(0, 1)          // (un message d'abord ; sinon, la question qu'il a posée)
    if (siens.length === 1) { const nom = nomDe(siens[0]); return { dit: `${nom} : c’est fait.`, geste: 'message', donnees: { id: siens[0].id, fait: true }, defaire: ['message', { id: siens[0].id, fait: false }], fait: `${nom} : c’est fait.` } }
    if (!siens.length) return { manque: 'Je ne trouve pas de message à ce nom.' }
  }

  const prestation = trouverPrestation(p, tout), prix = lirePrix(p), periode = lirePeriode(p, maintenant), date = uneDate(p, maintenant), chaque = joursDeLaSemaine(p)
  const telBrut = brute.match(/(?:\+33|0)\s?[1-9](?:[\s.-]?\d{2}){4}/)?.[0], telephone = telBrut && telBrut.replace(/[^\d+]/g, '').replace(/^\+33/, '0').replace(/(\d\d)(?=\d)/g, '$1 ')

  // 3 bis. Une question : on répond, on n'écrit rien
  const question = brute.endsWith('?') || /^(?:qui|combien|quand|quel|quelle|quels|quelles|a quelle heure|est-ce|ou|suis-je|ai-je|j'ai quoi|il me reste|donne|cherche|trouve|c'est (?:combien|quoi|quand)|qu'est-ce|qu'as|il y a (?:des|une?) (?:messages?|questions?)|j'ai (?:des|une?) (?:messages?|questions?)|mes (?:messages|questions|horaires)$|mon prochain|le prochain client)\b/.test(p)
  if (question && !/\b(?:annul|deplac|decal)/.test(p)) return repondre(p, tout, { prestation, date, periode, telephone })

  // 4. Rouvrir : « finalement je suis là samedi », « annule mes vacances »
  if (/\b(rouvr|reouvr)|finalement .*\b(la|ouvert|present|travaille)\b|\bannule (?:la fermeture|mes? (?:vacances|conges?|absence)|ma formation)/.test(p)
    || (/\bje (?:serai|suis|travaille\w*)\b(?!.*\bpas\b).*/.test(p) && /\b(la|ouvert\w*|present\w*|travaille\w*)\b/.test(p) && !/\bferm|\bconge|\bvacances|\babsent|\bformation/.test(p) && date?.jour && !(chaque.length && premiereHeure(p)) && T.fermeturesDu(tout, date.jour).length > 0)) {
    const l = tout.agenda.filter((r) => r.statut === 'indisponible' && r.fin > maintenant).filter((r) => periode ? r.debut < `${T.plusJours(periode.fin, 1)}T00:00` && r.fin > `${periode.debut}T00:00` : date?.jour ? r.debut < `${T.plusJours(date.jour, 1)}T00:00` && r.fin > `${date.jour}T00:00` : raisonDe(p) ? r.note === raisonDe(p) : true)
    const options = l.map((r) => ({ dit: `Rouvrir ${T.direPeriode(r.debut, r.fin)}.`, geste: 'rouvrir', donnees: { id: r.id }, defaire: ['retablir', { id: r.id }], fait: 'C’est rouvert.', note: r.note ? `C’était noté : ${r.note}.` : '' }))
    return !l.length ? { manque: 'Je ne trouve aucune fermeture à ce moment-là.' } : l.length === 1 ? options[0] : { question: 'Laquelle ?', options }
  }

  // 5. Les rendez-vous : d'abord corriger ce qui est faux
  const correction = corriger(p, brute, tout, ecran, telephone, telBrut); if (correction) return correction
  const annule = /\b(annul|supprim|enlev|retir|decommand)/.test(p) || (/\bne (?:vien\w*|viendr\w*|pourra\w*|peut)\b.*\b(?:pas|plus)\b|\bdesist|\blapin\b/.test(p) && trouverRendezVous(p, tout).length > 0), deplace = /\b(deplac|decal|repouss|report|avanc|change[rz]? .*rendez-vous|met(?:s|tre|tez) .* a la place)/.test(p) && !/\ba l'avance\b/.test(p)
    || (/^(?:mets|mettez|passe|passez) /.test(p) && !prestation && !telephone && trouverRendezVous(p, tout).length > 0 && (!!date || !!premiereHeure(p)))
  if (annule || deplace) {
    let l = trouverRendezVous(p, tout), h = null
    if (!l.length && /\brendez-vous\b|\bcliente?\b/.test(p)) {
      h = chercherHeure(p, 'de|a') ?? premiereHeure(p)
      if (h) { const d = date?.jour ?? T.dateDe(maintenant); l = tout.agenda.filter((r) => r.statut === 'confirmé' && r.debut === `${d}T${h}`) }
      if (!l.length) return { manque: 'Je ne trouve pas ce rendez-vous. Dites-moi son nom.' }
    }
    if (l.length && annule) {
      if (l.length > 1 && date?.jour) { const du = l.filter((r) => T.dateDe(r.debut) === date.jour); if (du.length) l = du }
      const options = l.map((r) => ({ dit: `Annuler ${direRdv(tout, r)}.`, note: `${nomPrestation(tout, r)}. ECHOID ne prévient pas le client : pensez à ${r.telephone ? `l’appeler, ${r.telephone}` : 'le prévenir'}.`, geste: 'annuler', donnees: { id: r.id }, defaire: ['retablir', { id: r.id }], fait: `${r.nom} : rendez-vous annulé.` }))
      const mots = p.split(/[^a-z0-9]+/)
      if (l.length > 1 && l.length < 6 && / et |,/.test(p) && new Set(l.map((r) => r.nom)).size === l.length && l.every((r) => motsDe(r.nom).every((x) => mots.includes(x)))) return { dit: `Annuler ${l.map((r) => direRdv(tout, r)).join(' ; ')}.`, note: `ECHOID ne prévient pas les clients : pensez à les appeler. ${l.map((r) => `${r.nom}, ${r.telephone ?? 'sans numéro'}`).join(' ; ')}.`, plusieurs: options, fait: `${l.length} rendez-vous annulés.` }
      return options.length === 1 ? options[0] : { question: 'Lequel ?', options: options.slice(0, 4) }
    }
    if (l.length && deplace) {
      const suite = p.match(new RegExp(`.*\\b(?:a|au|pour|vers|sur|en)\\b(?= (?:le |ce |cet )?(?:${DATE}|${HEURE}))(.*)$`)), but = suite ? p.slice(p.search(/\b(?:a|au|pour|vers)\b/)) : p
      const j = uneDate(but, maintenant)?.jour ?? (date?.jour && !l.some((y) => T.dateDe(y.debut) === date.jour) ? date.jour : undefined), heure = premiereHeure(but), r = l.length > 1 && date?.jour && l.filter((y) => T.dateDe(y.debut) === date.jour).length === 1 ? l.find((y) => T.dateDe(y.debut) === date.jour) : l[0]
      if (l.length > 1 && r === l[0] && new Set(l.map((y) => y.nom)).size > 1) return { manque: `Il y en a plusieurs : ${l.map((y) => y.nom).join(', ')}. Dites-moi le nom entier.` }
      if (!j && !heure) return { manque: `${r.nom} : à quel jour, à quelle heure ?` }
      if (!heure) return { manque: `${r.nom}, ${T.direJour(j, maintenant)} : à quelle heure ?` }
      const debut = `${j ?? T.dateDe(r.debut)}T${heure}`, fin = T.plusMinutes(debut, T.minutesEntre(r.debut, r.fin))
      if (debut < maintenant) return { manque: 'Ce moment est déjà passé.' }
      const pris = quiGene(tout, { ...T.poseDe(r), debut, fin }, r.id)
      if (pris) return dejaPris(pris, debut, fin)
      return { dit: `Déplacer ${r.nom} : ${T.direJour(debut, maintenant)} à ${T.direHeure(debut)}, au lieu ${T.direJour(r.debut, maintenant) === 'aujourd’hui' ? 'd’aujourd’hui' : `de ${T.direJour(r.debut, maintenant)}`} à ${T.direHeure(r.debut)}.`, note: `${nomPrestation(tout, r)}, jusqu’à ${T.direHeure(fin)}.${T.creneaux(tout, { duree: T.minutesEntre(r.debut, r.fin), ...T.poseDe(r) }, debut, r.id, { delai: 0 }).length || T.plages(tout, debut).some(([a, b]) => a <= debut && b >= fin) ? '' : ' C’est en dehors de vos horaires.'}`, geste: 'deplacer', donnees: { id: r.id, debut }, defaire: ['deplacer', { id: r.id, debut: r.debut }], fait: `${r.nom} : ${T.direJour(debut, maintenant)} à ${T.direHeure(debut)}.` }
    }
    if (deplace) return { manque: /\btou(?:t|s|te|tes)\b/.test(p) ? 'Un rendez-vous à la fois : dites-moi un nom.' : 'Je ne trouve pas ce rendez-vous. Dites-moi son nom.' }
    if (/\btou[st]e?s?\b/.test(p)) return { manque: 'Un rendez-vous à la fois : dites-moi un nom. Pour bloquer la journée : « Je ferme demain ».' }
    if (!prestation) return { manque: 'Je ne trouve ni rendez-vous ni prestation à ce nom.' }
  }
  // noter : « note Dupont demain à 10 h pour une coupe, 06 39 98 12 34 »
  m = brute.match(new RegExp(`^(?:note|noter|inscris|réserve|reserve|prends|mets|ajoute|rendez-vous)\\s+(?:un\\s+rendez-vous\\s+(?:pour|à|avec|de)\\s+|rendez-vous\\s+(?:pour|à|avec|de)\\s+|pour\\s+)?((?:mme|m\\.|mr|madame|monsieur)?\\s*[\\p{Lu}][\\p{L}'’ -]*?)(?=\\s+(?:aujourd|demain|après-demain|apres-demain|ce |cet |le\\s+\\d|${J}|à\\s+\\d|a\\s+\\d|pour|dans)|,|\\s+(?:\\+33|0[1-9])|$)`, 'iu'))
  if (m && /\p{Lu}/u.test(m[1]) && (date || premiereHeure(p) || telephone) && !(prix != null && !telephone)) {
    const nom = m[1].trim(), connus = tout.clients.filter((c) => plat(c.nom) === plat(nom)), tel = telephone ?? (connus.length === 1 ? connus[0].telephone : null), sansTel = telBrut ? p.replace(plat(telBrut), ' ') : p
    const j = uneDate(sansTel, maintenant)?.jour ?? T.dateDe(maintenant), heure = premiereHeure(sansTel), duree = prestation?.duree ?? lireDuree(sansTel.replace(new RegExp(`(?:a|vers) ?${HEURE}`), ''))
    if (!heure) return { manque: `${nom} : à quelle heure ?` }
    if (!duree) return { manque: `${nom} : pour quelle prestation ?` }
    if (!tel && connus.length) return { manque: `${nom} : vous en connaissez ${connus.length}. Dites-moi aussi son numéro.` }
    const debut = `${j}T${heure}`, fin = T.plusMinutes(debut, duree), pris = quiGene(tout, { ...T.poseDe(prestation), debut, fin })
    if (debut < maintenant) return { manque: 'Ce moment est déjà passé.' }
    if (pris) return dejaPris(pris, debut, fin)
    return { dit: `Noter ${nom}, ${T.direJour(debut, maintenant)} à ${T.direHeure(debut)}, ${prestation ? prestation.nom.toLowerCase() : T.direDuree(duree)}.`, note: `Jusqu’à ${T.direHeure(fin)}. ${tel ?? 'Sans numéro'}.${T.plages(tout, debut).some(([a, b]) => a <= debut && b >= fin) ? '' : ' C’est en dehors de vos horaires.'}`, geste: 'noter', donnees: { prestation: prestation?.id ?? null, debut, nom, telephone: tel, duree: prestation ? null : duree }, defaire: (r) => ['annuler', { id: r.id }], fait: `${nom} : c’est noté${tel ? '' : ', sans numéro'}.` }
  }

  // 6. Les règles de réservation
  m = p.match(/(?:pas plus de|maximum|au plus|limite a) (\d+) rendez-vous/) ?? p.match(/(\d+) rendez-vous (?:maximum|au maximum|max|au plus)/)
  if (m) return regler(tout, 'max_par_personne', Math.max(1, Number(m[1])), `Pas plus de ${m[1]} rendez-vous à venir par personne.`, 'C’est la nouvelle règle.')
  m = p.match(/(?:au moins|minimum|pas moins de|previens|prevenir|il faut) (\d+) (minutes?|heures?|h|jours?)(?: (?:a l'avance|avant|d'avance|minimum))/) ?? p.match(/pas de rendez-vous (?:pris )?(?:a )?moins de (\d+) (minutes?|heures?|h|jours?)/)
  if (m) { const n = Number(m[1]) * (/^min/.test(m[2]) ? 1 : /^h/.test(m[2]) ? 60 : 1440); return regler(tout, 'delai_min_minutes', n, `ECHOID ne donnera plus de rendez-vous à moins de ${direDelai(n)}.`, 'C’est la nouvelle règle.') }
  m = p.match(/jusqu'a (\d+) (jours?|semaines?|mois) a l'avance/) ?? p.match(/pas (?:de rendez-vous )?(?:a )?plus de (\d+) (jours?|semaines?|mois)(?: a l'avance)?/)
  if (m) { const n = Number(m[1]) * (/^j/.test(m[2]) ? 1 : /^s/.test(m[2]) ? 7 : 30); return n < 1 || n > 730 ? { manque: 'Entre un jour et deux ans.' } : regler(tout, 'jours_max', n, `ECHOID prendra des rendez-vous jusqu’à ${n} jours à l’avance.`, 'C’est la nouvelle règle.') }

  // 7. Les prestations
  // la pose : « le balayage a 45 minutes de pose, après 1 heure ». (« Pose de vernis » est le nom d'une prestation : là, le mot ne dit rien de plus)
  if (prestation && prix == null && /\bposes?\b/.test(p) && !motsDe(prestation.nom).some((x) => /^poses?$/.test(x)) && !/\brendez-vous\b/.test(p) && (!/\bajout/.test(p) || /\bpose (?:de )?\d/.test(p))) {
    const quand = p.match(/\b(?:apres|au bout (?:de |d'))\s*(\d[^,]*)/) ?? p.match(/(\d[^,]*?) apres (?:le )?debut/), debut = quand && lireDuree(quand[1]), long = lireDuree(quand ? p.replace(quand[0], ' ') : p), { id, nom, duree } = prestation
    if (/\b(?:pas|plus|sans|aucune?|retir\w*|enlev\w*|supprim\w*|arret\w*)\b/.test(p) && !long && !debut) return prestation.pose ? { dit: `${nom} : plus de temps de pose.`, note: 'Plus personne ne pourra venir pendant ce temps-là.', geste: 'prestation', donnees: { id, prestation: unePose(prestation, 0) }, defaire: prestationDAvant(prestation, unePose(prestation, 0)), fait: `${nom} : c’est à jour.` } : { manque: 'Cette prestation n’a pas de temps de pose.' }
    const pose = long ?? prestation.pose; if (!pose) return { manque: `${nom} : combien de temps de pose ? Par exemple : 45 minutes de pose, après 1 heure.` }
    if (!duree) return { manque: `${nom} : donnez-moi d’abord sa durée.` }
    const change = { pose_apres: debut || unePose(prestation, pose).pose_apres, pose }; if (change.pose_apres < 5 || pose < 5 || change.pose_apres + pose >= duree) return { manque: `La pose doit finir avant la fin : ${le(nom)} dure ${T.direDuree(duree)} en tout.` }
    if (change.pose_apres === prestation.pose_apres && pose === prestation.pose) return { manque: 'C’est déjà réglé comme ça.' }
    return { dit: `${nom} : ${T.direDuree(pose)} de pose, ${T.direDuree(change.pose_apres)} après le début.`, note: 'Pendant la pose, une autre personne peut venir. Les rendez-vous déjà pris suivent.', geste: 'prestation', donnees: { id, prestation: change }, defaire: prestationDAvant(prestation, change), fait: `${nom} : c’est à jour.` }
  }
  if (/\b(tous (?:les|mes|nos) (?:prix|tarifs)|toutes (?:les|mes|nos) prestations|(?:les|mes|nos) (?:prix|tarifs) (?:augment|baiss|mont))/.test(p)) {
    const pour = p.match(/(\d+(?:[.,]\d+)?) ?%/), n = pour ? Number(pour[1].replace(',', '.')) : prix, sens = /\b(baiss|dimin|moins)/.test(p) ? -1 : 1, l = tout.prestations.filter((y) => y.prix != null)
    if (n == null) return { manque: 'De combien ? Par exemple : tous les prix augmentent de 2 €.' }
    const apres = l.map((y) => [y, pour ? Math.round(Number(y.prix) * (1 + sens * n / 100) * 2) / 2 : Number(y.prix) + sens * n])
    if (apres.some(([, v]) => v < 0)) return { manque: 'Un de vos prix deviendrait négatif.' }
    return { dit: `${apres.map(([y, v]) => `${y.nom} : ${T.direPrix(v)}`).join(', ')}.`, note: `${apres.length} prix changent${pour ? ', arrondis aux 50 centimes' : ''}. ECHOID les dira dès le prochain appel.`, plusieurs: apres.map(([y, v]) => ({ geste: 'prestation', donnees: { id: y.id, prestation: { prix: v } }, defaire: ['prestation', { id: y.id, prestation: { prix: y.prix } }] })), fait: 'Tous vos prix sont à jour.' }
  }
  const ajoute = /\b(ajout|nouvelle prestation|nouveau service|je propose|on propose|cree[rz]?\b|je fais (?:maintenant|desormais|aussi))/.test(p), duree = lireDuree(p)
  if (/\b(retir|enlev|supprim|arret|(?:ne |n')?(?:fais|fait|propose) plus)/.test(p)) {
    if (!prestation) return { manque: 'Je ne connais pas cette prestation.' }
    const x = motInconnu(p, prestation); if (x) return { manque: `Je ne connais pas « ${prestation.nom.toLowerCase()} ${x} ».` }
    const { id, nom, duree: d, prix: px, a_partir_de, jours, reservable } = prestation, pose = prestation.pose ? T.poseDe(prestation) : {}
    const encore = tout.agenda.filter((r) => r.statut === 'confirmé' && r.prestation === id && r.debut >= maintenant), dernier = encore.at(-1)
    if (dernier) return { manque: `${encore.length === 1 ? `${dernier.nom} a encore ce rendez-vous,` : `${encore.length} rendez-vous à venir l’utilisent encore ; le dernier, c’est`} ${T.direDate(dernier.debut)} à ${T.direHeure(dernier.debut)}. Vous pourrez la retirer après.` }
    return { dit: `Retirer « ${nom} ».`, note: 'ECHOID ne la proposera plus.', geste: 'retirer_prestation', donnees: { id }, defaire: ['prestation', { prestation: { nom, duree: d, prix: px, a_partir_de, jours, reservable, ...pose } }], fait: `« ${nom} » est retirée.` }
  }
  if (ajoute && (prix != null || duree || /\b(?:prestation|service)\b/.test(p)) && !/rendez-vous/.test(p)) {
    let nom = brute.replace(/^.*?(?:ajoute[rz]?|nouvelle prestation|nouveau service|je propose|on propose|crée[rz]?|cree[rz]?|je fais (?:maintenant|désormais|aussi))(?: aussi| maintenant| désormais)?[ :]*/i, '').replace(/^(?:une prestation|un service|la prestation)\s*[:,]?\s*/i, '').replace(/^(?:une?|le|la|les|du|des)\s+|^l['’]/i, '')
    nom = maj(nom.replace(/^[\s:«"“]+/, '').split(/\s*(?:,|:|\(|»|"|”)|\s+(?:(?:à|a) partir|(?:à|a|pour|de|en)\s+\d|qui\s+dure|\d)/i)[0].trim())
    if (!nom) return { manque: 'Quel est le nom de cette prestation ?' }
    if (tout.prestations.some((y) => plat(y.nom) === plat(nom))) return { manque: `« ${nom} » existe déjà. Dites par exemple : ${nom.toLowerCase()} passe à ${prix ?? 30} €.` }
    if (!duree) return { manque: `« ${nom} » : combien de temps${prix == null ? ', et quel prix' : ' faut-il prévoir'} ? Par exemple : ajoute ${nom.toLowerCase()}, 30 minutes, ${prix ?? 22} €.` }
    const jours = chaque.length ? chaque : null, aPartir = /a partir de/.test(p)
    return { dit: `Ajouter « ${nom} », ${T.direDuree(duree)}${prix != null ? `, ${T.direPrix(prix, aPartir)}` : ''}${jours ? `, ${direJours(jours)}` : ''}.`, note: 'ECHOID pourra la réserver tout de suite.', geste: 'prestation', donnees: { prestation: { nom, duree, prix, a_partir_de: aPartir, jours } }, defaire: (r) => ['retirer_prestation', { id: r.id }], fait: `« ${nom} » est ajoutée.` }
  }
  if (prestation && prix == null && !duree && (chaque.length || /\btous les jours\b/.test(p)) && !/\bferm|\brendez-vous\b/.test(p) && !motInconnu(p, prestation)) {
    const sauf = /\bsauf\b/.test(p) ? p.split(/\bsauf\b/)[1] : /\b(?:pas|plus|jamais|aucune?)\b/.test(p) ? p : '', exclus = JOURS.filter((j) => new RegExp(`\\b${j}s?\\b`).test(sauf))
    const jours = exclus.length ? (prestation.jours ?? JOURS.filter((j) => tout.horaires.some(([y]) => y === j))).filter((j) => !exclus.includes(j)) : chaque.length === 7 ? null : chaque
    if (jours && !jours.length) return { manque: `Il ne resterait aucun jour. Pour ne plus la proposer : retire ${prestation.nom.toLowerCase()}.` }
    if (JSON.stringify(jours) === JSON.stringify(prestation.jours)) return { manque: 'C’est déjà réglé comme ça.' }
    return { dit: `${prestation.nom} : ${jours ? `seulement ${direJours(jours)}` : 'tous les jours'}.`, note: 'ECHOID ne la proposera que ces jours-là.'.replace(jours ? '' : /ne la .*$/, jours ? '' : 'la proposera tous les jours d’ouverture.'), geste: 'prestation', donnees: { id: prestation.id, prestation: { jours } }, defaire: ['prestation', { id: prestation.id, prestation: { jours: prestation.jours } }], fait: `${prestation.nom} : c’est à jour.` }
  }
  if (prestation && prix == null && (!duree || /\b(?:apres|avant|a partir de|jusqu'a|entre) \d{1,2} ?(?:h|:)/.test(p)) && premiereHeure(p) && !date && !/\bferm|\brendez-vous\b/.test(p) && /\b(?:apres|avant|a partir|jusqu|entre|seulement|que)\b/.test(p)) return { manque: 'ECHOID ne sait pas encore réserver une prestation à certaines heures seulement.' }
  if (prestation && !/\bferm|\brendez-vous\b/.test(p) && (prix != null || duree || /passe a \d+$|\ba \d+$|: ?\d+$/.test(p))) {
    const x = motInconnu(p, prestation); if (x) return { manque: `Je ne connais pas « ${prestation.nom.toLowerCase()} ${x} ». Pour la créer : ajoute ${prestation.nom.toLowerCase()} ${x}, 30 minutes, 25 €.` }
    const nombre = prix ?? (duree ? null : Number(p.match(/(\d+)$/)?.[1])), change = {}, dits = []
    if (nombre != null) {
      const plus = /\b(augment|mont)\w* .*\bde \d/.test(p) || /\bde plus\b/.test(p), moins = /\b(baiss|dimin)\w* .*\bde \d/.test(p) || /\bde moins\b/.test(p), v = plus ? Number(prestation.prix) + nombre : moins ? Number(prestation.prix) - nombre : nombre
      if (v < 0) return { manque: 'Ce prix n’est pas possible.' }
      change.prix = v; if (/a partir de/.test(p)) change.a_partir_de = true; else if (prestation.a_partir_de && /\bprix fixe\b/.test(p)) change.a_partir_de = false
      dits.push(`${T.direPrix(v, change.a_partir_de ?? prestation.a_partir_de)}${prestation.prix != null ? ` au lieu de ${T.direPrix(prestation.prix)}` : ''}`)
    }
    if (duree > 720) return { manque: 'Cette durée est trop longue.' }
    if (duree) { change.duree = duree; dits.push(`${T.direDuree(duree)}${prestation.duree ? ` au lieu de ${T.direDuree(prestation.duree)}` : ''}`) }
    if (Object.entries(change).every(([k, v]) => Number(prestation[k]) === Number(v))) return { manque: 'C’est déjà réglé comme ça.' }
    return { dit: `${prestation.nom} : ${dits.join(', ')}.`, note: `ECHOID le dira dès le prochain appel. Les rendez-vous déjà pris ne changent pas.${change.duree && prestation.pose && prestation.pose_apres + prestation.pose >= change.duree ? ' Le temps de pose n’y tient plus : il sera retiré.' : ''}`, geste: 'prestation', donnees: { id: prestation.id, prestation: change }, defaire: prestationDAvant(prestation, change), fait: `${prestation.nom} : c’est à jour.` }
  }

  // 8. Les horaires de chaque semaine, et les fermetures
  // (« le parking est fermé le samedi » : ce n'est pas le salon qui ferme)
  const sujet = p.match(/^(?:(?:les|la|le|une|un|notre|nos|mon|ma|mes) |l')([a-z-]+)(?= )/)?.[1], tiers = sujet && !new RegExp(`^(?:salon|boutique|coiffeur|coiffeuse|patron|patronne|semaine|matin|matinee|midi|apres-midi|soir|week-?end|mois|dernier|premier|jour|veille|conges?|vacances|journee|formation|rendez-vous|${J})s?$`).test(sujet) || /^il y a /.test(p) || /^(?:la|notre) boutique (?:d'|de|a cote|voisine)/.test(p)
  const sansClient = /\b(?:plus|pas|aucun|jamais)(?: de| d'| un| un seul)? ?(?:rendez-vous|client\w*|monde)\b.*\b(?:apres|avant)\b/.test(p) && premiereHeure(p)
  if (sansClient && !date && !periode) { const avant = /\bavant\b/.test(p), h = sansClient; return semaine(tout, chaque.length ? chaque : JOURS, (l) => l.map(([a, b]) => avant ? [a < h ? h : a, b] : [a, b > h ? h : b]).filter(([a, b]) => b > a)) }
  const ferme = !tiers && /\b(absent\w*|pause|m'absente|conges?\b|vacances|repos\b|indisponible|formation|malade|ne (?:travaille|suis) pas|je (?:pars|finis|termine|m'arrete|prends)|j'arrete|dentiste|medecin|bloqu\w*|fini)\b|\b(?:ferm|bloqu)/.test(p) || !tiers && (PAS_LA.test(p) || (sansClient && !!(date || periode))), ouvre = !tiers && /\b(ouvr|ouvert|commence|arrive|demarre)/.test(p), pause = /\bpause\b/.test(p)
  const deuxHeures = p.match(new RegExp(`(?:de|entre|:|,)? ?${HEURE} ?(?:a|et|-|jusqu'a) ?${HEURE}`))
  if (!tiers && chaque.length && (ferme || ouvre || pause || deuxHeures) && !(ferme && !ouvre && /\bdu (?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) au\b/.test(p))) {
    const x = deuxHeures && lireHeure(deuxHeures, 1), y = deuxHeures && lireHeure(deuxHeures, 6), seule = premiereHeure(p)
    if (deuxHeures && !(x && y && y > x)) return { manque: 'Ces heures ne vont pas ensemble.' }
    if (deuxHeures && (pause || (ferme && !ouvre))) return semaine(tout, chaque, (l) => l.length ? l.flatMap(([a, b]) => y <= a || x >= b ? [[a, b]] : [[a, x], [y, b]].filter(([c, d]) => d > c)) : { manque: 'Le salon est déjà fermé ce jour-là.' })
    if (deuxHeures) return semaine(tout, chaque, () => [[x, y]])
    if (seule && ouvre && !/\bferm/.test(p)) return semaine(tout, chaque, (l) => !l.length ? { manque: 'Jusqu’à quelle heure ?' } : l[0][1] <= seule ? { manque: 'Le salon serait déjà fermé à cette heure-là.' } : [[seule, l[0][1]], ...l.slice(1)])
    if (seule && ferme) return semaine(tout, chaque, (l) => !l.length ? { manque: 'Le salon est déjà fermé ce jour-là.' } : seule <= l.at(-1)[0] ? { manque: 'Le salon ne serait pas encore ouvert à cette heure-là.' } : [...l.slice(0, -1), [l.at(-1)[0], seule]])
    if (ferme && /\bmatin/.test(p)) return semaine(tout, chaque, (l) => l.map(([a, b]) => [a < '12:00' ? '12:00' : a, b]).filter(([a, b]) => b > a))
    if (ferme && /\bapres-midi/.test(p)) return semaine(tout, chaque, (l) => l.map(([a, b]) => [a, b > '12:00' ? '12:00' : b]).filter(([a, b]) => b > a))
    if (ferme) return semaine(tout, chaque, () => [])
    if (ouvre) return { manque: `${maj(direJours(chaque))} : de quelle heure à quelle heure ?` }
  }
  if ((ferme || ouvre) && premiereHeure(p) && new RegExp(`\\ba (?:partir|compter) (?:de |du |d')(?:${J}|demain|\\d{1,2}(?:er)?(?! ?(?:h|:|heure))|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|la semaine)`).test(p)) return { manque: 'ECHOID ne sait pas encore changer vos horaires à partir d’une date. Dites-le le jour venu, par exemple : « Le samedi, je ferme à 17 h ».' }
  if (ouvre && !ferme && (date || periode) && !premiereHeure(p)) return { manque: 'ECHOID ne sait pas encore ouvrir un jour d’exception. Vous pouvez y noter des rendez-vous vous-même, dans « Aujourd’hui ».' }
  if ((ferme && !(ecran === 'savoir' && !date && !periode && !premiereHeure(p))) || (ouvre && date && premiereHeure(p))) {
    const note = raisonDe(p) ?? (pause ? 'Pause' : null)
    const heures = premiereHeure(p) || /\b(matin|matinee|apres-midi|soir|soiree)\b/.test(p)
    if (/\bplus (?:tot|tard)\b/.test(p) && !premiereHeure(p)) return { manque: 'À quelle heure ?' }
    // plusieurs jours, avec une heure : la même chose chaque jour
    if (periode && heures) {
      const l = (periode.separes ?? Array.from({ length: Math.min(40, T.joursEntre(periode.debut, periode.fin) + 1) }, (_, i) => T.plusJours(periode.debut, i)).filter((d) => T.plages(tout, d).length)).map((d) => unMoment(p, tout, { jour: d }))
      const rate = l.find((y) => y.manque); if (rate) return rate
      if (!l.length) return { manque: 'Le salon est déjà fermé ces jours-là.' }
      const tous = l.map(([a, b]) => preparerFermeture(tout, a, b, note)), f = tous.filter((y) => !y.deja), reste = l.filter((_, i) => !tous[i].deja)
      if (!f.length) return { manque: 'C’est déjà fermé à ces heures-là.' }
      const n = f.reduce((s, y) => s + tout.agenda.filter((r) => r.statut === 'confirmé' && r.fin > maintenant && y.donnees && r.debut < y.donnees.fin && r.fin > y.donnees.debut).length, 0)
      const passe = f.find((y) => y.manque); if (passe) return passe
      return { dit: `Fermer ${reste.slice(0, 5).map(([a, b]) => T.direPeriode(a, b)).join(' ; ')}${reste.length > 5 ? ` ; et ${reste.length - 5} jours de plus, aux mêmes heures` : ''}.`, note: direTouches(n), plusieurs: f, fait: 'C’est fermé. ECHOID ne proposera plus ces heures.' }
    }
    if (periode?.separes) {
      const tous = periode.separes.map((d) => preparerFermeture(tout, `${d}T00:00`, `${T.plusJours(d, 1)}T00:00`, note)), l = tous.filter((y) => !y.deja), reste = periode.separes.filter((_, i) => !tous[i].deja)
      if (!l.length) return tous.length === 1 ? tous[0] : { manque: 'Ces jours sont déjà fermés.' }
      const passe = l.find((y) => y.manque); if (passe) return passe
      const n = tout.agenda.filter((r) => r.statut === 'confirmé' && r.fin > maintenant && periode.separes.includes(T.dateDe(r.debut))).length
      return { dit: `Fermer ${reste.map((d) => T.direDate(d)).join(', puis ')}.`, note: direTouches(n), plusieurs: l, fait: 'C’est fermé. ECHOID ne proposera plus ces jours.' }
    }
    if (periode) return periode.debut < T.dateDe(maintenant) ? { manque: 'Ce moment est déjà passé.' } : preparerFermeture(tout, `${periode.debut}T00:00`, `${T.plusJours(periode.fin, 1)}T00:00`, note)
    const heure = premiereHeure(p) || /\b(ce soir|cet apres-midi|ce matin|ce midi)\b/.test(p)
    if (!date && !heure) return { manque: 'Quel jour ?' }
    if (date && !date.jour) return { manque: 'Cette date n’existe pas.' }
    const d = date ?? { jour: T.dateDe(maintenant) }, moment = unMoment(p, tout, d)
    if (moment.manque) return moment
    const r = preparerFermeture(tout, ...moment, note)
    // « samedi prochain » : celui qui vient, ou le suivant ? On montre les deux.
    if (d.flou && (r.geste || r.deja)) { const m2 = unMoment(p, tout, { jour: T.plusJours(d.jour, 7) }), r2 = m2.manque ? null : preparerFermeture(tout, ...m2, note); if (r2?.geste) return r.geste ? { question: 'Lequel ?', options: [r, r2] } : r2 }
    return r
  }

  if (tiers && /\bferm|\bouvert/.test(p)) return retenir(tout, brute)

  // 9. L'adresse
  m = brute.match(/^(?:notre|la|mon|l['’])\s?(?:nouvelle )?adresse(?: est| devient|,? c['’]est| :)\s*:?\s*(.+)$/i) ?? brute.match(/^(?:on a|j['’]ai|nous avons) déménagé (?:au |à )?(.+)$/i)
  if (m) return regler(tout, 'adresse', m[1].replace(/\.$/, ''), `Votre adresse : ${m[1].replace(/\.$/, '')}.`, 'ECHOID donne la nouvelle adresse.')

  m = brute.match(/^(?:(?:mon|le|notre) salon s['’]appelle|(?:change|mets|modifie) le nom du salon (?:pour|en|par|:)|(?:le|mon|notre) nom (?:du salon )?(?:est|devient|c['’]est)|(?:renomme|appelle) (?:le|mon) salon)\s*:?\s*[«"“]?\s*(.+?)\s*[»"”.]?$/i)
  if (m) return m[1] === salon.nom ? { manque: 'C’est déjà son nom.' } : { ...regler(tout, 'nom', m[1], `Votre salon s’appelle « ${m[1]} ».`, 'ECHOID décroche avec ce nom.'), note: salon.accueil?.includes(salon.nom) ? 'Pensez à changer aussi sa phrase d’accueil : elle dit l’ancien nom.' : 'ECHOID le dira en décrochant.' }
  if (/\bje (?:suis|serai|vais etre) en retard\b|\bj'ai (?:du|\d+ ?min\w* de) retard\b/.test(p)) { const r = tout.agenda.filter((y) => y.statut === 'confirmé' && y.debut > maintenant).sort((a, b) => (a.debut < b.debut ? -1 : 1))[0]; return { reponse: `ECHOID ne prévient pas encore vos clients.${r ? ` Le prochain : ${direRdv(tout, r)}${r.telephone ? `, ${r.telephone}` : ''}.` : ''}`, appeler: r?.telephone } }
  if (/^rappelle[ -]moi\b/.test(p)) return { manque: 'ECHOID ne garde pas encore de rappels pour vous.' }
  if (/^(?:appel|rappel|telephon|contact|join|envo|ecri|previen|preveni|sms)/.test(p)) { const c = joindre(p, tout), dit = /\bsms\b|\bmessage|\btexto|\bmail|^(?:envo|ecri)/.test(p) ? 'ECHOID n’envoie pas encore de SMS.' : 'ECHOID n’appelle pas encore vos clients lui-même.'; return c?.telephone ? { reponse: `${dit} ${c.nom} : ${c.telephone}.`, appeler: c.telephone } : { manque: c ? `${dit} ${sansNumero(c)}` : dit } }

  // un mot sur quelqu'un qui vient : « Sophie Dubois arrive en retard », « Karim a la peau sensible »
  const siens = ecran === 'savoir' || tiers ? [] : trouverRendezVous(p, tout).sort((a, b) => (a.debut < b.debut ? -1 : 1))
  if (siens.length && new Set(siens.map((r) => r.nom)).size === 1 && p.split(' ').length > 2 && !/^(?:chang|modifi|liber|trouv|cherch|montr|affich|ouvr|ferm|met|fais|faites|donn|va|ajout|not)/.test(p) && brute.length < 200) {
    const [r] = siens, mot = maj(brute.replace(/[.!]+$/, ''))
    return garderUnMot(tout, r, mot)
  }

  // 10. Une phrase qui explique quelque chose : à retenir, si le patron est d'accord
  const verbe = (!tiers && /\bferm/.test(p) && ecran !== 'savoir') || /\b(annul|deplac|decal|rouvr|augment|baiss|supprim|enlev|retir|ajout|appel|envo|met[sz]?\b|change)/.test(p)
  if (!verbe && (ecran === 'savoir' || ((!date || chaque.length || tiers) && (!premiereHeure(p) || tiers) && (p.split(' ').length >= 4 && /\b(est|sont|a|ont|faut|peut|peuvent|accept\w*|avons|avez|prenons|prend|prends|prennent|fait|font|vend\w*|offr\w*|offert\w*|coiff\w*|gratuite?s?|possibles?|interdite?s?|propos\w*)\b/.test(p) && !/^(?:est-ce|combien|quel|qui|quand|comment|pourquoi)/.test(p) && !brute.endsWith('?'))))) return retenir(tout, brute)
  return null
}

export const direDelai = (n) => n === 0 ? 'aucun délai' : n < 60 ? `${n} minutes` : n < 1440 ? `${n / 60} heure${n >= 120 ? 's' : ''}`.replace('.', ',') : `${n / 1440} jour${n >= 2880 ? 's' : ''}`.replace('.', ',')
