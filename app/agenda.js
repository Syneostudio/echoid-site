// L'Agenda : la place de chaque chose, le jour, la semaine et le mois. Une seule grille de sept colonnes ; le passé à gauche, le présent sous le trou noir, la suite à droite.
// Rien n'est dessiné ici : on dit seulement quels mots, quels traits de lumière, quels boutons, et où. Les nombres sont ceux de l'image validée (en points, pour un écran de 1920 sur 1080).
import { aligne, enHeures, geante, geste, heure, icone, majuscule, mots, net, nomCourt, phraseQuiTient, pluriel, ronde, SIGNES } from './ecriture.js'
import { direFait, enAttente, faitsRecents, lesPlusUtiles, premierePhrase, quiDemande, titreDAttente } from './journal.js'
import * as T from './temps.js'

export const prestation = (tout, r) => tout.prestations.find((p) => p.id === r.prestation)?.nom ?? r.note ?? 'Rendez-vous'
export const duJour = (tout, d) => T.rendezVousDu(tout, d).sort((a, b) => (a.debut < b.debut ? -1 : 1))
// la journée telle qu'on la lit : les clients, et les absences à leur heure
export const journee = (tout, d) => [...duJour(tout, d), ...T.absencesDu(tout, d)].sort((a, b) => (a.debut < b.debut ? -1 : a.debut > b.debut ? 1 : a.absence ? -1 : 1))
export const motAbsence = (a) => majuscule(a.note?.trim() || 'Fermé')
export const absenceQuiTient = (a, place, t, large, mini = .9) => { const mot = motAbsence(a), dit = phraseQuiTient(large(mot, t) <= place ? mot : mot.replace('personnel', 'perso'), place, t, large, mini); return large(dit[0], dit[1]) <= place + 2 ? dit : ['Absent', t] }          // (« Rendez-vous… » ne dit rien : mieux vaut « Absent »)
// un client attendu à une heure que le patron a fermée depuis
export const aDeplacer = (tout, r) => r.fin > tout.maintenant && T.aDeplacer(tout, r)
export const prochain = (tout) => tout.agenda.filter((r) => r.statut === 'confirmé' && r.debut >= tout.maintenant).sort((a, b) => (a.debut < b.debut ? -1 : 1))[0]
// celui qui est dans le fauteuil en ce moment, et la part déjà faite de son rendez-vous
// (pendant la pose de quelqu'un, c'est celui qu'on a pris entre-temps)
export const auFauteuil = (tout) => { const m = tout.maintenant, la = tout.agenda.filter((r) => r.statut === 'confirmé' && r.debut <= m && r.fin > m); return la.find((r) => T.occupe(r).some(([a, b]) => a <= m && b > m)) ?? la[0] }
// le trait debout d'un rendez-vous, morceau par morceau : pendant la pose, il s'assombrit comme celui d'une absence. (la fin de sa clé, son début, sa fin, sa force)
export const morceaux = (r) => { const p = T.laPose(r); return p ? [['', r.debut, p[0], 1], ['-pose', p[0], p[1], .4], ['-fin', p[1], r.fin, 1]] : [['', r.debut, r.fin, 1]] }
export const partFaite = (tout, r) => Math.min(1, T.minutesEntre(r.debut, tout.maintenant) / T.minutesEntre(r.debut, r.fin))
// la journée est finie : tout le monde est passé, et il est trop tard pour prendre quelqu'un d'autre
export const journeeFinie = (tout) => { const auj = T.dateDe(tout.maintenant), l = duJour(tout, auj), p = T.plages(tout, auj).at(-1); return l.length > 0 && l.every((r) => r.fin <= tout.maintenant) && (!p || T.minutesEntre(tout.maintenant, p[1]) <= (tout.salon.delai_min_minutes ?? 30)) }
export const debutSemaine = (auj, d) => T.plusJours(auj, 7 * Math.floor(T.joursEntre(auj, d) / 7))
// le premier jour, après celui-là, où quelqu'un est attendu
export const jourSuivant = (tout, d) => { const l = tout.agenda.filter((r) => r.statut === 'confirmé' && T.dateDe(r.debut) > d).map((r) => T.dateDe(r.debut)).sort(); return l[0] ?? null }
const reouvre = (tout, d) => { for (let i = 1; i < 60; i++) { const x = T.plusJours(d, i); if (T.estOuvert(tout, x)) return x } return null }
export const finDuMois = (m) => { const [a, b] = m.split('-').map(Number); return new Date(Date.UTC(a, b, 0)).getUTCDate() }
const NUM = (d) => Number(d.slice(8, 10)), feries = (tout, d) => T.fermeturesDu(tout, d)[0]?.note
// pourquoi le salon est fermé ce jour-là, en un mot
export const ferme = (tout, d) => { const n = feries(tout, d); return /férié/i.test(n ?? '') ? 'Férié' : 'Fermé' }
// plus une journée est remplie, plus son chiffre est gras
export const poids = (tout, d) => { if (!T.estOuvert(tout, d) && !duJour(tout, d).length) return 100; return Math.round(120 + 640 * Math.min(1, Math.max(0, (T.occupation(tout, d) - .15) / .75)) ** 1.1) }

// ----- De quoi écrire l'écran -----
export function feuille() {
  const f = { mots: [], zones: [], traits: [], pieces: [], lueurs: [], places: {}, groupe: 1 }
  // là où la lumière vient écrire ce qui est nouveau : le trait au bas de la case (ou, debout, la durée d'un rendez-vous)
  f.place = (cle, x, x2, y, plus) => { f.places[cle] = { x, x2, y, ...plus } }
  f.pose = (cle, html, { x, d, b, y, t = 16, i = Math.round(t * 1.4), g, e, o, max, lignes, ...plus }, k = '') => { const c = /(^| )c( |$)/.test(k); f.mots.push({ cle, html: mots(html), x, d, b, y, t, i, g, e, c, max, lignes, k, o: f.groupe < 1 ? (o ?? 1) * f.groupe : o, ...plus }) }
  f.zone = (cle, x, y, l, h, nom, faire, plus = {}) => { if (f.groupe === 1) f.zones.push({ cle, x, y, l, h, nom, faire, ...plus }) }
  f.trait = (cle, x, x2, y, plus) => { const z = { cle, x, x2, y, e: .75, f: [2.4, .28, 3.2, 0], ...plus }; if (f.groupe < 1) z.f = [z.f[0] * .2, z.f[1] * .2, ...z.f.slice(2)]; f.traits.push(z) }
  // un filet : une ligne très fine que le trou noir éclaire ; elle s'éteint en s'éloignant de lui
  f.filet = (cle, x0, x1, y, { cx, hz, tel = false }, fort = 1) => { const n = 10, l = (x) => fort * f.groupe * (.075 + .40 * Math.exp(-Math.abs(x - cx) / (tel ? 150 : 430))) * Math.exp(-(y - hz) / (tel ? 700 : 900)); f.mots.push({ cle, filet: true, tire: true, x: x0, l: x1 - x0, y, epais: 1, k: x0 + x1 < 2 * cx - 4 ? 'adroite' : x0 + x1 > 2 * cx + 4 ? 'agauche' : '', fond: `linear-gradient(90deg, ${Array.from({ length: n + 1 }, (_, i) => `rgb(152 190 255 / ${l(x0 + (x1 - x0) * i / n).toFixed(3)}) ${i * 100 / n}%`).join(', ')})` }) }
  // la case du moment : un trait de lumière à sa place basse, sur toute sa largeur, et sa lueur qui monte dedans
  f.present = (cle, x, bas, l, h, fort = 1) => { f.trait(cle, x, x + l, bas, { f: [2.4 * fort, .34 * fort, 3.6, .78], voyage: true }); f.mots.push({ cle: `${cle}-lueur`, filet: true, x, l, y: bas - h, h, k: 'lueur', o: fort < 1 ? fort : undefined }) }
  // le client en cours : le trait se remplit de lumière, du début à la fin de son rendez-vous ; un point net marque où on en est
  f.enCours = (id, x, x2, y, part) => { const X = x + (x2 - x) * Math.max(.01, part), w = 5; f.trait(`encours${id}`, x, X, y, { e: .7, f: [2.1, .30, 3.2, 0], w, de: { x2: x } }); f.trait(`encours${id}-point`, X - .5, X + .5, y, { e: 2.1, f: [2.8, .36, 3.2, 0], w, de: { x: x - .5, x2: x + .5 } }) }
  f.rangee = (...a) => rangee(f, ...a)
  return f
}

