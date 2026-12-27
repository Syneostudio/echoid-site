// Ce qu'ECHOID a fait, dit en deux lignes courtes : qui et quoi, puis quand.
import { mots, net } from './ecriture.js'
import * as T from './temps.js'
export const lireMessage = (m) => { const [, nom, telephone, texte] = m.texte.match(/^(.*?), (.*?) : ([\s\S]*)$/) ?? [, 'Un message', '', m.texte]; return { ...m, nom, telephone: /\d/.test(telephone) ? telephone : '', texte } }
export const enAttente = (tout) => tout.messages.filter((m) => !m.traite).map(lireMessage)
export const premierePhrase = (t) => t.split(/(?<=[.!?])\s/)[0].replace(/\.$/, '')
const FEMININ = /^(coupe|barbe|couleur|coloration|permanente|frange|teinture|décoloration|mise|manucure|pédicure|épilation|pose|retouche|patine|mèche|extension|consultation)/i
// « la coupe », « le balayage », « l’extension »
export const le = (p) => `${/^[éeaiouy]/i.test(p) ? 'l’' : FEMININ.test(p) ? 'la ' : 'le '}${p[0].toLowerCase()}${p.slice(1)}`
const un = (p) => `${FEMININ.test(p) ? 'une' : 'un'} ${p[0].toLowerCase()}${p.slice(1)}`, son = (p) => `${FEMININ.test(p) && !/^[éeaiouy]/i.test(p) ? 'sa' : 'son'} ${p[0].toLowerCase()}${p.slice(1)}`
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
