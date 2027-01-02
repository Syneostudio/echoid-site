// Les jours et les heures, dits en français. Partout ici, un moment s'écrit comme dans l'agenda : « 2026-12-24T09:30 », à l'heure du salon.
export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const N = '\u00a0'                                        // une espace qui ne se coupe pas : « 9 h 30 » reste sur une ligne

const enMs = (m) => Date.parse(`${m.length === 10 ? `${m}T00:00` : m}:00Z`), enMoment = (ms) => new Date(ms).toISOString().slice(0, 16)
export const dateDe = (m) => m.slice(0, 10), heureDe = (m) => m.slice(11, 16)
export const plusMinutes = (m, n) => enMoment(enMs(m) + n * 60_000)
export const plusJours = (m, n) => plusMinutes(dateDe(m), n * 1440).slice(0, 10)
export const minutesEntre = (a, b) => (enMs(b) - enMs(a)) / 60_000
export const joursEntre = (a, b) => Math.round(minutesEntre(dateDe(a), dateDe(b)) / 1440)
export const jourDe = (m) => JOURS[(new Date(enMs(dateDe(m))).getUTCDay() + 6) % 7]
export const dateExiste = (d) => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(enMs(d)) && enMoment(enMs(d)).startsWith(d)

export const direHeure = (h) => { const [a, b] = h.slice(-5).split(':'); return `${Number(a)}${N}h${b === '00' ? '' : `${N}${b}`}` }
export const direDuree = (n) => n < 60 ? `${n}${N}min` : `${Math.floor(n / 60)}${N}h${n % 60 ? `${N}${String(n % 60).padStart(2, '0')}` : ''}`
export const direDate = (m, { annee = false, jour = true } = {}) => {
  const [a, mo, j] = dateDe(m).split('-').map(Number)
  return `${jour ? `${jourDe(m)} ` : ''}${j === 1 ? '1er' : j}${N}${MOIS[mo - 1]}${annee ? ` ${a}` : ''}`
}
// « aujourd'hui », « demain », « vendredi », ou « vendredi 8 janvier » quand c'est plus loin
export function direJour(m, maintenant) {
  const n = joursEntre(maintenant, m)
  return n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n === -1 ? 'hier' : n > 1 && n < 7 ? jourDe(m) : direDate(m, { annee: dateDe(m).slice(0, 4) !== maintenant.slice(0, 4) && n > 300 })
}
export function dansCombien(m, maintenant) {
  const n = Math.round(minutesEntre(maintenant, m))
  return n <= 0 ? 'maintenant' : n === 1 ? 'dans une minute' : n < 60 ? `dans ${n} minutes` : `dans ${direDuree(n)}`
}
export function ilYA(m, maintenant) {
  const n = Math.round(minutesEntre(m, maintenant))
  return n < 1 ? 'à l’instant' : n < 60 ? `il y a ${n}${N}min` : joursEntre(m, maintenant) === 0 ? direHeure(m) : joursEntre(m, maintenant) === 1 ? `hier, ${direHeure(m)}` : direDate(m, { jour: false })
}
// « Coupe, mercredi 30 décembre à 11 h 30, Le Goff », écrit par l'agenda le 23 décembre -> le moment dont il parle (le dernier cité, et toujours après « depuis »)
export function momentEcrit(texte, depuis) {
  const l = [...texte.matchAll(/(\d{1,2})(?:er)? ([a-zûé]+) à (\d{1,2}) h(?: (\d\d))?/g)].at(-1), mois = MOIS.indexOf(l?.[2]), deux = (n) => String(n).padStart(2, '0')
  if (mois < 0) return null
  const [an, ecrit] = [Number(depuis.slice(0, 4)), `${deux(mois + 1)}-${deux(l[1])}T${deux(l[3])}:${l[4] ?? '00'}`]
  return `${ecrit.slice(0, 5) < depuis.slice(5, 10) ? an + 1 : an}-${ecrit}`
}
// « du 24 décembre au 2 janvier », « samedi 26 décembre, de 12 h à 18 h », « samedi 26 décembre »
export function direPeriode(debut, fin) {
  const nuit = heureDe(debut) === '00:00' && heureDe(fin) === '00:00'
  if (nuit) { const dernier = plusJours(fin, -1); return dernier === dateDe(debut) ? direDate(debut) : `du ${direDate(debut)} au ${direDate(dernier)}` }
  if (dateDe(debut) === dateDe(fin)) return `${direDate(debut)}, de ${direHeure(debut)} à ${direHeure(fin)}`
  return `du ${direDate(debut)} à ${direHeure(debut)} au ${direDate(fin)} à ${direHeure(fin)}`
}
export const direPrix = (p, aPartirDe) => p == null ? '' : `${aPartirDe ? 'à partir de ' : ''}${Number(p).toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(Number(p)) ? 0 : 2 })}${N}€`

// ----- La pose -----
// Pendant qu'une couleur agit, le patron a les mains libres : un autre client peut venir. Les mêmes règles que « temps_occupe » et « empeche » dans l'agenda.
// « r » est un rendez-vous, ou ce qu'on voudrait noter : { debut, fin, pose_apres, pose }.
export const poseDe = (x) => ({ pose_apres: x?.pose_apres ?? null, pose: x?.pose ?? null })
export const laPose = (r) => (r.pose_apres > 0 && r.pose > 0 && r.pose_apres + r.pose < minutesEntre(r.debut, r.fin) ? [plusMinutes(r.debut, r.pose_apres), plusMinutes(r.debut, r.pose_apres + r.pose)] : null)
export const occupe = (r) => { const p = laPose(r); return p ? [[r.debut, p[0]], [p[1], r.fin]] : [[r.debut, r.fin]] }
export const direLaPose = (r) => { const p = laPose(r); return p ? `pose de ${direHeure(p[0])} à ${direHeure(p[1])}` : '' }
// (une fermeture empêche toujours, même pendant la pose)
export const empeche = (la, voulu) => la.statut !== 'annulé' && la.debut < voulu.fin && la.fin > voulu.debut && (la.statut === 'indisponible' || occupe(la).some(([a, b]) => occupe(voulu).some(([c, d]) => a < d && b > c)))