// ----- Ce qui s'écrit au cœur du trou noir -----
export function coeurDe(e, d = null) {
  const { tout } = e, m = tout.maintenant, auj = T.dateDe(m), rdv = (n) => (n > 1 ? 'rendez-vous' : 'rendez-vous')
  if (d) { const l = duJour(tout, d), nom = d === auj ? 'Aujourd’hui' : majuscule(T.direJour(d, m)); return l.length ? [nom, String(l.length), rdv(l.length)] : [nom, T.estOuvert(tout, d) ? 'Libre' : ferme(tout, d), T.estOuvert(tout, d) ? 'Rien de prévu' : 'Le salon se repose'] }
  if (e.vue === 'semaine') { const de = debutSemaine(auj, e.jour), n = Array.from({ length: 7 }, (_, i) => duJour(tout, T.plusJours(de, i)).length).reduce((a, b) => a + b), k = T.joursEntre(auj, de) / 7; return [k === 0 ? 'Cette semaine' : k === 1 ? 'La semaine prochaine' : k === -1 ? 'La semaine dernière' : k > 0 ? `Dans ${k} semaines` : `Il y a ${-k} semaines`, String(n), rdv(n)] }
  if (e.vue === 'mois') { const mo = e.jour.slice(0, 7), n = tout.agenda.filter((r) => r.statut === 'confirmé' && r.debut.startsWith(mo)).length, nom = T.MOIS[Number(mo.slice(5)) - 1]; return [`En ${nom}`, String(n), rdv(n)] }
  return null
}
export function coeurDuClient(e, r) { const m = e.tout.maintenant, d = T.minutesEntre(m, r.debut), auj = T.dateDe(m); return [T.dateDe(r.debut) !== auj ? majuscule(T.direJour(r.debut, m)) : d > 0 ? majuscule(T.dansCombien(r.debut, m)) : r.fin > m ? 'En ce moment' : `Fini à ${T.direHeure(r.fin)}`, geante(r.debut), net(r.nom)] }

// la première ligne du cœur, là où l'arche se referme : de plusieurs façons de le dire, la plus longue qui ne touche pas l'anneau
// (les mots du cœur restent loin de l'anneau : rien ne dépasse les cinq sixièmes de son rayon)
export const AIR = .83, corde = (R, y) => 2 * Math.sqrt(Math.max(0, (AIR * R) ** 2 - y * y))
export const quiTient = (l, R, y, t, large) => (Array.isArray(l) ? l.find((x) => large(x, t) <= corde(R, y)) ?? l.at(-1) : l)

// une question, écrite au cœur : la plus grande écriture qui ne touche pas l'anneau, sur une à quatre lignes. (trop longue pour lui : « Question », et elle s'écrit entière dessous)
export const entiere = (q) => net(q).replace(/[^\s«]+-[^\s»]+/g, '<span style="white-space:nowrap">$&</span>')          // (« est-ce » ne se coupe pas en deux)
export function questionAuCoeur(q, { cx, hz, R, k }, haut, tailles, large) {
  const milieu = (haut + 38 * R / 226) / 2
  for (const t of tailles) for (let n = 1; n <= 4; n++) { const i = Math.round(t * 1.25), l = n * i / 2; if (l > haut - milieu) break; const max = corde(R, milieu + l); if (large(q, t, 300) * (n > 1 ? 1.1 : 1) <= max * n) return { x: cx, y: hz - milieu - (n - 1) * i / 2, t, i, g: 300, e: -.018, max, lignes: true } }
  return null
}

