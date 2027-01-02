// De quoi écrire l'écran : un élément en une ligne, des lettres qui naissent une à une, et les réglages qu'on touche du doigt.
import { ico } from './icones.js'

export function h(nom, options, ...enfants) {
  const e = document.createElement(nom)
  for (const [cle, valeur] of Object.entries(options ?? {})) {
    if (valeur == null || valeur === false) continue
    if (cle.startsWith('sur')) e.addEventListener(cle.slice(3).toLowerCase(), valeur)          // surClick, surInput…
    else if (cle === 'class') e.className = valeur
    else if (cle === 'style') for (const [p, v] of Object.entries(valeur)) e.style.setProperty(p, v)
    else if (cle in e && !cle.startsWith('aria')) e[cle] = valeur
    else e.setAttribute(cle, valeur === true ? '' : valeur)
  }
  e.append(...enfants.flat(Infinity).filter((x) => x != null && x !== false && x !== ''))
  return e
}

// La largeur d'un texte écrit en très grand (en hauteurs de lettre) : de quoi le faire tenir dans l'ombre du trou noir. Mesuré dans Inter.
const LARGEURS = { 1: 0.34, 0: 0.58, 4: 0.65, 6: 0.65, 9: 0.65, ' ': 0.23, '\u00a0': 0.23, '\u2002': 0.5, i: 0.18, j: 0.18, l: 0.2, r: 0.29, t: 0.25, m: 0.82, M: 0.84, G: 0.7, O: 0.73, Q: 0.75, C: 0.69, D: 0.69, N: 0.7, U: 0.68, H: 0.69, '€': 0.63, '.': 0.21, ',': 0.21, ':': 0.21, '’': 0.2 }
export const largeur = (texte, serre = 0.045) => Math.max(1.4, [...texte].reduce((s, c) => s + (LARGEURS[c] ?? (/[A-ZÉÈÀÇ]/.test(c) ? 0.64 : 0.54)) - serre, 0))

// Un titre dont les lettres naissent une à une. Lu d'un bloc par un lecteur d'écran.
// avant : ce qu'on lisait à la même place. Une lettre qui n'a pas changé ne renaît pas.
export function lettres(nom, options, texte, avant = '') {
  let n = 0, k = 0
  const mots = texte.split(' ').flatMap((mot, i) => [i ? ' ' : null, h('span', { class: 'mot' }, [...mot].map((c) => { const reste = avant[k + i] === c; k++; return h('span', { class: `lettre ${reste ? 'reste' : ''}`, style: { '--n': reste ? 0 : n++ } }, c) }))])
  return h(nom, { ...options, class: `${options?.class ?? ''} lettres`, style: { '--large': largeur(texte).toFixed(2) }, 'aria-label': texte }, h('span', { 'aria-hidden': 'true' }, mots))
}