// ----- La journée du salon -----
export const plages = (tout, jour) => tout.horaires.filter(([j]) => j === jourDe(jour)).map(([, a, b]) => [`${dateDe(jour)}T${a}`, `${dateDe(jour)}T${b}`])
const vivants = (tout, statut, de, a) => tout.agenda.filter((r) => r.statut === statut && r.debut < a && r.fin > de)
export const rendezVousDu = (tout, jour) => tout.agenda.filter((r) => r.statut === 'confirmé' && dateDe(r.debut) === dateDe(jour))
export const fermeturesDu = (tout, jour) => vivants(tout, 'indisponible', `${dateDe(jour)}T00:00`, `${plusJours(jour, 1)}T00:00`)
// un rendez-vous pris sur une heure que le patron a fermée depuis
export const aDeplacer = (tout, r) => r.statut === 'confirmé' && tout.agenda.some((f) => f.statut === 'indisponible' && f.debut < r.fin && f.fin > r.debut)
export const estOuvert = (tout, jour) => plages(tout, jour).some(([a, b]) => !tout.agenda.some((f) => f.statut === 'indisponible' && f.debut <= a && f.fin >= b))

// une absence à montrer dans la journée : elle tombe sur les heures d'ouverture. (un jour fermé en entier n'en montre pas, sauf si des clients y sont encore attendus)
export function absencesDu(tout, jour) {
  const p = plages(tout, jour); if (!p.length || (!estOuvert(tout, jour) && !rendezVousDu(tout, jour).length)) return []
  const [a, b] = [p[0][0], p.at(-1)[1]]
  return fermeturesDu(tout, jour).filter((f) => p.some(([c, d]) => f.debut < d && f.fin > c)).map((f) => ({ id: f.id, absence: true, note: f.note, debut: f.debut < a ? a : f.debut, fin: f.fin > b ? b : f.fin })).sort((x, y) => (x.debut < y.debut ? -1 : 1))
}

// les heures où le salon est vraiment ouvert ce jour-là, une fois les fermetures retirées
export const ouvertures = (tout, jour) => plages(tout, jour).flatMap((p) => fermeturesDu(tout, jour).reduce((l, f) => l.flatMap(([a, b]) => f.fin <= a || f.debut >= b ? [[a, b]] : [[a, f.debut], [f.fin, b]].filter(([c, d]) => d > c)), [p]))

// quelle part de la journée est déjà prise (0 : rien, 1 : complet). Deux clients au même moment ne comptent qu'une fois.
const minutes = (l) => { let s = 0, ici = ''; for (const [a, b] of [...l].sort((x, y) => (x[0] < y[0] ? -1 : 1))) { if (b > ici) { s += minutesEntre(a > ici ? a : ici, b); ici = b } } return s }
export const occupation = (tout, jour) => { const ouvert = minutes(ouvertures(tout, jour)); return ouvert ? Math.min(1, minutes(rendezVousDu(tout, jour).map((r) => [r.debut, r.fin])) / ouvert) : 0 }

// rendez-vous, fermetures et trous, dans l'ordre. Un trou de moins de dix minutes n'en est pas un.
export function journee(tout, jour) {
  const lignes = rendezVousDu(tout, jour).map((r) => ({ genre: 'rendez-vous', ...r, aDeplacer: aDeplacer(tout, r) }))
  for (const [ouvre, ferme] of plages(tout, jour)) {
    let ici = ouvre
    const pris = [...rendezVousDu(tout, jour), ...fermeturesDu(tout, jour)].filter((r) => r.debut < ferme && r.fin > ouvre).sort((a, b) => a.debut < b.debut ? -1 : 1)
    for (const r of [...pris, { debut: ferme, fin: ferme }]) {
      if (minutesEntre(ici, r.debut) >= 10) lignes.push({ genre: 'libre', debut: ici, fin: r.debut })
      if (r.statut === 'indisponible') lignes.push({ genre: 'fermé', id: r.id, note: r.note, debut: r.debut < ouvre ? ouvre : r.debut, fin: r.fin > ferme ? ferme : r.fin })
      if (r.fin > ici) ici = r.fin
    }
  }
  return lignes.sort((a, b) => a.debut < b.debut ? -1 : a.debut > b.debut ? 1 : a.genre === 'fermé' ? -1 : 1)
}

// Où peut-on mettre cette prestation ce jour-là ? Les mêmes règles que « creneaux_libres » dans l'agenda, qui reste le seul juge.
export function creneaux(tout, { duree, jours = null, pose_apres = null, pose = null }, jour, sauf = null, { delai = tout.salon.delai_min_minutes } = {}) {
  const tot = plusMinutes(tout.maintenant, delai)
  if (!duree || (jours && !jours.includes(jourDe(jour))) || joursEntre(tout.maintenant, jour) > tout.salon.jours_max) return []
  const pris = tout.agenda.filter((r) => r.statut !== 'annulé' && r.id !== sauf), places = []
  for (const [ouvre, ferme] of plages(tout, jour)) {
    for (let d = ouvre; plusMinutes(d, duree) <= ferme; d = plusMinutes(d, tout.salon.pas_minutes)) {
      const f = plusMinutes(d, duree)
      if (d >= tot && !pris.some((r) => empeche(r, { debut: d, fin: f, pose_apres, pose }))) places.push(d)
    }
  }
  return places
}