// ----- L'ordinateur -----
export const BASE = { jour: [492, 226], semaine: [392, 176], mois: [330, 150] }
export const echelleHaute = (H) => Math.min(1.12, Math.max(.78, H / 1080))
// ce que tous les écrans ont en commun : la grille, l'en-tête, et la barre pour lui parler
export function mesures({ L, H }) { const cx = L / 2, v = echelleHaute(H), large = Math.min(1680, L - 2 * Math.max(48, Math.min(120, (L - 1440) / 4))), G = cx - large / 2; return { cx, v, large, G, D: cx + large / 2, col: large / 7, bas: H - 90 } }
export function enTete(f, e, t, agir, { G, D, cx, v }) {
  const { pose, zone } = f, { tout } = e, Y0 = 51 * Math.min(1, v), menu = (cle, mot, o, x, l) => { pose(`menu-${cle}`, e.ici === cle ? `<b>${mot}</b>` : mot, { ...o, y: Y0, t: 15.5 }, e.ici === cle ? '' : 'moyen'); zone(`menu-${cle}`, x, Y0 - 22, l, 44, mot, () => agir.ecran(cle), { ici: e.ici === cle ? 'page' : undefined, mots: [`menu-${cle}`] }) }
  pose('salon', net(tout.salon.nom), { x: G, y: Y0, t: 15.5, max: cx - 380 - G }, 'moyen'); pose('echoid', t.marque, { x: cx, y: Y0, i: 25 }, 'c'); enLigne(f, e, cx, Y0 + 28, 14)
  menu('agenda', 'Agenda', { d: cx - 270 }, cx - 338, 84); menu('salon', 'Mon salon', { d: cx - 150 }, cx - 238, 104); menu('savoir', 'Ce qu’il sait', { x: cx + 150 }, cx + 136, 108); menu('voix', 'Sa voix', { x: cx + 280 }, cx + 264, 84)
  if (e.ici !== 'essai') { f.pieces.push({ cle: 'essayer', type: 'essayer', x: D - 58, y: Y0, l: 116 }); pose('essayer', 'L’essayer', { x: D - 58, y: Y0, t: 15.5, g: 500 }, 'c'); zone('essayer', D - 116, Y0 - 22, 116, 44, 'L’essayer', () => agir.ecran('essai'), { verre: 'essayer', mots: ['essayer'] }) }
}
// pendant qu'un client est au téléphone avec lui : sous son nom, comme dans une messagerie
export function enLigne(f, e, x, y, t) { if (e.ligne) f.pose('en-ligne', 'En ligne avec un client', { x, y, t }, 'c moyen') }
export function enBas(f, e, t, agir, { cx, bas }) {
  const { pose, zone } = f; f.pieces.push({ cle: 'barre', type: 'barre', x: cx - 36, y: bas, l: 544, reflet: 'barre' }, { cle: 'micro', type: 'micro', x: cx + 277, y: bas, l: 62 }); if (e.ecoute) f.lueurs.push({ cle: 'micro', x: cx + 277, y: bas, r: 31, f: 1, a: 0 })
  pose('barre-signe', t.signe(19), { x: cx - 280, y: bas, i: 19 }); pose('barre-mot', e.ecoute ? (e.entendu ? '' : 'Je vous écoute…') : e.foyer?.genre === 'question' ? 'Ou répondez de vive voix' : e.ecrit ? '' : `Dites-lui, par exemple : « ${net(e.exemple)} »`, { x: cx - 226, y: bas, t: 16.5, e: -.008, max: 440 }, 'moyen'); pose('micro', icone(SIGNES.micro, 24, 20, 1.6), { x: cx + 277, y: bas, i: 24 }, 'c nuit')
  zone('barre', cx - 308, bas - 31, 544, 62, 'Écrire à ECHOID', () => agir.ecrire(), { verre: 'barre', k: 'rond' }); zone('micro', cx + 246, bas - 31, 62, 62, e.ecoute ? 'J’ai fini de parler' : 'Parler à ECHOID', () => agir.parler(), { verre: 'micro', k: 'rond', choisi: e.ecoute || undefined })
  return { x: cx - 226, y: bas, l: 420, t: 16.5 }
}
export function ordinateur(e, t, agir) {
  const f = feuille(), { pose, zone, trait, filet, present } = f, { tout, vue } = e, { L, H } = t, M = mesures(t), { cx, v, large, G, D, col, bas } = M, C = (k) => G + col * k, P = 15.5
  const hz = BASE[vue][0] * v, R = BASE[vue][1] * v, k = R / 226, m = tout.maintenant, auj = T.dateDe(m), lum = { cx, hz }, foyer = e.foyer && !(vue === 'jour' && e.foyer.genre === 'client')

  // en haut
  enTete(f, e, t, agir, M)

  // au cœur
  const [c1, c2, c3] = e.annonce ?? e.apercu ?? e.foyer?.coeur ?? coeurDe(e) ?? coeurDuJour(e), petit = Math.max(13.2, 14.6 * k), numero = c2.length > 8 && !/<i>/.test(c2), sensCoeur = {}
  const q = !e.annonce && !e.apercu && e.foyer?.question && questionAuCoeur(e.foyer.question.question, { cx, hz, R, k }, 132 * k, [34, 30, 27, 24, 21.5, 19.5, 18], t.large), m2 = e.foyer?.question && !e.annonce && !e.apercu ? 'Question' : c2; f.auCoeur = !!q
  pose('coeur1', quiTient(c1, R, 148 * k + petit * .36, petit, t.large), { x: cx, y: hz - 148 * k, t: petit, ...sensCoeur }, 'c moyen'); if (q) pose('coeur2', entiere(e.foyer.question.question), q, 'c'); else { pose('coeur2', m2, { x: cx, y: hz - 95 * k, t: numero ? 37 * k : /^\D/.test(m2) ? 50 * k : 66 * k, i: 66 * k }, `c heure ${numero ? 'numero' : ''}`); const t3 = Math.max(16.5, 20.5 * k); pose('coeur3', nomCourt(c3, 300 * k, (n) => t.large(n, t3, 480)), { x: cx, y: hz - 42 * k, t: t3, g: 480, e: -.012, max: 320 * k }, 'c') }

  // la date à gauche, les vues à droite : au même endroit dans les trois vues, sur les deux mêmes lignes
  const Y1 = 236 * v, Y2 = Y1 + 37, [t1, tout2] = titre(e), t2 = G + t.large(tout2, 16.5) + 116 > cx - R * 1.75 ? tout2.replace(/(, dès|\. Dernier| d’ici) .*$/, '.') : tout2       // (sur un petit écran, la phrase s'arrête avant l'arche)
  pose('titre', t1, { x: G - 1, b: Y1, t: 36, g: 270, e: -.026, balise: 'h1' }); pose('sous-titre', t2, { x: G, y: Y2, t: 16.5 }, 'moyen')
  pose('ajouter', geste('plus', 'Ajouter', 14, 8), { x: G + t.large(`${t2}`, 16.5) + 26, y: Y2, t: 16.5 }); zone('ajouter', G + t.large(t2, 16.5) + 10, Y2 - 22, 112, 44, 'Ajouter un rendez-vous', () => agir.ajouter(), { mots: ['ajouter'] })
  ;[['jour', 'Jour', D - 201], ['semaine', 'Semaine', D - 116], ['mois', 'Mois', D - 20.5]].forEach(([w, mot, x]) => { const oui = w === vue; pose(`vue-${w}`, mot, { x, b: Y1, t: 17.5, g: oui ? 520 : 440 }, oui ? 'c' : 'c moyen'); zone(`vue-${w}`, x - (w === 'semaine' ? 45 : 36), Y1 - 28, w === 'semaine' ? 90 : 68, 40, mot, () => agir.vue(w), { choisi: oui, mots: [`vue-${w}`] }); if (oui) trait('vue', x - 12, x + 12, Y1 + 12) })
  const ici = vue === 'jour' ? e.jour === auj : vue === 'semaine' ? debutSemaine(auj, e.jour) === auj : e.jour.slice(0, 7) === auj.slice(0, 7), AU = t.large('Aujourd’hui', 16.5)
  pose('avant', icone(SIGNES.precedent, 14, 12), { x: D - 14 - 20 - AU - 20 - 14, y: Y2, t: 16.5, i: 14 }, agir.avant ? 'moyen' : 'eteint'); pose('auj', 'Aujourd’hui', { d: D - 34, y: Y2, t: 16.5 }, ici ? 'moyen' : ''); pose('apres', icone(SIGNES.suivant, 14, 12), { d: D, y: Y2, t: 16.5, i: 14 }, 'moyen')
  const PAS = { jour: ['Le jour d’avant', 'Le jour d’après'], semaine: ['La semaine d’avant', 'La semaine d’après'], mois: ['Le mois d’avant', 'Le mois d’après'] }[vue]
  zone('avant', D - 48 - AU - 40, Y2 - 21, 44, 42, PAS[0], () => agir.naviguer(-1), { inactif: !agir.avant, mots: ['avant'] }); zone('auj', D - 34 - AU - 8, Y2 - 21, AU + 16, 42, 'Aujourd’hui', () => agir.aujourdhui(), { mots: ['auj'] }); zone('apres', D - 26, Y2 - 21, 44, 42, PAS[1], () => agir.naviguer(1), { mots: ['apres'] })

  const attente = enAttente(tout), faits = lesPlusUtiles(faitsRecents(e), 6)
  const nouvelle = (y, x, X, b, max) => { const [l1, l2] = direFait(tout, y), [s1, t1] = phraseQuiTient(l1, max, 17, (x, q) => t.large(x, q, 500)), hier = T.dateDe(y.le) !== auj, F = vue === 'jour' ? 'fait' : 'bas', retard = e.recent === y.id ? 200 : 0; f.place(`${F}${y.id}`, x, vue === 'jour' ? C(2) : D, b + (vue === 'jour' ? 44 : 38), { haut: vue === 'jour' ? 78 : 66 }); pose(`${F}${y.id}-h`, hier ? 'Hier' : heure(y.le), { x, b, t: 15, retard }, 'moyen'); pose(`${F}${y.id}-1`, s1, { x: X, b, t: t1, g: 500, e: -.006, max, retard }); pose(`${F}${y.id}-2`, l2, { x: X, b: b + 22.5, t: 15, max, retard }, 'moyen'); zone(`${F}${y.id}`, x - 10, b - 24, X - x + max + 10, 60, `${T.direHeure(y.le)}, ${sansBalises(l1)} ${sansBalises(l2)}`, () => agir.fait(y), { mots: [`${F}${y.id}-1`] }) }
  const rappel = (cle, y, q) => { f.pieces.push({ cle, type: vue === 'jour' && y < bas - 30 ? 'rappel2' : 'rappel', x: G + 22, y, l: 44, reflet: 'rappel' }); f.lueurs.push({ cle, x: G + 22, y, r: 22, f: 1, a: 0 }); if (q.question) pose(`${cle}-signe`, '?', { x: G + 22, y, t: 19, g: 420 }, 'c'); else pose(`${cle}-signe`, icone(SIGNES.appeler, 18), { x: G + 22, y, i: 18 }, 'c') }

  if (vue === 'jour') {
    const L1 = hz + 60, F1 = hz + 81, places = Math.max(1, Math.min(3, Math.floor((bas - 122 - (F1 + 78 * Math.min(2, faits.length)) + 20) / 64) + 1)), vus = attente.slice(0, places)
    // à gauche, ce qu'il a fait et ce qui vous attend
    pose('titre-faits', faits.length ? 'Pendant que vous coiffiez' : 'ECHOID est prêt', { x: G, b: L1, t: P }, 'moyen'); const nf = Math.max(1, Math.min(faits.length, Math.floor(((vus.length ? bas - 64 * (vus.length - 1) - 86 : bas + 30) - F1) / 78)))
    if (faits.length) lesPlusUtiles(faits, nf).forEach((y, i) => { filet(`filet-fait${i}`, G, C(2), F1 + i * 78, lum); nouvelle(y, G, G + 64, F1 + i * 78 + 34, 2 * col - 64) }); else { filet('filet-fait0', G, C(2), F1, lum); pose('pret', 'Ce qu’il fera pour vous s’écrira ici.', { x: G, b: F1 + 34, t: 15 }, 'moyen') }
    if (vus.length) { const y0 = bas - 64 * (vus.length - 1); pose('titre-rappels', titreDAttente(attente), { x: G, b: y0 - 58, t: P }, 'moyen'); if (attente.length > vus.length) pose('autres-rappels', `et ${pluriel(attente.length - vus.length, 'autre')}`, { d: C(2), b: y0 - 58, t: P }, 'moyen'); filet('filet-rappels', G, C(2), y0 - 39, lum)
      vus.forEach((q, i) => { const y = y0 + i * 64, cle = `m${q.id}`; rappel(cle, y, q); f.place(cle, G, C(2), y + 25, { haut: 60 }); const mx = Math.min(2 * col - 64, cx - 324 - G - 64), [nom_, tn] = q.question ? phraseQuiTient(q.question, mx - 4, 17, (x, z) => t.large(x, z, 500)) : [nomCourt(q.nom, mx, (n) => t.large(n, 17, 500)), 17]; pose(`${cle}-nom`, net(nom_), { x: G + 64, b: y - 5, t: tn, g: 500, e: -.006, max: mx }); const [dit, td] = phraseQuiTient(q.question ? quiDemande(q) : premierePhrase(q.texte), mx, 15, t.large); pose(`${cle}-quoi`, net(dit), { x: G + 64, b: y + 17.5, t: td, max: mx }, 'moyen'); zone(cle, G - 4, y - 30, Math.min(2 * col, cx - 312 - G), 60, q.question ? `Répondre à cette question : ${q.question}` : `Rappeler ${q.nom} : ${q.texte}`, () => agir.message(q), { verre: cle, choisi: e.foyer?.id === cle, mots: [`${cle}-nom`] }) }) }
    // au centre : ce qu'on a touché, et ce qu'on peut en faire
    if (!foyer) { const r = e.choisi && tout.agenda.find((y) => y.id === e.choisi && y.statut === 'confirmé'); if (r) client(f, e, r, { cx, y: L1, max: 2.2 * col }, agir); else { const l = duJour(tout, e.jour); if (l.length) { pose('centre1', `De ${T.direHeure(l[0].debut)} à ${T.direHeure(l.map((r2) => r2.fin).sort().at(-1))}`, { x: cx, b: L1, t: 20, g: 500, e: -.012 }, 'c') } } }
    // à droite, tous les rendez-vous du jour ; le trait de lumière est au bas de celui qu'on regarde
    const x = C(5), sien = duJour(tout, e.jour), apres = sien.length ? null : jourSuivant(tout, e.jour), clients = apres ? duJour(tout, apres) : sien, liste = clients.length ? journee(tout, apres ?? e.jour) : [], reste = clients.filter((r) => r.debut > m).length; if (sien.length || apres) pose('titre-liste', apres ? `Ensuite, ${T.direJour(apres, m)}` : 'Vos rendez-vous', { x, b: L1, t: P }, 'moyen'); if (liste.length) pose('reste', e.jour === auj && !apres ? (reste ? `${reste} à venir` : auFauteuil(tout) ? 'Dernier client' : 'Tous passés') : pluriel(clients.length, 'client'), { d: D, b: L1, t: P }, 'moyen')
    const w = D - x, etroit = w < 420, dn = etroit ? 112 : 146, dq = etroit ? 106 : 132, place = (x - 14 < cx + 316 ? bas - 40 : H - 54) - F1, pas = Math.min(52, Math.max(40, place / Math.max(1, liste.length))), max = Math.floor(place / pas + .01), tH = pas < 47 || etroit ? 28 : 34, haut = Math.max(0, Math.min(e.haut ?? Math.max(0, liste.findIndex((r) => r.fin > m) - 1), liste.length - max)); e.pages = { haut, max, n: liste.length }
    liste.slice(haut, haut + max).forEach((r, i) => { const y = F1 + i * pas, b = y + pas * 38.5 / 52, avantLui = i === 0 && haut > 0, apresLui = i === max - 1 && haut + max < liste.length
      filet(`filet-l${i}`, x, D, y, lum); if (avantLui || apresLui) { const n = (avantLui ? liste.slice(0, haut + 1) : liste.slice(haut + max - 1)).filter((y2) => !y2.absence).length, mot = `${n ? `${pluriel(n, 'client')} plus` : 'Plus'} ${avantLui ? 'tôt' : 'tard'}`; pose(avantLui ? 'plus-tot' : 'plus-tard', mot, { x, b, t: P }, 'moyen'); zone(avantLui ? 'plus-tot' : 'plus-tard', x - 14, y, D - x + 28, pas, mot, () => agir.defiler(avantLui ? -(max - 2) : max - 2)); return }
      if (r.absence) { const c = `a${r.id}`; pose(`${c}-h`, aligne(r.debut), { x: x - 14 * tH / 34, b, t: tH, o: .64 }); pose(`${c}-n`, net(absenceQuiTient(r, w - dn - dq - 4, etroit ? 16 : 17, t.large, 1)[0]), { x: x + dn, b, t: etroit ? 16 : 17, max: w - dn - dq }, 'moyen'); pose(`${c}-q`, `jusqu’à ${T.direHeure(r.fin)}`, { d: D, b, t: etroit ? 14 : P, max: dq }, 'moyen')
        zone(c, x - 14, y, D - x + 28, pas, `${motAbsence(r)}, de ${T.direHeure(r.debut)} à ${T.direHeure(r.fin)}`, () => agir.fermeture(r), { mots: [`${c}-n`], ligne: [x, D, y + pas] }); return }
      const p = r.fin <= m, bouger = aDeplacer(tout, r), ici2 = r.id === e.choisi && !foyer && !e.neuf || e.foyer?.id === r.id, o = p && !ici2 ? .64 : undefined, c = `r${r.id}`, la = !p && r.debut <= m; if (ici2) present('ici-jour', x, y + pas, D - x, pas, la ? .42 : 1); if (la) f.enCours(r.id, x, D, y + pas, partFaite(tout, r)); f.place(c, x, D, y + pas, { haut: pas })
      pose(`${c}-h`, aligne(r.debut), { x: x - 14 * tH / 34, b, t: tH, o }); pose(`${c}-n`, net(nomCourt(r.nom, w - dn - dq - 4, (n) => t.large(n, etroit ? 18 : 20, 500))), { x: x + dn, b, t: etroit ? 18 : 20, g: 500, e: -.012, o, max: w - dn - dq }); pose(`${c}-q`, bouger ? 'à déplacer' : la ? `jusqu’à ${T.direHeure(r.fin)}` : net(prestation(tout, r)), { d: D, b, t: etroit ? 14 : P, g: bouger ? 500 : undefined, o, max: dq }, bouger ? '' : 'moyen')
      zone(c, x - 14, y, D - x + 28, pas, `${T.direHeure(r.debut)}, ${r.nom}, ${prestation(tout, r)}`, () => (apres ? agir.ouvrir(r) : agir.choisir(r)), { choisi: ici2, mots: [`${c}-h`, `${c}-n`, `${c}-q`], ligne: ici2 ? null : [x, D, y + pas] }) })
  } else {
    if (attente.length) { const q = attente[0], n = attente.length, nq = attente.filter((y) => y.question).length, place = cx - 324 - G - 64, mq = Math.min(2 * col - 40, cx - 322 - G - 64); rappel(`m${q.id}`, bas, q)
      const [mot, tm] = n === 1 && nq ? phraseQuiTient(q.question, place - 4, 17, (x, z) => t.large(x, z, 500)) : [n === 1 ? q.nom : nq === n ? `${n} questions pour vous` : nq ? `${n - nq} à rappeler, ${pluriel(nq, 'question')}` : `${n} ${t.large(`${n} personnes à rappeler`, 17, 500) > place ? '' : 'personnes '}à rappeler`, 17]
      const [qui, tq] = phraseQuiTient(n === 1 ? (nq ? quiDemande(q) : premierePhrase(q.texte)) : q.question ?? (n === 2 && !nq ? `${q.nom} et ${attente[1].nom}` : `${q.nom}, ${attente[1].question ? premierePhrase(q.texte) : `${attente[1].nom}…`}`), mq, 15, t.large)
      pose('gens', net(mot), { x: G + 64, b: bas - 5, t: tm, g: 500, e: -.006, max: place }); pose('gens-qui', net(qui), { x: G + 64, b: bas + 17.5, t: tq, max: mq }, 'moyen'); zone('gens', G - 4, bas - 32, Math.min(2 * col, cx - 312 - G), 64, nq ? pluriel(n, 'chose vous attend', 'choses vous attendent') : pluriel(n, 'personne') + ' à rappeler', () => agir.message(q), { verre: `m${q.id}`, mots: ['gens'] }) }
    // (la dernière nouvelle s'arrête exactement sur la marge de droite, quelle que soit sa longueur)
    if (faits.length && D - cx - 404 > 190) { const y = lesPlusUtiles(faits, 1)[0], [l1, l2] = direFait(tout, y), l = Math.min(D - cx - 404, Math.max(t.large(sansBalises(l1), 17, 500) - .102 * l1.length, t.large(sansBalises(l2), 15))); nouvelle(y, D - l - 74, D - l, bas - 5, l + 3) }
  }
  const dessous = f.mots.length; if (foyer) f.groupe = .1
  if (vue === 'semaine') semaine(f, e, { L, G, D, hz, bas, lum, P, large: t.large }, agir)
  if (vue === 'mois') mois(f, e, { G, D, C, col, hz, bas, lum, P }, agir)
  f.groupe = 1
  if (foyer) { const n = f.mots.length; ouvrirFoyer(f, e, { cx, hz, y: hz + 60, bas, max: Math.min(620, 2.6 * col) }, agir)
    if (vue !== 'jour') { const b = Math.max(...f.mots.slice(n).map((z) => (z.b ?? z.y) + (z.lignes ? 60 : 24))), l = Math.min(620, 2.6 * col) / 2 + 30; f.mots = f.mots.filter((z, i) => i < dessous || i >= n || (z.b ?? z.y) > b || (z.x ?? z.d - 40) > cx + l || (z.filet ? z.x + z.l : (z.x ?? z.d) + 90) < cx - l) } }

  // en bas : lui parler
  const barre = enBas(f, e, t, agir, M)
  return { ...f, sol: [hz, bas - 40], monde: { vue, horizon: hz, rayon: R }, barre }
}
const sansBalises = (t) => t.replace(/<[^>]*>/g, '')
export function coeurDuJour(e) {
  const { tout } = e, auj = T.dateDe(tout.maintenant), r = e.choisi && tout.agenda.find((y) => y.id === e.choisi && y.statut === 'confirmé'); if (r) return coeurDuClient(e, r)
  return coeurDe(e, e.jour)
}

