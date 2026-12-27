// Un mois entier, un jour par case. Sous chaque jour, un trait dit s'il est déjà bien rempli.
import { h, ico } from './elements.js'
import * as T from './temps.js'
export const moisPlus = (m, n) => { const t = Number(m.slice(0, 4)) * 12 + Number(m.slice(5)) - 1 + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}` }
export const LETTRES = { lundi: 'L', mardi: 'M', mercredi: 'M', jeudi: 'J', vendredi: 'V', samedi: 'S', dimanche: 'D' }

// dedans(jour) : est-il choisi ? bouts : [premier, dernier] quand on choisit une période
export function mois({ tout, mois: m, surMois, dedans, surJour, bouts = [], simple = false }) {
  const auj = T.dateDe(tout.maintenant), premier = `${m}-01`, vides = T.JOURS.indexOf(T.jourDe(premier)), combien = T.joursEntre(premier, `${moisPlus(m, 1)}-01`)
  const fleche = (signe, nom, n) => h('button', { type: 'button', class: 'rond', 'aria-label': nom, disabled: n < 0 && m <= auj.slice(0, 7), 'data-cle': signe, surClick: () => surMois(moisPlus(m, n)) }, ico(signe))
  return h('div', { class: `mois ${simple ? 'simple' : ''}` }, h('div', { class: 'quel-mois' }, fleche('avant', 'Le mois d’avant', -1), h('b', {}, `${T.MOIS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`), fleche('apres', 'Le mois d’après', 1)),
    h('div', { class: 'grille', role: 'group', 'aria-label': 'Les jours' }, T.JOURS.map((j) => h('small', {}, LETTRES[j])), Array.from({ length: vides }, () => h('i', {})),
      Array.from({ length: combien }, (_, i) => { const d = T.plusJours(premier, i); return h('button', { type: 'button', disabled: d < auj, 'aria-label': T.direDate(d), 'aria-pressed': String(!!dedans(d)), class: `${T.estOuvert(tout, d) ? '' : 'ferme'} ${d === auj ? 'auj' : ''} ${d === bouts[0] ? 'bout' : ''} ${d === (bouts[1] ?? bouts[0]) ? 'fin' : ''}`, 'data-cle': d, style: { '--plein': T.occupation(tout, d).toFixed(2) }, surClick: () => surJour(d) }, i + 1, h('i', {})) })))
}
