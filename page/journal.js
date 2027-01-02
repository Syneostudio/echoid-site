// Ce qu'ECHOID a fait, dit en deux lignes courtes : qui et quoi, puis quand.
import { deNom, mots, net } from './ecriture.js'
import * as T from './temps.js'
export const lireMessage = (m) => ({ ...m, nom: m.nom ?? 'Sans nom', telephone: /\d/.test(m.telephone ?? '') ? m.telephone : '', texte: m.message ?? m.texte })
// ce qui attend le patron : les messages, et les questions dont ECHOID n'avait pas la réponse. Une question posée par plusieurs personnes n'y est
// qu'une fois : « gens » dit qui, la dernière venue d'abord. (son numéro est celui de la première : il ne change pas quand quelqu'un s'ajoute)
export function enAttente(tout) {
  const l = []; for (const m of tout.messages) { if (m.traite) continue; const la = m.question && l.find((y) => y.question === m.question); if (la) { la.gens.push(m); la.id = m.id } else l.push({ ...lireMessage(m), gens: [m] }) } return l
}
export const titreDAttente = (l) => (!l.some((y) => y.question) ? 'À rappeler' : l.every((y) => y.question) ? 'On vous demande' : 'Ce qui vous attend')
// qui a posé cette question, en quelques mots
export function quiDemande(q) { const noms = [...new Set(q.gens.map((y) => y.nom).filter(Boolean))], n = q.gens.length; return !noms.length ? (n > 1 ? `${n} personnes` : 'ECHOID n’avait pas la réponse') : n === 1 ? noms[0] : n === 2 && noms.length === 2 ? `${noms[0]} et ${noms[1]}` : `${noms[0]} et ${n > 2 ? `${n - 1} autres` : 'une autre personne'}` }
export const premierePhrase = (t) => t.split(/(?<=[.!?])\s/)[0].replace(/\.$/, '')
const FEMININ = /^(coupe|barbe|couleur|coloration|permanente|frange|teinture|décoloration|mise|manucure|pédicure|épilation|pose|retouche|patine|mèche|extension|consultation)/i
// « la coupe », « le balayage », « l’extension »
export const le = (p) => `${/^[éeaiouy]/i.test(p) ? 'l’' : FEMININ.test(p) ? 'la ' : 'le '}${p[0].toLowerCase()}${p.slice(1)}`
const un = (p) => `${FEMININ.test(p) ? 'une' : 'un'} ${p[0].toLowerCase()}${p.slice(1)}`, son = (p) => `${FEMININ.test(p) && !/^[éeaiouy]/i.test(p) ? 'sa' : 'son'} ${p[0].toLowerCase()}${p.slice(1)}`
// ce qui vient d'être corrigé dans un rendez-vous, une fois que l'agenda l'a fait (« x » est sa réponse)
export function direCorrection(x, id, quoi) {
  const r = x.tout.agenda.find((y) => y.id === id), duree = T.direDuree(T.minutesEntre(r.debut, r.fin)), n = (x.autres ?? 0) + (r.fin > x.tout.maintenant ? 1 : 0), partout = !x.autres ? '' : n > 1 ? `, sur ses ${n} rendez-vous à venir` : ', sur son rendez-vous à venir aussi'
  if (quoi === 'duree') return `${r.nom} : ${duree}, jusqu’à ${T.direHeure(r.fin)}.`
  if (quoi === 'prestation') { const p = x.tout.prestations.find((y) => y.id === r.prestation)?.nom ?? 'sans prestation'; return `${r.nom} : ${p[0].toLowerCase()}${p.slice(1)}, ${duree}${x.arrive ? ` seulement. ${x.arrive.nom} arrive à ${T.direHeure(x.arrive.debut)}` : ''}.` }
  return x.a_la_place_de ? `${r.nom} prend la place ${deNom(x.a_la_place_de)}${x.restent ? ', pour ce rendez-vous seulement' : ''}.` : quoi === 'numero' ? `${r.nom} : ${r.telephone ?? 'sans numéro'}${partout}.` : `${r.nom} : c’est corrigé${partout}.`
}
// de quoi revenir en arrière quand une prestation change. (une durée devenue trop courte emporte la pose : le retour la rend)
export const prestationDAvant = (p, change) => ['prestation', { id: p.id, prestation: { ...Object.fromEntries(Object.keys(change).map((k) => [k, p[k] ?? null])), ...('duree' in change && p.pose ? T.poseDe(p) : {}) } }]
// où commence la pose quand le patron n'a encore rien choisi : au milieu, au quart d'heure rond
export function unePose(p, pose) {
  if (!pose) return { pose_apres: null, pose: null }
  const milieu = (p.duree - pose) / 2, rond = Math.round(milieu / 15) * 15
  return { pose_apres: p.pose_apres ?? (rond && rond + pose < p.duree ? rond : Math.max(5, Math.round(milieu / 5) * 5)), pose }
}
// tous les moments cités dans une ligne du journal
export function moments(texte, depuis) { return [...texte.matchAll(/(\d{1,2})(?:er)? ([a-zûé]+) à (\d{1,2}) h(?: (\d\d))?/g)].map((l) => T.momentEcrit(l[0], depuis)).filter(Boolean) }
// (un appel qui n'a donné ni rendez-vous ni message a sa ligne aussi : on la touche pour le relire)
const dernierDAbord = (l) => l.sort((a, b) => (a.le < b.le ? 1 : a.le > b.le ? -1 : 0))
export const faitsRecents = (e) => dernierDAbord([...e.tout.faits, ...(e.appels ?? [])].filter((y) => T.joursEntre(y.le, e.tout.maintenant) <= 1))
// (quand la place manque, un appel sans suite laisse la sienne à un rendez-vous)
export const lesPlusUtiles = (l, n) => dernierDAbord([...l.filter((y) => !y.appel), ...l.filter((y) => y.appel)].slice(0, n))
export function direFait(tout, f) {
  if (f.appel) { const { titre, secondes: s } = f.appel, long = s < 60 ? `${s} secondes` : T.direDuree(Math.round(s / 60)); return titre ? [net(titre), net(`Un appel de ${long}`)] : ['Un appel', net(`Sans rendez-vous, ${long}`)] }
  const r = tout.agenda.find((y) => y.id === f.rendez_vous), p = tout.prestations.find((y) => y.id === r?.prestation)?.nom, m = moments(f.texte, f.le), auj = tout.maintenant
  if (!r?.nom || !m.length) return [net(f.texte.split(',')[0]), net(f.texte.split(',').slice(1).join(',').trim())]
  const le = (x) => (T.joursEntre(auj, x) === 0 ? '' : `${T.direJour(x, auj)} `), fin = m.at(-1), a = (x) => `${le(x)}à ${T.direHeure(x)}`
  const [l1, l2] = { 'rendez-vous pris': [`${r.nom} a réservé ${p ? un(p) : 'un rendez-vous'}`, a(fin)], 'rendez-vous annulé': [`${r.nom} a annulé ${p ? son(p) : 'son rendez-vous'}`, le(fin) ? a(fin) : `de ${T.direHeure(fin)}`],
    'rendez-vous déplacé': [`${r.nom} a décalé ${p ? son(p) : 'son rendez-vous'}`, m.length > 1 && T.dateDe(m[0]) === T.dateDe(fin) ? `${le(fin)}de ${T.direHeure(m[0])} à ${T.direHeure(fin)}` : a(fin)] }[f.type] ?? [f.texte, '']
  return [net(l1), mots(net(l2))]
}