// la date qu'on regarde, et la phrase qui la résume
export function titre(e) {
  const { tout, vue } = e, m = tout.maintenant, auj = T.dateDe(m), S = (n) => (n > 1 ? `${n} rendez-vous` : 'Un seul rendez-vous')
  if (vue === 'jour') { const l = duJour(tout, e.jour), n = l.filter((r) => aDeplacer(tout, r)).length, abs = l.length ? [] : T.absencesDu(tout, e.jour); return [majuscule(T.direDate(e.jour)), n ? (n < l.length ? `${S(l.length)}, dont ${n} à déplacer.` : `${n > 1 ? `${n} rendez-vous` : 'Un rendez-vous'} à déplacer : vous avez fermé.`) : abs.length ? `${motAbsence(abs[0])}, de ${T.direHeure(abs[0].debut)} à ${T.direHeure(abs[0].fin)}.` : l.length ? `${S(l.length)}. Dernier client à ${T.direHeure(l.at(-1).debut)}.` : T.estOuvert(tout, e.jour) ? `Ouvert de ${T.direHeure(`2000-01-01T${T.plages(tout, e.jour)[0][0].slice(-5)}`)} à ${T.direHeure(`2000-01-01T${T.plages(tout, e.jour).at(-1)[1].slice(-5)}`)}.` : reouvre(tout, e.jour) ? `Réouverture ${T.direJour(reouvre(tout, e.jour), m)} à ${T.direHeure(T.plages(tout, reouvre(tout, e.jour))[0][0])}.` : `${ferme(tout, e.jour)}.`] }
  if (vue === 'semaine') { const de = debutSemaine(auj, e.jour), a = T.plusJours(de, 6), [d1, d2] = [T.direDate(de, { jour: false }), T.direDate(a, { jour: false })], meme = de.slice(0, 7) === a.slice(0, 7), demain = T.plusJours(auj, 1), l = duJour(tout, demain), n = Array.from({ length: 7 }, (_, i) => duJour(tout, T.plusJours(de, i)).length).reduce((x, y) => x + y), gens = Array.from({ length: 7 }, (_, i) => duJour(tout, T.plusJours(de, i)).filter((r) => aDeplacer(tout, r)).length).reduce((x, y) => x + y)
    return [`Du ${meme ? (NUM(de) === 1 ? '1er' : NUM(de)) : d1} au ${d2}`, gens ? `${gens > 1 ? `${gens} rendez-vous` : 'Un rendez-vous'} à déplacer.` : de === auj ? (l.length ? `Demain, ${S(l.length).toLowerCase().replace('un seul', 'un seul')}, dès ${T.direHeure(l[0].debut)}.` : T.estOuvert(tout, demain) ? 'Demain, rien de prévu.' : `Demain, c’est ${ferme(tout, demain).toLowerCase()}.`) : n ? `${S(n)}.` : 'Rien de prévu.'] }
  const mo = e.jour.slice(0, 7), n = tout.agenda.filter((r) => r.statut === 'confirmé' && r.debut.startsWith(mo) && (mo !== auj.slice(0, 7) || r.fin > m)).length, du = mo === auj.slice(0, 7)
  return [`${majuscule(T.MOIS[Number(mo.slice(5)) - 1])} ${mo.slice(0, 4)}`, du ? (n ? `Encore ${pluriel(n, 'rendez-vous', 'rendez-vous')} d’ici le ${finDuMois(mo)}.` : 'Plus rien d’ici la fin du mois.') : n ? `${S(n)}.` : 'Rien de prévu.']
}

