// « Ce qu'ECHOID sait » : tout ce qu'il peut dire aux clients, en plus des horaires, des prix et de l'adresse. Une phrase, une ligne.
import { action, champ, groupe, h, ico, joli, mot, plein } from './elements.js'

// Ce que les clients demandent souvent : on ne propose que ce qui n'est pas encore écrit.
const IDEES = [
  [/paie|paye|carte|esp[eè]ces|ch[eè]que/i, 'Comment payer', 'Paiement : '], [/parking|garer|stationn/i, 'Où se garer', 'Parking : '], [/retard/i, 'Les retards', 'Retard : '],
  [/annul/i, 'Les annulations', 'Annulation : '], [/sans rendez-vous/i, 'Venir sans rendez-vous', 'Sans rendez-vous : '], [/cadeau/i, 'Les cartes cadeaux', 'Cartes cadeaux : '],
  [/fauteuil roulant|accessib|marche|handicap/i, 'L’accès en fauteuil roulant', 'Accès en fauteuil roulant : ', 'Fauteuil roulant'], [/enfant|b[ée]b[ée]/i, 'Les enfants', 'Enfants : '], [/allerg/i, 'Les allergies', 'Allergies : '],
  [/chien|animal|animaux/i, 'Les animaux', 'Animaux : '], [/wi-?fi/i, 'Le wifi', 'Wifi : '], [/shampoing/i, 'Le shampoing', 'Shampoing : '], [/produit|marque/i, 'Vos produits', 'Produits : '], [/domicile/i, 'Le travail à domicile', 'À domicile : '],
]

const couper = (t) => (t ?? '').split('\n').map((l) => l.trim()).filter(Boolean)
const partager = (l) => { const q = l.match(/^(.{3,300}?\?)\s+(\S[\s\S]*)$/); if (q) return [joli(q[1]), joli(q[2])]; const [, titre, suite] = l.match(/^([^:.!?]{2,34}?)\s*:\s+([\s\S]+)$/) ?? [, '', l]; return [joli(titre), joli(suite[0].toUpperCase() + suite.slice(1))] }
const utile = (l) => l && !/^[^:]{2,34}:$/.test(l)                             // (« Wifi : » tout seul n'apprend rien)