// un texte écrit par quelqu'un, avec les signes français bien attachés, sans les indications de ton entre crochets
export const joli = (texte) => texte.replace(/\[[^\]]{1,40}\]/g, ' ').replace(/['`]/g, '’').replace(/\s+/g, ' ').trim().replace(/ (?=[!?:;»%€])/g, '\u00a0').replace(/« /g, '«\u00a0')

// Les boutons. Une touche a toujours la forme d'une touche : assez grande pour un doigt pressé, avec son signe et son mot.
//   action : une touche ordinaire ; plein : la touche blanche, celle qui fait ce qu'on est venu faire ; mot : un mot qu'on touche dans une phrase
const touche = (classe) => (texte, surClick, { signe, ...options } = {}) => h('button', { type: 'button', class: classe, surClick, ...options }, signe && ico(signe), h('span', {}, texte))
export const action = touche('action'), plein = touche('plein')
export const mot = (texte, surClick, options = {}) => h('button', { type: 'button', class: 'mot-touche', surClick, ...options }, texte)
export const lien = (telephone, texte = telephone, { signe = 'appeler', class: classe = 'action', ...options } = {}) => h('a', { class: classe, href: `tel:${telephone.replaceAll(' ', '')}`, ...options }, signe && ico(signe), h('span', {}, texte))
export { ico }

// Un choix parmi quelques mots : celui qui est choisi est blanc.
export const choix = (options, choisi, surChoix, nom) => h('div', { class: 'choix', role: 'group', 'aria-label': nom },
  options.map((o) => { const { valeur, texte, titre } = typeof o === 'object' ? o : { valeur: o, texte: o }; return h('button', { type: 'button', 'aria-pressed': String(valeur === choisi), title: titre, 'data-cle': `${nom}-${valeur}`, surClick: () => surChoix(valeur) }, texte) }))

// Une valeur qu'on monte ou qu'on descend. Elle s'enregistre quand le doigt s'arrête. surChange : à chaque pas, pour que le cœur la dise en grand.
export function pas({ nom, valeur, dire, suivant, surFin, surChange, milieu }) {
  let v = valeur, attente = 0
  const dit = milieu ?? h('output', {}, dire(v))
  const bouger = (sens) => { const n = suivant(v, sens); if (n === v) return; v = n; if (milieu) milieu.montrer(v); else dit.textContent = dire(v); surChange?.(v); clearTimeout(attente); attente = setTimeout(() => surFin(v), 650) }
  // (le doigt qui reste appuyé fait défiler ; au clavier, une pression à la fois)
  const bouton = (signe, sens, mot) => {
    let suite = 0, doigt = false
    const lacher = () => clearTimeout(suite), encore = () => { bouger(sens); suite = setTimeout(encore, 90) }
    return h('button', { type: 'button', 'aria-label': `${nom} : ${mot}`, 'data-cle': `${nom}${sens}`, surPointerdown: (e) => { if (e.button) return; doigt = true; bouger(sens); suite = setTimeout(encore, 420) }, surPointerup: lacher, surPointerleave: lacher, surPointercancel: lacher, surClick: () => { if (doigt) doigt = false; else bouger(sens) } }, ico(signe))
  }
  return h('div', { class: 'pas', role: 'group', 'aria-label': nom }, bouton('moins', -1, 'moins'), dit, bouton('plus', 1, 'plus'))
}

// Un texte qu'on corrige sur place : il s'enregistre quand on en sort, ou avec Entrée. Échap : rien ne change.
// (les apostrophes sont courbes à l'écran, et droites dans l'agenda : la voix les lit mieux. À l'écran, les guillemets restent collés à leurs mots.)
export function champ({ nom, valeur: brute = '', indication = '', lignes = 1, max = 200, surFin, surChange, cle = nom, options = {} }) {
  const valeur = brute.replace(/'/g, '’').replace(/« /g, '«\u00a0').replace(/ (?=[»!?:;])/g, '\u00a0'), rendre = (v) => v.trim().replace(/’/g, "'").replace(/\u00a0/g, ' ')
  const e = h(lignes > 1 ? 'textarea' : 'input', { class: 'champ', value: valeur, placeholder: indication, maxLength: max, 'aria-label': nom, 'data-cle': cle, autocomplete: 'off', spellcheck: lignes > 1, ...(lignes > 1 ? { rows: 1 } : { type: 'text' }), ...options })
  let garde = valeur, donne = false
  const ajuster = () => { if (lignes > 1) { e.style.height = 'auto'; e.style.height = `${e.scrollHeight}px` } }
  const finir = () => { if (donne || e.value.trim() === garde.trim() || !surFin) return; garde = e.value; surFin(rendre(e.value)) }
  // (l'agenda répond pendant qu'on écrit : ce champ donne son texte et son curseur à celui qui le remplace. Sans ça, le texte serait noté à moitié.)
  e.donner = () => { donne = true; return { texte: e.value, ecrit: e.value !== garde, curseur: [e.selectionStart, e.selectionEnd], noter() { donne = false; finir() } } }
  e.reprendre = ({ texte, ecrit, curseur }) => { if (ecrit) { e.value = texte; ajuster() } e.focus({ preventScroll: true }); if (e.value === texte) e.setSelectionRange(...curseur) }
  e.addEventListener('input', () => { ajuster(); surChange?.(rendre(e.value)) })
  e.addEventListener('blur', finir)
  e.addEventListener('keydown', (x) => { if (x.key === 'Enter' && !(lignes > 1 && x.shiftKey)) { x.preventDefault(); finir(); if (surFin) e.blur() } else if (x.key === 'Escape') { e.value = garde; ajuster(); e.blur(); x.stopPropagation() } })
  // (la valeur vient d'être changée autrement qu'en l'écrivant : sortir du champ ne l'enregistre pas une deuxième fois)
  e.accorder = () => { garde = e.value }
  requestAnimationFrame(ajuster)
  return e
}

// Un prix : on l'écrit (« 25 », « 27,50 », vide : pas de prix), ou on le monte et on le descend d'un euro.
export function prix({ nom, valeur, surFin, surChange }) {
  const dit = (v) => (v == null ? '' : String(v).replace('.', ',')), lu = (v) => (v === '' ? null : Number(v.replace(',', '.').replace(/[^\d.]/g, '') || NaN))
  let ici = valeur
  const e = champ({ nom, valeur: dit(valeur), indication: '—', max: 7, options: { inputMode: 'decimal' }, surChange: (v) => { const n = lu(v); if (!Number.isNaN(n)) { ici = n; surChange?.(n) } }, surFin: (v) => { const n = lu(v); if (Number.isNaN(n)) { e.value = dit(valeur); ici = valeur; surChange?.(valeur) } else surFin(n) } })
  const milieu = h('label', { class: 'nombre' }, e, h('span', {}, '€')), tailler = () => e.style.setProperty('--n', Math.max(1, e.value.length))
  e.addEventListener('input', tailler); e.addEventListener('blur', tailler); tailler()
  milieu.montrer = (v) => { ici = v; e.value = dit(v); e.accorder(); tailler() }
  return pas({ nom, valeur, milieu, surFin, surChange, suivant: (_, s) => Math.max(0, Math.min(9999, (ici ?? 0) + s)) })
}

// Un réglage et son nom, l'un au-dessus de l'autre.
export const groupe = (nom, ...contenu) => h('div', { class: 'groupe' }, h('small', {}, nom), contenu)