// ----- La semaine : les heures dans une colonne, les sept jours à côté ; chaque client est posé à sa vraie heure -----
export function echelle(tout, de, haut, bas) {
  const l = tout.agenda.filter((r) => r.statut === 'confirmé' && T.dateDe(r.debut) >= de && T.dateDe(r.debut) <= T.plusJours(de, 6)), o = tout.horaires.map(([, a]) => enHeures(`0000-00-00T${a}`)), f = tout.horaires.map(([, , b]) => enHeures(`0000-00-00T${b}`))
  const h0 = Math.floor(Math.min(...o, ...l.map((r) => enHeures(r.debut)), 24)), h1 = Math.ceil(Math.max(...f, ...l.map((r) => enHeures(r.fin) || 24), h0 + 1)), pas = Math.min(60, (bas - haut) / (h1 - h0)); return { h0, h1, pas, Y: (h) => haut + (h - h0) * pas }
}
// La lumière passe derrière les mots : un fil s'efface autour d'un nom ou d'une heure, il ne les barre jamais. (où chacun commence, où il finit, à quelle hauteur)
const brut = (html) => html.replace(/<s[^>]*>h<\/s>/g, ' h ').replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot);/g, (_, c) => ({ amp: '&', lt: '<', gt: '>', quot: '"' })[c])
export const hauteur = (z) => z.y ?? z.b - z.t * .36
export const derriere = (f, large, a, b) => f.mots.filter((z) => !z.filet && z.o !== 0 && /^(s\d+-[nhq]|a\d+-[nh]|ferme)/.test(z.cle) && (z.x ?? z.d) > a && (z.x ?? z.d) < b + 60).map((z) => { const l = Math.min(z.max ?? 1e4, large(brut(z.html), z.t, z.g)); return z.d !== undefined ? [z.d - l, z.d, hauteur(z)] : [z.x, z.x + l, hauteur(z)] })
function semaine(f, e, { G, D, hz, bas, lum, P, large }, agir) {
  const { pose, zone, trait, filet, present } = f, { tout } = e, m = tout.maintenant, auj = T.dateDe(m), de = debutSemaine(auj, e.jour), X0 = G + 92, pas = (D - X0 + 22) / 7, l = pas - 22, F1 = hz + 78, { h0, h1, pas: H, Y } = echelle(tout, de, F1 + 26, bas - 64), M = enHeures(m), la = de <= auj && auj <= T.plusJours(de, 6) && M > h0 - .2 && M < h1 + .2
  e.grille = { X0, pas, l, Y, H, h0, h1, de, haut: F1, G }
  for (let h = h0; h <= h1; h++) if (!la || Math.abs(h - M) * H > 17) pose(`heure${h}`, aligne(ronde(h)), { x: G - 7, y: Y(h), t: 20, g: 320 }, 'moyen')
  // la réglette : un repère par quart d'heure, plus long à la demie, plus long encore à l'heure juste
  { const n = (h1 - h0) * 4, reperes = Array.from({ length: n + 1 }, (_, q) => { const r = q % 4; return `<i style="top:calc(${(q * 100 / n).toFixed(4)}% - .5 * var(--p));width:calc(${r ? (r === 2 ? 11 : 6) : 18} * var(--p));opacity:${((r ? (r === 2 ? .50 : .30) : .72) * (la && h0 + q / 4 < M ? .62 : 1)).toFixed(3)}"></i>` }).join(''); f.mots.push({ cle: 'reglette', filet: true, x: G + 54, l: 18, y: Y(h0), h: n / 4 * H, k: 'reglette', html: reperes, o: f.groupe < 1 ? f.groupe : undefined }) }
  for (let i = 0; i < 7; i++) {
    const d = T.plusJours(de, i), x = X0 + i * pas, j = duJour(tout, d).filter((r) => r.id !== e.tenu?.id), ici = d === auj, ouvert = T.estOuvert(tout, d), vide = !j.length && !ouvert, abs = T.absencesDu(tout, d)
    pose(`date${d}`, String(NUM(d)), { x: x - 2, b: hz + 58, t: 40, g: poids(tout, d), e: -.04, o: vide ? .82 : undefined }); const xn = x + (NUM(d) < 10 ? 38 : 60), nj = ici ? 'Aujourd’hui' : majuscule(T.jourDe(d)); pose(`nom${d}`, large(nj, P, ici ? 560 : 450) <= x + l - xn + 8 ? nj : ici ? 'Auj.' : `${nj.slice(0, 3)}.`, { x: xn, b: hz + 58, t: P, g: ici ? 560 : 450 }); zone(`j${d}`, x - 10, hz + 16, l + 20, 56, `${majuscule(T.direDate(d))}, ${j.length ? pluriel(j.length, 'rendez-vous', 'rendez-vous') : vide ? ferme(tout, d) : 'rien de prévu'}`, () => agir.jour(d), { mots: [`date${d}`, `nom${d}`], survol: (o) => agir.apercu(o ? coeurDe(e, d) : null) })
    if (ici) present('ici-semaine', x, F1, l, 74, f.groupe); else filet(`tete${i}`, x, x + l, F1, lum)
    // les lignes des heures s'effacent là où un client est assis
    const plage = T.plages(tout, d), fin = plage.length ? enHeures(plage.at(-1)[1]) : h1
    if (!vide) for (let h = h0 + 1; h <= Math.min(h1, fin); h++) if (![...j, ...abs].some((r) => enHeures(r.debut) - .3 < h && h <= enHeures(r.fin)) && !(ici && Math.abs(h - M) < .5)) filet(`ligne${i}-${h}`, x, x + l, Y(h), lum, .62)
    if (!vide && d >= auj && !e.tenu) zone(`vide${d}`, x - 6, Y(h0), l + 12, (h1 - h0) * H, `Noter un rendez-vous ${T.direJour(d, m)}`, (ev) => { const b = ev.currentTarget.getBoundingClientRect(), h = h0 + (h1 - h0) * (ev.clientY - b.top) / b.height; agir.ajouter(`${d}T${ronde(Math.floor(h * 2) / 2).slice(11)}`) }, { muet: true, k: 'vide' })
    if (vide) pose(`ferme${d}`, ferme(tout, d), { x: x + 14, y: Y(h0), t: P }, 'moyen')
    // le nom et l'heure sont centrés sur la vraie heure, exactement comme les chiffres de la colonne
    const groupes = []; for (const r of j) { const g = groupes.at(-1); if (g && Y(enHeures(r.debut)) - Y(enHeures(g[0].debut)) < 16.4) g.push(r); else groupes.push([r]) }
    const serre = groupes.some((g, k) => k && Y(enHeures(g[0].debut)) - Y(enHeures(groupes[k - 1][0].debut)) < 19), tn = serre ? 15.5 : 16.5, long_ = (n) => large(n, tn, 500)
    // sous le nom : la prestation quand il y a la place, ou « à déplacer »
    const dessous = (g, k) => { const r = g[0], suite = groupes[k + 1]; if (g.length > 1) return ''; if (aDeplacer(tout, r)) return !suite || Y(enHeures(suite[0].debut)) - Y(enHeures(r.debut)) > 38 ? 'à déplacer' : ''; return T.minutesEntre(r.debut, suite && suite[0].debut < r.fin ? suite[0].debut : r.fin) * H / 60 > 43 && prestation(tout, r) !== r.nom ? prestation(tout, r) : '' }
    // une absence : le même trait debout, plus sombre, et son nom à sa vraie heure (ou un peu plus bas, sans l'heure, si quelqu'un y est déjà écrit)
    for (const a of abs) { const y0 = Y(enHeures(a.debut)), y1 = Y(enHeures(a.fin)), c = `a${a.id}`, pris = groupes.flatMap((g, k) => { const q = Y(enHeures(g[0].debut)); return dessous(g, k) ? [q, q + 21] : [q] }); let y = y0; while (pris.some((q) => Math.abs(q - y) < 18.5) && y < y1 - 14) y += 3
      f.mots.push({ cle: `${c}-t`, filet: true, x, l: 2, y: y0, h: Math.max(6, y1 - y0 - 4), k: 'tenue', o: .45 * f.groupe }); zone(c, x - 6, y0 - 11, l + 12, Math.max(22, y1 - y0 - 2), `${T.direJour(a.debut, m)}, ${motAbsence(a)}, de ${T.direHeure(a.debut)} à ${T.direHeure(a.fin)}`, () => agir.fermeture(a), { mots: [`${c}-n`], survol: (oui) => agir.apercu(oui ? [majuscule(T.direJour(a.debut, m)), geante(a.debut), net(motAbsence(a))] : null) })
      if (y < y1 - 14 || y === y0) { const juste = y === y0, place = l - 14 - (juste ? (a.debut.endsWith('00') ? 34 : 52) : 0); const [mot, tm] = absenceQuiTient(a, place, 15.5, large, .86); pose(`${c}-n`, net(mot), { x: x + 14, y, t: tm, max: place + 4 }, 'moyen'); if (juste) pose(`${c}-h`, heure(a.debut), { d: x + l, y, t: 14 }, 'moyen') } }
    for (const [rang, g] of groupes.entries()) { const r = g[0], sous = dessous(g, rang), fin_ = g.map((q) => q.fin).sort().at(-1), p = fin_ <= m, o = p ? .72 : undefined, y = Y(enHeures(r.debut)), c = `s${r.id}`
      for (const q of g) for (const [bout, a, b, k] of morceaux(q)) f.mots.push({ cle: `s${q.id}-t${bout}`, filet: true, x, l: 2, y: Y(enHeures(a)), h: Math.max(6, T.minutesEntre(a, b) * H / 60 - 4), k: 'tenue', o: (p ? .45 : 1) * k * f.groupe })
      // (la lumière remplit le temps où l'on s'occupe de lui ; le point, l'instant présent, est à celui qui est dans le fauteuil)
      const en = g.find((q) => q.debut <= m && q.fin > m); if (en) { T.occupe(en).filter(([a]) => a <= m).forEach(([a, b], k) => { const yd = Y(enHeures(a)), yf = Math.max(yd + 1, b < m ? Y(enHeures(b)) : Y(M)); trait(`encours${en.id}${k ? 'b' : ''}`, x + 1, x + 1, yd, { y2: yf, e: .85, f: [2.1 * f.groupe, .17 * f.groupe, 3, 0], w: 5, de: { y2: yd } }) }); const yd = Y(enHeures(en.debut)), yf = Math.max(yd + 1, Y(M)); if (en.id === auFauteuil(tout)?.id) trait(`encours${en.id}-point`, x + .5, x + 1.5, yf, { e: 2.1, f: [2.7 * f.groupe, .22 * f.groupe, 3, 0], w: 5, de: { y: yd, y2: yd } }) }
      // (deux rendez-vous d'un quart d'heure se suivent : ils partagent la ligne, chacun avec son heure)
      if (g.length > 1) { const dit = g.map((q) => `${net(nomCourt(q.nom, (l - 14) / g.length - (q.debut.endsWith('00') ? 34 : 50), (n) => large(n, 15, 500)))} <span class="petite">${heure(q.debut)}</span>`).join(', '), long2 = large(g.map((q) => `${q.nom} ${T.direHeure(q.debut)}`).join(', '), 15, 500); pose(`${c}-n`, dit, { x: x + 14, y, t: long2 > l - 14 ? Math.max(12.5, 15 * (l - 16) / long2) : 15, g: 500, o, max: l - 12 }) } else { const entier = l - 14 - (r.debut.endsWith('00') ? 34 : 52), cote = !sous && aDeplacer(tout, r) && long_(nomCourt(r.nom, entier - 72, long_)) <= entier - 72 ? 72 : 0, place = entier - cote; if (cote) pose(`${c}-q`, 'à déplacer', { x: x + 22 + long_(nomCourt(r.nom, place, long_)), y, t: 13 }); pose(`${c}-n`, net(nomCourt(r.nom, place, long_)), { x: x + 14, y, t: tn, g: 500, e: -.008, o, max: place + 4 }); pose(`${c}-h`, heure(r.debut), { d: x + l, y, t: 14, o }, 'moyen') }
      if (g.length === 1) f.place(c, x + 1, x + l, y, { y2: Y(enHeures(r.fin)) - 4 })
      if (sous) pose(`${c}-q`, net(sous), { x: x + 14, b: y + 26.4, t: 14, o, max: l - 14 }, sous === 'à déplacer' ? '' : 'doux')
      zone(c, x - 6, y - 11, l + 12, Math.max(22, (enHeures(fin_) - enHeures(r.debut)) * H - 2), `${T.direJour(r.debut, m)}, ${T.direHeure(r.debut)}, ${r.nom}, ${prestation(tout, r)}`, () => agir.ouvrir(r), { mots: [`${c}-n`, `${c}-h`, `${c}-q`], k: p ? '' : 'mobile', prendre: p ? null : (ev) => agir.prendre(r, ev), survol: (oui) => agir.apercu(oui ? coeurDuClient(e, r) : null) }) }
  }
  // celui qu'on tient au bout de la souris : sa place, au quart d'heure près, et l'heure écrite dans la colonne
  if (e.tenu) { const { r, i, q, gene } = e.tenu, x = X0 + i * pas, y = Y(q), c = `s${r.id}`, long = T.minutesEntre(r.debut, r.fin); for (const z of f.mots) if (/^(s\d+-[nhq]|a\d+-[nh]|ferme.*)$/.test(z.cle) ? (z.x ?? z.d) > x - 2 && (z.x ?? z.d) < x + l + 2 && Math.abs(hauteur(z) - y) < 17 : z.cle.startsWith(`ligne${i}-`) && Math.abs(z.y - y) < 12) z.o = 0; for (const [bout, a, b, k] of morceaux({ ...r, debut: e.tenu.vers, fin: T.plusMinutes(e.tenu.vers, long) })) f.mots.push({ cle: `${c}-t${bout}`, filet: true, x, l: 2, y: y + T.minutesEntre(e.tenu.vers, a) * H / 60, h: Math.max(6, T.minutesEntre(a, b) * H / 60 - 4), k: 'tenue tenu', o: (gene ? .4 : 1) * k }); pose(`${c}-n`, net(r.nom), { x: x + 14, y, t: 16.5, g: 500, e: -.008, max: l - 14 - 56, o: gene ? .5 : undefined }); pose(`${c}-h`, heure(e.tenu.vers), { d: x + l, y, t: 14, o: gene ? .5 : undefined }, 'moyen')
    zone(c, x - 6, y - 11, l + 12, Math.max(22, long * H / 60 - 2), r.nom, () => {}, { k: 'mobile' }); f.mots = f.mots.filter((z) => !(/^heure/.test(z.cle) && Math.abs(z.y - y) < 17)); pose('tenu-heure', aligne(e.tenu.vers), { x: G - 7, y, t: 20, g: 460 }); trait('tenu', G + 54, G + 73, y, { e: .7, f: [gene ? .6 : 2.4, .28, 3, 0], w: 30 }); trait('tenu-fil', G + 73, x - 8, y, { e: .4, f: [gene ? .1 : .34, .04, 2.6, 0], w: 30, trous: derriere(f, large, G, x) }) }
  // l'instant présent : écrit à la minute près dans la colonne, il traverse la journée
  if (la) { const i = T.joursEntre(de, auj), y = Y(M); if (!e.tenu || Math.abs(Y(e.tenu.q) - y) > 17) pose('maintenant', aligne(m), { x: G - 7, y, t: 20, g: 460 }); trait('maintenant', G + 73, X0 + i * pas + l, y, { e: .5, f: [1.5 * f.groupe, .16 * f.groupe, 2.6, 0], trous: derriere(f, large, G, X0 + i * pas + l) }); trait('maintenant-point', G + 71.5, G + 72.5, y, { e: 2.6, f: [2.6 * f.groupe, .3 * f.groupe, 3, 0] }) }
}