export const savoir = {
  nom: 'Ce qu’il sait', signe: 'savoir',
  exemples: () => ['Retiens que le café est offert', 'On accepte les chèques-cadeaux', 'Il n’y a pas de wifi'],

  dessiner(x) {
    const { tout, ui, faire, redessiner } = x, texte = tout.salon.connaissances ?? '', lignes = couper(texte)
    // (chaque changement part de ce qui est noté à cet instant : corriger une phrase puis en ajouter une aussitôt garde les deux. Et la phrase
    // qu'on a ouverte entre-temps reste ouverte.)
    const garder = (changer, dit) => { const la = ui.ouvert; let avant; return faire('regler', () => { avant = x.tout.salon.connaissances; return { reglages: { connaissances: changer(couper(avant)).join('\n') } } }, { dit, defaire: () => ['regler', { reglages: { connaissances: avant } }], ensuite: () => { if (ui.ouvert === la) ui.ouvert = null } }) }
    const oublier = (l) => garder((y) => y.filter((z, i) => i !== y.indexOf(l)), 'C’est oublié.'), corriger = (l, v) => garder((y) => (y.includes(l) ? y.with(y.indexOf(l), v) : [...y, v]), 'ECHOID le sait.'), apprendre = (v) => garder((y) => [...y, v], 'ECHOID le sait.')
    const idees = IDEES.filter(([m]) => !m.test(texte)).slice(0, 8), idee = IDEES.find(([, nom]) => nom === ui.ouvert), ouverte = typeof ui.ouvert === 'number' ? lignes[ui.ouvert] : null
    if (ouverte == null && !idee) ui.ouvert = null
    const ouvrir = (quoi) => { ui.ouvert = ui.ouvert === quoi ? null : quoi; redessiner(); const e = document.querySelector('#page .fiche .champ'); e?.focus({ preventScroll: true }); e?.setSelectionRange(e.value.length, e.value.length) }
    // (sortir du champ note ce qu'on a écrit : cette touche le fait, et le dit)
    const noter = (quoi) => plein('Noter', () => { const e = document.querySelector('#page .fiche .champ'); if (e && !utile(e.value.trim())) { e.focus(); return x.dire('Écrivez d’abord ce qu’il doit répondre.', null, true) } if (ui.ouvert === quoi) { ui.ouvert = null; redessiner() } }, { signe: 'fait' })
    const ajout = champ({ nom: 'Une chose de plus', valeur: '', indication: 'Le café est offert, par exemple', lignes: 2, max: 600, cle: 'ajout', surFin: (v) => { if (utile(v)) apprendre(v) } })

    return {
      essentiel: ouverte != null ? { petit: 'Il le sait', geant: partager(ouverte)[0].replace(/^.*\?$/, '') || `N°\u00a0${ui.ouvert + 1}`, quoi: `Chose ${ui.ouvert + 1} sur ${lignes.length}` } : idee ? { petit: ['Vos clients demandent souvent', 'Souvent demandé', 'On demande'], ras: true, geant: idee[2].replace(/\s*:\s*$/, ''), court: idee[3], quoi: ['Il ne sait pas encore quoi répondre.', 'Il ne sait pas encore'] }
        : { petit: 'ECHOID sait', geant: String(lignes.length), qui: lignes.length > 1 ? 'choses, avec vos mots' : 'chose, avec vos mots' },
      titre: 'Ce qu’il sait', sous: 'Ce qu’ECHOID peut dire à vos clients, avec vos mots.',
      gauche: [h('section', { class: 'su' }, h('h2', {}, lignes.length ? 'Il le sait déjà' : 'Il ne sait rien encore'), lignes.map((l, i) => { const [titre, suite] = partager(l), la = ui.ouvert === i; return h('button', { type: 'button', class: `rang phrase ${la ? 'choisi' : ''}`, 'aria-expanded': String(la), 'data-cle': `s${i}`, surClick: () => ouvrir(i) }, titre && h('b', {}, titre), h('span', {}, suite)) }), texte.length > 6500 && h('p', { class: 'second' }, `Il reste de la place pour ${8000 - texte.length} signes.`))],
      centre: [h('section', { class: 'ajout' }, h('h2', {}, 'Une chose de plus'), h('div', { class: 'ajouter' }, ajout), h('p', { class: 'second' }, 'Vos horaires, vos prix, vos fermetures et votre adresse, il les lit déjà dans ', mot('Mon salon', () => x.aller('salon')), '.'))],
      droite: [idees.length > 0 && h('section', { class: 'idees' }, h('h2', {}, 'Vos clients demandent souvent'), idees.map(([, nom]) => { const la = ui.ouvert === nom; return h('button', { type: 'button', class: `rang idee ${la ? 'choisi' : ''}`, 'aria-expanded': String(la), 'data-cle': nom, surClick: () => ouvrir(nom) }, h('span', { class: 'nom' }, nom), ico('plus')) }))],
      fiche: ouverte != null ? { cle: `s${ui.ouvert}`, nom: 'Ce qu’il sait', contenu: [groupe('Avec vos mots', champ({ nom: 'Ce qu’il sait', valeur: ouverte, lignes: 2, max: 600, cle: `c${ui.ouvert}`, surFin: (v) => (utile(v) ? corriger(ouverte, v) : oublier(ouverte)), options: { class: 'champ ecrit' } })), h('div', { class: 'touches' }, noter(ui.ouvert), action('Retirer', () => oublier(ouverte), { signe: 'retirer', surPointerdown: (e) => e.preventDefault() }))], ecrire: true }
        : idee ? { cle: idee[1], nom: idee[1], contenu: [groupe('Ce qu’il répondra, avec vos mots', champ({ nom: idee[1], valeur: idee[2], lignes: 2, max: 600, cle: `i${idee[1]}`, surFin: (v) => { if (utile(v)) apprendre(v) }, options: { class: 'champ ecrit' } })), h('div', { class: 'touches' }, noter(ui.ouvert))], ecrire: true } : null,
    }
  },
}