// ----- Le mois : un jour par case ; plus la journée est remplie, plus son chiffre est gras -----
function mois(f, e, { G, D, C, col, hz, bas, lum, P }, agir) {
  const { pose, zone, filet, present } = f, { tout } = e, m = tout.maintenant, auj = T.dateDe(m), mo = e.jour.slice(0, 7), n1 = finDuMois(mo), vide = T.JOURS.indexOf(T.jourDe(`${mo}-01`)), rangs = Math.ceil((vide + n1) / 7), F1 = hz + 66, pas = Math.min(108, (bas - 50 - F1) / rangs)
  T.JOURS.forEach((j, k) => pose(`tete${k}`, majuscule(j), { x: C(k), b: hz + 45, t: P }, 'moyen'))
  for (let s = 0; s < rangs; s++) { const h = F1 + s * pas; filet(`rang${s}`, G, D, h, lum)
    for (let k = 0; k < 7; k++) { const n = s * 7 + k + 1 - vide; if (n < 1 || n > n1) continue; const d = `${mo}-${String(n).padStart(2, '0')}`, j = duJour(tout, d), x = C(k), avant = d < auj, ouvert = T.estOuvert(tout, d), fer = !ouvert && ferme(tout, d) === 'Férié', dit = j.length ? pluriel(j.length, 'rendez-vous', 'rendez-vous') : fer ? 'Férié' : ''
      if (d === auj) present('ici-mois', x, h + pas, col - 24, pas, f.groupe); f.place(`j${d}`, x, x + col - 24, h + pas, { haut: pas, mots: `compte${d}` })
      pose(`date${d}`, String(n), { x: x - 2, b: h + pas * .4537, t: 36, g: poids(tout, d), e: -.035, o: avant || (!ouvert && !j.length) ? .64 : undefined }); if (dit) pose(`compte${d}`, dit, { x, b: h + pas * .4537 + 28, t: P, o: avant ? .72 : undefined }, j.length ? 'moyen' : 'doux')
      zone(`j${d}`, x - 12, h + 1, col - 2, pas - 2, `${majuscule(T.direDate(d))}, ${dit || (ouvert ? 'rien de prévu' : 'fermé')}`, () => agir.jour(d), { mots: [`date${d}`, `compte${d}`], survol: (o) => agir.apercu(o ? coeurDe(e, d) : null), ligne: d === auj ? null : [x, x + col - 24, h + pas] }) } }
}

// ----- Au centre, sous le cœur : ce qu'on a touché, et ce qu'on peut en faire -----
const uneRangee = (f, cle, liste, { cx, y, t = 16.5, air = 36, g = 480 }, large) => { const l = liste.map((a) => (a.html ? a.l : large(a.mot, t) + (a.signe ? t + 9 : 0))), total = l.reduce((a, b) => a + b, 0) + air * (liste.length - 1); let x = cx - total / 2; liste.forEach((a, i) => { const c = `${cle}-${a.cle}`; f.pose(c, a.signe ? geste(a.signe, net(a.mot)) : a.html ?? net(a.mot), { x, y, t, g, i: a.html ? a.l : undefined }, a.k ?? ''); f.zone(c, x - 14, y - 22, l[i] + 28, 44, a.nom ?? a.mot, a.faire, { mots: [c], lien: a.lien, choisi: a.choisi, survol: a.survol, inactif: a.inactif }); if (a.choisi) f.trait(`${cle}-choix`, x + l[i] / 2 - 11, x + l[i] / 2 + 11, y + 17); x += l[i] + air }) }
// (trop large pour l'écran : la rangée passe à la ligne ; elle rend le nombre de lignes. « egal » : jamais un mot tout seul sur la dernière)
const rangee = (f, cle, liste, o, large) => { const { max = 1e9, t = 16.5, air = 36 } = o, l = [[]]; let n = 0; for (const a of liste) { const w = large(a.html ? a.nom : a.mot, t) + (a.signe ? t + 9 : 0); if (l.at(-1).length && n + air + w > max) { l.push([]); n = 0 } l.at(-1).push(a); n += w + (l.at(-1).length > 1 ? air : 0) } if (o.egal && l.at(-1).length === 1 && l.at(-2)?.length > 2) l.at(-1).unshift(l.at(-2).pop()); l.forEach((x, i) => uneRangee(f, cle, x, { ...o, y: o.y + i * 44 }, large)); return l.length }
// « 2 h 30, jusqu'à 11 h 30, pose de 10 h à 10 h 45 ». (trop long pour l'écran : la durée s'en va, la pose reste)
export const direDureeDe = (r, max, t, large) => { const a = `${T.direDuree(T.minutesEntre(r.debut, r.fin))}, `, b = `jusqu’à ${T.direHeure(r.fin)}`, p = T.direLaPose(r); return !p ? a + b : large(`${a}${b}, ${p}`, t) <= max ? `${a}${b}, ${p}` : `${b}, ${p}` }
export function client(f, e, r, { cx, y, max }, agir) {
  const { tout } = e, p = prestation(tout, r), duree = T.minutesEntre(r.debut, r.fin), passe = r.fin <= tout.maintenant
  f.pose('centre1', net(p), { x: cx, b: y, t: 20, g: 500, e: -.012, max }, 'c'); f.pose('centre2', aDeplacer(tout, r) ? 'À déplacer : vous avez fermé à cette heure-là' : direDureeDe(r, max, 15.5, agir.large), { x: cx, b: y + 27, t: 15.5, max }, 'c moyen')
  // sa note, pour le patron seul : on la touche pour l'écrire dans la barre ; quand il n'y en a pas, la même place le propose
  const mot = r.note ? net(r.note) : 'Écrire une note', l = Math.min(max, agir.large(mot, 15.5)), n = Math.min(3, Math.ceil(agir.large(mot, 15.5) / max)), yA = y + 90 + 22 * n
  f.pose('centre3', mot, { x: cx, b: y + 66, t: 15.5, i: 22, max, lignes: n > 1 }, 'c moyen'); f.zone('note', cx - l / 2 - 14, y + 42, l + 28, 18 + 22 * n, r.note ? `Changer la note : ${r.note}` : 'Écrire une note', () => agir.ecrireLaNote(r), { mots: ['centre3'] })
  rangee(f, 'agir', [r.telephone && { cle: 'appeler', signe: 'appeler', mot: e.numero ? r.telephone : 'Appeler', nom: `Appeler ${r.nom}`, lien: agir.tactile ? `tel:${r.telephone.replaceAll(' ', '')}` : null, faire: () => agir.appeler(r) }, !passe && { cle: 'deplacer', signe: 'bouger', mot: 'Déplacer', faire: () => agir.deplacer(r) }, { cle: 'corriger', signe: 'corriger', mot: 'Corriger', faire: () => agir.corriger(r) }, !passe && { cle: 'annuler', signe: 'croix', mot: 'Annuler', faire: () => agir.annuler(r) }, agir.conversation?.(r) && { cle: 'relire', signe: 'relire', mot: 'Relire l’appel', faire: agir.conversation(r) }].filter(Boolean), { cx, y: yA, max: max + 30, egal: true }, agir.large)
}
// Déplacer, noter quelqu'un, lire un message, répondre à ECHOID : la même place, la même lecture.
export function ouvrirFoyer(f, e, { cx, hz, y, bas, max, tel = false, serre = false }, agir) {
  const o = e.foyer, large = agir.large, lum = { cx, hz, tel }
  if (o.genre === 'reponse') { const g = o.dit.length > 70 ? 18 : tel ? 19 : 21, h = 29 * Math.ceil(large(o.dit, g, 500) / max), n = o.note ? Math.ceil(large(o.note, 15.5) / max) : 0; f.pose('centre1', net(o.dit), { x: cx, b: y, t: g, i: 29, g: 500, e: -.012, max, lignes: true }, 'c'); if (n) f.pose('centre2', net(o.note), { x: cx, b: y + h, t: 15.5, i: 22, max, lignes: true }, 'c moyen'); const y2 = y + h + (n ? 10 + 22 * n : 14)
    if (o.options) { o.options.forEach((a, i) => { const yy = y2 + i * 46; f.pose(`option${i}`, net(a.mot), { x: cx, y: yy + 8, t: 17, g: 500, max }, 'c'); f.zone(`option${i}`, cx - max / 2, yy - 14, max, 44, a.mot, a.faire, { mots: [`option${i}`] }) }); return }
    rangee(f, 'agir', o.gestes, { cx, y: y2 + 20, t: 17.5, air: 48, g: 520, max }, large); return }
  if (o.genre === 'message') { const q = o.message, w = Math.min(max, 460), h = 27 * Math.max(1, Math.ceil(large(q.texte, 18) / w + .12)); f.pose('centre1', net(q.texte), { x: cx, b: y, t: 18, i: 27, g: 450, max: w, lignes: true }, 'c'); rangee(f, 'agir', o.gestes, { cx, y: y + h + 30, air: 32, max }, large); return }
  // une question dont ECHOID n'avait pas la réponse : la ligne pour répondre est juste sous le cercle où la question s'écrit
  if (o.genre === 'question') { const q = o.question.question, l = Math.min(max, 460), petit = tel ? 14.5 : 15.5, autres = serre ? [] : o.autres.map((a) => ({ ...a, k: 'moyen' })), large_ = max + 30, air = tel ? 28 : 36
    // ce qui est sous la ligne garde sa place ; la question, puis la réponse, se partagent le reste
    let rangs = autres.length ? 1 : 0, place = 0; for (const a of autres) { const w = large(a.mot, 16) + 25; if (place && place + air + w > large_) { rangs++; place = w } else place += (place ? air : 0) + w }
    const fin = serre ? 36 : 28 + (o.joints.length ? 24 : 0) + 92 + 44 * (rangs - 1), reste = bas - (serre ? 62 : tel ? 56 : 74) - y - fin - 24 - (tel ? 17 : 12)
    const corps = [[18, 27], [16.5, 24.5], [15, 22], [13.8, 19.5]], nq = ([t]) => agir.lignes(q, t, max * .97), juste = reste - 6 - (serre ? 0 : 27), sans = !f.auCoeur && !serre && !corps.some((c) => nq(c) * c[1] <= juste), dispo = juste + (sans ? 28 : 0), [tq, iq] = corps.find((c) => nq(c) * c[1] <= dispo) ?? corps.at(-1), lq = f.auCoeur ? 0 : Math.min(nq([tq]), Math.max(2, Math.floor(dispo / iq))), hq = lq ? lq * iq + 6 : 0
    if (lq) { let m = q; while (agir.lignes(m, tq, max * .97) > lq) m = m.replace(/\s*\S+$/, '').replace(/…$/, '') + '…'; f.pose('centre1', entiere(m), { x: cx, b: y, t: tq, i: iq, g: 450, max, lignes: true }, 'c') }
    const forme = () => { const dit = agir.reponse(), [grand, moins] = tel ? [20, 17] : [22, 18], t = large(dit, grand) > 1.9 * l ? moins : grand; return { t, n: Math.min(Math.max(serre ? 1 : 2, Math.floor((reste + (sans ? 28 : 0) - hq) / (t * 1.36)) + 1), 6, agir.lignes(dit, t, l)) } }, { t, n } = forme(), i = Math.round(t * 1.36)
    f.champ = { x: cx - l / 2, y: y + hq + (tel ? 17 : 12), l, t, i, n, forme }; let h = f.champ.y + i * (n - 1) + 24; f.filet('champ1-f', cx - l / 2, cx + l / 2, h, lum, 1.6); if (e.ecoute && tel) f.pose('ecoute', 'Je vous écoute…', { x: cx, y: f.champ.y, t: 18, o: e.entendu ? 0 : undefined }, 'c moyen')
    // (le clavier du téléphone est ouvert : il ne reste que ce qu'on écrit, et de quoi le noter)
    if (!serre) { if (!sans) { f.pose('centre2', 'ECHOID le dira aux prochains clients.', { x: cx, b: h + 28, t: petit }, 'c moyen'); h += 28 } if (o.joints.length) { f.pose('centre3', net(`Pour prévenir : ${o.joints.join(' ; ')}`), { x: cx, b: h + 24, t: petit, max: max + 60 }, 'c moyen'); h += 24 } }
    rangee(f, 'agir', o.gestes, { cx, y: h + (serre ? 36 : 46), t: 17.5, air: 48, g: 520 }, large); if (!serre) rangee(f, 'plus', autres, { cx, y: h + 92, t: 16, air, max: large_, egal: true }, large); return }
  // une prestation, un jour, une heure : on touche, ça avance
  let yy = y; f.pose('centre1', net(o.titre), { x: cx, b: yy, t: tel ? 18.5 : 20, g: 500, e: -.012, max }, 'c')
  if (!tel && o.etape !== 'qui') { const x = cx + large(o.titre, 20, 500) / 2 + 26; f.pose('refermer', icone(SIGNES.croix, 15), { x, y: yy - 6.5, i: 15 }, 'c moyen'); f.zone('refermer', x - 22, yy - 28.5, 44, 44, 'Laisser comme c’est', () => agir.fermer(), { mots: ['refermer'] }) }
  if (o.etape === 'quoi') { const dehut = yy + 38, max_ = Math.max(3, Math.floor((bas - 74 - dehut) / 42)), n = o.choix.length, suite = n > max_, de = o.de ?? 0, vus = suite ? o.choix.slice(de, de + max_ - 1) : o.choix; if (suite) vus.push({ mot: de + max_ - 1 < n ? 'La suite' : 'Le début', dit: '', faire: () => { o.de = de + max_ - 1 < n ? de + max_ - 1 : 0; agir.redire() } })
    vus.forEach((a, i) => { const h = dehut + i * 42; f.pose(`choix${i}`, net(a.mot), { x: cx - 150, b: h + 12, t: 18.5, g: 500, max: 220 }); if (a.dit) f.pose(`choix${i}-d`, a.dit, { d: cx + 150, b: h + 12, t: 15 }, 'moyen'); f.filet(`choix${i}-f`, cx - 150, cx + 150, h + 28, lum, .8); f.zone(`choix${i}`, cx - 164, h - 14, 328, 42, a.mot, a.faire, { mots: [`choix${i}`] }) }); return }
  // une durée : quatre par ligne ; celle d'aujourd'hui est soulignée, et le client suivant dit pourquoi ça s'arrête là
  if (o.etape === 'duree') { if (o.dit) { yy += 27; f.pose('centre2', net(o.dit), { x: cx, b: yy, t: 15.5, max }, 'c moyen') } const n = o.choix.length, rang = n > 8 ? 4 : n > 4 ? Math.ceil(n / 2) : n, pl = Math.min(92, max / 4)
    o.choix.forEach((a, i) => { const s = Math.floor(i / rang), x = cx + (i % rang - ((n > 8 ? 4 : Math.min(rang, n - s * rang)) - 1) / 2) * pl, h = yy + 48 + s * 44, c = `duree${i}`; f.pose(c, net(a.mot), { x, y: h, t: 17, g: a.choisi ? 560 : 460 }, 'c'); f.zone(c, x - pl / 2 + 2, h - 22, pl - 4, 44, a.mot, a.faire, { mots: [c], choisi: a.choisi, survol: (oui) => agir.apercu(oui ? a.apercu : null) }); if (a.choisi) f.trait('duree-choix', x - 11, x + 11, h + 17) }); return }
  if (o.etape === 'qui') { f.filet('champ1-f', cx - 170, cx + 170, yy + 74, lum, 1.5); f.filet('champ2-f', cx - 170, cx + 170, yy + 128, lum, 1.5); f.champs = { x: cx - 170, l: 340, y: [yy + 53, yy + 107] }; const l = o.connus.slice(0, tel ? 1 : 3); l.forEach((a, i) => { f.pose(`connu${i}`, net(a.mot), { x: cx, y: yy + 152 + i * 34, t: 16 }, 'c moyen'); f.zone(`connu${i}`, cx - 170, yy + 135 + i * 34, 340, 34, a.mot, a.faire, { mots: [`connu${i}`] }) }); rangee(f, 'agir', o.gestes, { cx, y: yy + 162 + l.length * 30, t: 17.5, air: 44, g: 520 }, large); return }
  yy += tel ? 38 : 42; rangee(f, 'jour', o.jours, { cx, y: yy, t: tel ? 15.5 : 16.5, air: tel ? 22 : 26 }, large); yy += 46
  // les heures possibles. Peu de choix : elles se suivent. Beaucoup : une ligne par heure, une colonne par quart d'heure
  if (!o.heures.length) { f.pose('centre2', 'Aucune place assez longue ce jour-là.', { x: cx, y: yy + 20, t: 16 }, 'c moyen'); return }
  const pl = Math.min(82, max / 4), une = (m, x, y_, ph) => { const c = `libre${m}`; f.pose(c, heure(m), { x, y: y_, t: 17, g: 460 }, 'c'); f.zone(c, x - pl / 2 + 2, y_ - ph / 2, pl - 4, ph, T.direHeure(m), () => o.prendre(m), { mots: [c], survol: (oui) => agir.apercu(oui ? o.apercu(m) : null) }) }
  if (o.heures.length <= 8) { const n = o.heures.length > 4 ? Math.ceil(o.heures.length / 2) : o.heures.length; o.heures.forEach((m, i) => { const rang = Math.floor(i / n), dans = Math.min(n, o.heures.length - rang * n); une(m, cx + (i % n - (dans - 1) / 2) * pl, yy + 12 + rang * 42, 42) }); return }
  let heures = o.heures; const compte = (l) => new Set(l.map((m) => m.slice(11, 13))).size, fin = bas - 66, mini = agir.tactile ? 33 : 22
  if ((fin - yy) / compte(heures) < mini) { const [a, b] = [heures.filter((m) => m.slice(11, 13) < '13'), heures.filter((m) => m.slice(11, 13) >= '13')]; if (a.length && b.length) { o.moment ??= 'matin'; heures = o.moment === 'matin' ? a : b; rangee(f, 'moment', [['matin', 'Le matin'], ['soir', 'L’après-midi']].map(([cle, mot]) => ({ cle, mot, choisi: o.moment === cle, faire: () => { o.moment = cle; agir.redire() } })), { cx, y: yy - 4, t: 15.5, air: 30 }, large); yy += 34 } }
  const lignes = [...new Set(heures.map((m) => m.slice(11, 13)))], ph = Math.min(38, (fin - yy) / lignes.length); lignes.forEach((h, i) => { for (const m of heures) if (m.slice(11, 13) === h) une(m, cx + pl * (Number(m.slice(14, 16)) / 15 - 1.5), yy + 12 + i * ph, ph) })
}
