// L'application du patron. Le trou noir tourne derrière ; devant, les mots. Une seule idée : ce qu'on touche s'écrit au cœur, et ce qu'on peut en faire juste dessous.
// L'agenda est le seul juge (AGENDA/patron.sql) : ici, on montre ce qu'il dit et on lui demande.
import { auFauteuil, BASE, coeurDe, coeurDuClient, debutSemaine, duJour, echelleHaute, finDuMois, journeeFinie, ordinateur, prestation, prochain } from './agenda.js'
import * as Dictee from './dictee.js'
import { geante, icone, mots as enMots, net, nomCourt, phraseQuiTient, SIGNES } from './ecriture.js'
import { feuille } from './agenda.js'
import { joli } from './elements.js'
import { oreille } from './espace/oreille.js'
import { reprendre, seReconnaitre, surveiller } from './alertes.js'
import { ancienneIcone, appareil, noirAffiche, relais } from './appareil.js'
import { direCorrection, direFait, enAttente, lireMessage } from './journal.js'
import { creerMonde } from './lumiere/monde.js'
import { creerMots } from './mots.js'
import { coeurDePage, creerPages, ECRANS } from './pages.js'
import { avancer, CALME, ressort } from './mouvement.js'
import { comprendre } from './phrases.js'
import { demander, demanderLaCleAvec, enLigne, exemple, Souci } from './porte.js'
import * as T from './temps.js'

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), corps = document.body, pause = (ms) => new Promise((r) => setTimeout(r, ms)), souris = matchMedia('(hover: hover) and (pointer: fine)')
if (Q.has('grand')) { moveTo(0, 0); resizeTo(screen.availWidth, screen.availHeight) }                          // ouverte par son icône
if (Q.has('petit')) resizeTo(393 + outerWidth - innerWidth, Math.min(852 + outerHeight - innerHeight, screen.availHeight))   // la même, à la taille d'un téléphone
const mots = creerMots($('mots'), $('touches')), fige = Q.has('fige'), MARGES = Q.get('marges')?.split(',').map(Number)
let tout = null, heureRecue = '', recu = 0, monde = null, telephone = null, moduleTelephone = null, prete = false, conversations = null, souci = '', contenu = ''
// ce qu'on regarde
const e = { ici: ECRANS[Q.get('ecran')] ? Q.get('ecran') : 'agenda', vue: Q.get('v') ?? 'jour', jour: '', choisi: null, libre: true, foyer: null, apercu: null, annonce: null, numero: false, haut: null, ecrit: false, exemple: '', avis: null, tenu: null, tournee: false, reste: false, neuf: null, repli: 0, plus: 0, glisse: null, ligne: null, revue: null, repos: false, ecoute: false, entendu: false, get tout() { return tout } }
const recevoir = (t) => { tout = t; heureRecue = t.maintenant; recu = performance.now() - 1000 * (t.secondes ?? 0); const c = JSON.stringify({ ...t, maintenant: 0, secondes: 0 }); if (c !== contenu) { contenu = c; pages?.perimer(); if (conversations) rangerLesAppels() } }, maintenant = () => (fige ? heureRecue : T.plusMinutes(heureRecue, Math.floor((performance.now() - recu) / 60_000)))

// ——— La taille : tout se compte en points ; l'écran validé en fait 1920 sur 1080 ———
const signe = (await (await fetch('images/signe-seul.svg')).text()), nom = (await (await fetch('images/nom.svg')).text())
const dessin = (svg, t, r) => svg.replace('<svg ', `<svg style="height:calc(${t} * var(--p));width:calc(${(t * r).toFixed(2)} * var(--p))" `), signeHtml = (t) => dessin(signe, t, 1340 / 660), marque = (a, b, air) => `<span class="marque" style="gap:calc(${air} * var(--p))">${signeHtml(a)}${dessin(nom, b, 1792.3 / 166.1)}</span>`
const largeurs = new Map(), regle = Object.assign(document.createElement('div'), { className: 'mesure', ariaHidden: 'true' }); $('mots').append(regle)
// la place que prend une phrase, en points
function large(texte, taille_, g = 450) { const S = t?.S ?? 1, c = `${texte}|${g}|${taille_}|${S}`; let l = largeurs.get(c); if (l === undefined) { regle.innerHTML = `<span class="texte" style="font-size:${taille_ * S}px;font-weight:${g}">${enMots(net(texte))}</span>`; l = regle.firstChild.getBoundingClientRect().width / S; if (largeurs.size > 900) largeurs.clear(); largeurs.set(c, l) } return l }
// combien de lignes prend ce qu'on écrit dans un champ de cette largeur
function lignes(texte, taille_, l) { regle.innerHTML = `<div style="width:${l * t.S}px;font-size:${taille_ * t.S}px;line-height:20px;white-space:pre-wrap;overflow-wrap:break-word"></div>`; regle.firstChild.textContent = texte; return Math.max(1, Math.round(regle.firstChild.offsetHeight / 20)) }
function mesurer(html, taille_) { const S = t?.S ?? 1, c = `${html}|${taille_}|${S}`; let l = largeurs.get(c); if (l === undefined) { regle.innerHTML = `<span class="texte heure" style="font-size:${taille_ * S}px">${html}</span>`; l = regle.firstChild.getBoundingClientRect().width / S; largeurs.set(c, l) } return l }
function taille() {
  const W = innerWidth, H = innerHeight, tel = W < 960 || (W < 1100 && H > W)
  const S = tel ? Math.min(W / 393, W > 560 ? 1.3 : 1.12, Math.max(.8, H / 600)) : Math.max(.8, Math.min(W / 1920, H / 1000)), [haut, pied] = MARGES ?? appareil?.marges.map((v) => v / S) ?? ['Top', 'Bottom'].map((c) => parseFloat(getComputedStyle($('marges'))[`padding${c}`]) / S), monte = tel ? (appareil ? appareil.clavier : visualViewport ? H - visualViewport.height : 0) / S : 0
  return { tel, S, L: W / S, H: H / S, large, mesurer, signe: signeHtml, marque: tel ? marque(18, 8.5, 9) : marque(25, 11.5, 13), haut: Math.max(12, haut), pied, clavier: monte > 110 ? monte : 0 }
}

// ——— Peindre : on dit où tout se trouve ; les mots et la lumière y vont d'eux-mêmes ———
// La page suit le moment. Au cœur, toujours le prochain client. Quand la journée est finie, la page se tourne toute seule sur celle du prochain client ;
// si quelqu'un réserve encore pour aujourd'hui, elle revient. (reste : il a voulu rester sur aujourd'hui)
function suivreLeMoment(auj) {
  const p = prochain(tout), fini = journeeFinie(tout), avant = e.jour; if (!fini) e.reste = false
  if (e.tournee && (!fini || !p || e.vue !== 'jour')) { e.tournee = false; e.jour = auj }
  if (e.vue === 'jour' && fini && p && (e.tournee || e.jour === auj && !e.reste)) { e.tournee = true; e.jour = T.dateDe(p.debut) }
  e.choisi = (p && T.dateDe(p.debut) === e.jour ? p : e.jour === auj ? auFauteuil(tout) ?? p : null)?.id ?? null; return Math.sign(T.joursEntre(avant, e.jour))
}
// Quand l'arche change de place après un moment de repos, la carte graphique a deux cents petites images à préparer : on les prépare immobiles pendant que les anciens mots
// s'effacent, puis la lumière et les mots partent au même instant. Si on enchaîne, tout est déjà prêt : on part tout de suite.
let retenu = null, voyage = -1e9
function lancer() { const f = retenu; retenu = null; if (f) { mots.partez(); f() } }
async function preparerPuis(f) { retenu = f; for (let i = 0; i < 5 && retenu === f; i++) await new Promise(requestAnimationFrame); if (retenu === f) lancer() }
let t = null, appui = 0, attend = null, sous = null, derniere = null
function peindre(o = {}) {
  if (!tout || !monde) return
  if ((appui && performance.now() - appui < 3000 || defil.actif) && !o.force) { attend = { ...attend, ...o }; return }
  lancer(); attend = null; tout.maintenant = maintenant(); const auj = T.dateDe(tout.maintenant); if (!e.jour) e.jour = auj
  const surAgenda = e.ici === 'agenda'; if (surAgenda ? derniere?.monde.vue !== e.vue || !e.exemple : false) e.exemple = EXEMPLES()
  if (e.libre && surAgenda) { const s = suivreLeMoment(auj); if (s && prete && derniere?.monde.vue === e.vue && !o.sens) { o = { ...o, sens: [34 * s, 0], w: 14, retard: 5, vite: true, leger: false }; monde.courant(s > 0 ? 3.4 : .35) } }
  if (e.choisi && !tout.agenda.some((r) => r.id === e.choisi && r.statut === 'confirmé' && (e.libre || e.neuf || T.dateDe(r.debut) === e.jour))) e.choisi = null
  const n = taille(), neuf = !t || n.S !== t.S || n.L !== t.L || n.H !== t.H || n.haut !== t.haut || n.pied !== t.pied; if (t && n.tel !== t.tel) return location.reload(); t = n; if (neuf) { mots.S = t.S; $('ecran').style.setProperty('--p', `${t.S}px`); monde.cadrer({ L: t.L, H: t.H, ppt: t.S * devicePixelRatio }); if (!t.tel) { const v = echelleHaute(t.H); setTimeout(() => monde.preparer(Object.entries(BASE).map(([vue, [h, r]]) => ({ vue, horizon: h * v, rayon: r * v }))), prete ? 400 : 2600) } }
  agir.avant = e.vue === 'jour' ? e.jour > premier() : e.vue === 'semaine' ? debutSemaine(auj, e.jour) > premier() : e.jour.slice(0, 7) > premier().slice(0, 7)
  const f = e.repos ? auRepos() : surAgenda ? (t.tel ? telephone : ordinateur)(e, t, agir) : pages.feuille(t); if (!e.repos) { poserAvis(f); if (surAgenda) { poserLeNeuf(f, o); poserLaRevue(f) } }
  const direct = o.direct || neuf || CALME.matches, avant = derniere?.monde, bouge = !direct && avant && (avant.horizon !== f.monde.horizon || avant.rayon !== f.monde.rayon), passage = bouge ? { de: [avant.horizon, avant.rayon], a: [f.monde.horizon, f.monde.rayon], cx: t.L / 2, sol: f.sol } : null; for (const z of f.traits) z.sol = z.y > f.monde.horizon
  const arme = bouge && performance.now() - voyage > 4500 && !o.doigt; if (bouge) voyage = performance.now()
  mots.ecrire(f.mots, { ...o, direct, monde: passage, arme }); if (!o.doigt) { mots.toucher(f.zones); lierLeVerre(f) }
  const eclairer = () => { if (f.entre) monde.entre(f.entre); else monde.aller(f.monde, direct)
    monde.traits(sous ? [...f.traits, sous] : f.traits, direct, bouge ? avant.horizon - f.monde.horizon : 0); monde.pieces(f.pieces, direct); monde.lueurs(f.lueurs, direct); if (!o.leger) masquer(direct); perle() }
  if (arme) { monde.courant(2.4); preparerPuis(eclairer) } else eclairer(); if (neuf && f.petite) setTimeout(() => derniere?.petite && monde.preparer([derniere.monde, derniere.petite]), prete ? 400 : 2600)
  const b = f.barre, s = $('dire').style; for (const [k, v] of [['left', b.x], ['top', b.y - 22], ['width', b.l], ['height', 44], ['fontSize', b.t]]) s[k] = `${v * t.S}px`; $('dire').classList.toggle('la', e.ecrit && (!t.tel || !e.foyer) && !(ECRANS[e.ici]?.grand)); $('dire').classList.toggle('milieu', !!b.milieu); $('dire').classList.toggle('ecoute', !!e.ecoute && e.ici === 'agenda'); $('phrase').placeholder = e.note ? 'Une note, pour vous seul' : t.tel ? 'Écrivez-lui' : ''
  const c = f.champs; $('qui').hidden = !c; if (c) ['qui-nom', 'qui-tel'].forEach((id, i) => Object.assign($(id).style, { left: `${c.x * t.S}px`, top: `${(c.y[i] - 22) * t.S}px`, width: `${c.l * t.S}px`, height: `${44 * t.S}px`, fontSize: `${21 * t.S}px` }))
  const r = f.champ, z = $('reponse'); z.hidden = !r; if (r) { Object.assign(z.style, { left: `${r.x * t.S}px`, top: `${(r.y - r.i / 2) * t.S}px`, width: `${r.l * t.S}px`, height: `${r.i * r.n * t.S}px`, fontSize: `${r.t * t.S}px`, lineHeight: `${r.i * t.S}px` }); z.style.setProperty('--demi', `${r.l * t.S / 2}px`); z.classList.toggle('ecoute', e.ecoute) } derniere = f
}
const masquer = (direct) => monde.masquer(e.ici === 'agenda' ? mots.boites() : [...mots.boites(), ...pages.boites(t)], direct)
// la perle fait le tour de l'anneau pendant l'heure qui précède le client
// (quand on a vu la perle descendre jusqu'à l'heure du client, sa lumière passe dans l'horizon, une seule fois : il doit être là)
let vue = null, salue = null
function perle() { const p = prochain(tout), d = p ? T.minutesEntre(heureRecue, p.debut) - (fige ? 0 : (performance.now() - recu) / 60_000) : 99; if (p && p.id !== salue && vue?.id === p.id && vue.d > 0 && d <= 0 && d > -.5) { salue = p.id; monde.arrivee() } vue = p && { id: p.id, d }; if (d > 60 || d < 0) monde.perle(0, 0); else monde.perle((1 - d / 60) * Math.PI) }
const premier = () => { const auj = T.dateDe(tout.maintenant), a = T.plusJours(auj, -14), b = `${auj.slice(0, 7)}-01`; return a < b ? a : b }

// ——— Le verre et les lignes répondent à la main ———
function lierLeVerre(f) {
  for (const z of f.zones) { if (z.verre) { const avant = z.survol; z.survol = (o) => { monde.toucher(z.verre, { survol: o }); avant?.(o) }; z.presser = (o) => monde.toucher(z.verre, { presse: o }) } if (z.ligne) { const avant = z.survol; z.survol = (o) => { ligneSous(o ? z.ligne : null); avant?.(o) } } }
}
let finLigne = 0
function ligneSous(l) { clearTimeout(finLigne); if (l) sous = { cle: 'survol', x: l[0], x2: l[1], y: l[2], e: .5, f: [1.15, .17, 3, 0], sol: true, suit: true, voyage: true }; else { finLigne = setTimeout(() => { sous = null; tracer() }, 70); return } tracer() }
const tracer = () => { if (derniere) monde.traits(sous ? [...derniere.traits, sous] : derniere.traits) }
let finApercu = 0
function apercevoir(c) { if (!souris.matches || e.tenu) return; clearTimeout(finApercu); finApercu = setTimeout(() => { if (JSON.stringify(e.apercu) === JSON.stringify(c)) return; e.apercu = c; peindre({ leger: true, w: 22 }) }, c ? 45 : 170) }

// ——— Ce qu'on peut faire ———
const oublier = () => { if (e.foyer?.question) { laisserLaDictee(); $('reponse').value = '' } laisserLeNeuf(); laisserLaRevue(); if (defil.actif) { defil.n++; defil.actif = false; e.repli = Math.round(e.repli) } if (e.avis && !e.avis.defaire) { clearTimeout(finAvis); e.avis = null } e.foyer = null; e.apercu = null; e.numero = false; sous = null; clearTimeout(finApercu) }
const aller = (d) => { e.jour = d; e.tournee = false; e.reste = d === T.dateDe(tout.maintenant) }
// ——— Au téléphone, la liste pousse l'horizon : l'arche se fait petite, toujours entière, et toute la journée se découvre ———
// Un seul nombre mène tout : de combien on a poussé (T : l'arche est petite ; au-delà, la liste continue). Le doigt le tient ; quand il lâche, un ressort finit le geste.
const defil = { actif: false, r: ressort(0, 13), T: 1, max: 0, t: 0, n: 0 }
// (la semaine glisse de la même façon, sans toucher à l'arche : elle est déjà petite)
const deploye = () => defil.semaine ? e.glisse ?? 0 : (e.repli || 0) * defil.T + (e.repli >= 1 ? e.plus : 0)
function placerLeDefil(s, touches = false) { const { T, max } = defil; if (defil.semaine) { e.glisse = Math.min(max, Math.max(0, s)); peindre({ direct: true, leger: true, doigt: !touches, force: true }); return } const x = s < 0 ? s * .3 : s > T + max ? T + max + (s - T - max) * .3 : s; e.repli = Math.min(1, Math.max(0, x / T)); e.plus = Math.max(0, x - T); peindre({ direct: true, leger: true, doigt: !touches, force: true }) }
function saisirLeDefil() { const f = derniere?.defil; if (!t?.tel || !f || e.foyer || e.ecrit) return false; if (e.vue === 'semaine') { if (!f.semaine || !f.max) return false; defil.n++; Object.assign(defil, { actif: true, semaine: true, T: 0, max: f.max }); e.glisse = f.plus; return true } if (e.vue !== 'jour' || !(f.cache || e.repli)) return false; defil.n++; Object.assign(defil, { actif: true, semaine: false, T: Math.max(40, f.T), max: f.max }); return true }
function lacherLeDefil(but, vitesse = 0) {
  const n = ++defil.n, r = defil.r; r.x = deploye(); r.v = vitesse; r.but = but; defil.t = performance.now(); if (CALME.matches) r.x = but
  let poses = false                                                                                   // (presque arrivée : ce qui se touche est déjà à sa nouvelle place)
  const pas_ = (h) => { if (n !== defil.n) return; const bouge = r.x !== but && avancer(r, Math.min(.05, Math.max(.001, (h - defil.t) / 1000))); defil.t = h; if (bouge && Math.abs(r.x - but) > .25) { const pres = !poses && Math.abs(r.x - but) < 16; poses ||= pres; placerLeDefil(r.x, pres); requestAnimationFrame(pas_) } else { placerLeDefil(but); defil.actif = false; const o = attend; peindre({ direct: true, force: true }); if (o) peindre(o) } }; requestAnimationFrame(pas_)
}
const depuis = (d) => ({ jour: 0, semaine: 1, mois: 2 })[d]
const agir = {
  large: (x, s) => large(x, s, 480), reponse: () => $('reponse').value, lignes, get tactile() { return !souris.matches }, avant: true,
  // passer d'un écran à l'autre. (le bouton « retour » du téléphone ramène à l'agenda)
  ecran(nom, retour = false) {
    if (nom === e.ici) { if (!pages.fermer() && (e.foyer || e.ecrit)) fermer(); return }
    const avant = e.ici; laisserLaDictee(); if (e.ecrit) rangerLaBarre(); oublier(); e.annonce = null; e.haut = null; e.repli = e.plus = 0; if (avant !== 'agenda') pages.quitter(avant); else if (!retour && !fige) history.pushState({ ecran: nom }, '')
    e.ici = nom; e.exemple = ''; if (nom !== 'agenda') { pages.perimer(); const l = pages.exemples(t); e.exemple = l[Math.floor(Math.random() * l.length)] ?? '' } else e.libre = true
    peindre(t.tel ? { w: 14, sens: [0, 12], retard: 10, attente: 75 } : { w: 11, sens: [0, nom === 'agenda' ? -12 : 12], retard: 10, attente: 170 })
  },
  fermer: () => fermer(), lire: () => lire(), redire: () => peindre({ w: 17, vite: true }),
  // la grande arche (0) ou la petite (1)
  replier(p) { if (saisirLeDefil()) lacherLeDefil(p ? defil.T : 0) },
  menu() { const la = e.foyer?.genre === 'menu'; chezLAgenda(); oublier(); if (!la) e.foyer = { genre: 'menu' }; peindre({ w: 17, vite: true, retard: 10 }) },
  rappels() { const la = e.foyer?.genre === 'rappels'; chezLAgenda(); oublier(); if (!la) e.foyer = { genre: 'rappels' }; peindre({ w: 17, vite: true, retard: 10 }) },
  suite(de) { if (!e.foyer) return; e.foyer = { ...e.foyer, de }; peindre({ w: 17, sens: [0, de ? 12 : -12], vite: true, retard: 10 }) },
  vue(v) { if (e.ici !== 'agenda') { e.vue = v; return agir.ecran('agenda') } if (v === e.vue && !e.foyer) return; const loin = depuis(v) - depuis(e.vue); oublier(); e.vue = v; e.haut = null; e.repli = e.plus = 0; e.glisse = null; if (v === 'jour' && T.joursEntre(T.dateDe(tout.maintenant), e.jour) === 0) e.libre = true; peindre(t.tel ? { w: 14, sens: [0, 12], retard: 14, attente: 75 } : { w: 11, sens: [0, loin > 0 ? 16 : -12], retard: 13, attente: 170 }); if (v === 'semaine') montrerLeGeste() },
  jour(d) { oublier(); e.repli = e.plus = 0; aller(d); e.libre = true; e.haut = null; const change = e.vue !== 'jour'; e.vue = 'jour'; peindre(change ? (t.tel ? { w: 14, sens: [0, 12], retard: 14, attente: 75 } : { w: 11, sens: [0, -12], retard: 13, attente: 170 }) : { sens: [18, 0] }) },
  // (au téléphone, la fiche de quelqu'un qu'on touche dans la semaine s'ouvre sans quitter la semaine : on la referme, le calendrier revient)
  ouvrir(r) { const reste = t.tel && e.ici === 'agenda' && e.vue === 'semaine'; oublier(); e.repli = e.plus = 0; aller(T.dateDe(r.debut)); e.choisi = r.id; e.libre = false; e.haut = null; if (!reste) e.vue = 'jour'; if (t.tel) e.foyer = { genre: 'client', id: r.id }; peindre(reste ? { w: 17, sens: [0, 8], vite: true, depuis: { coeur3: `s${r.id}-n` } } : { w: 11, sens: [0, -12], retard: 13, attente: t.tel ? 75 : 170 }) },
  naviguer(s) {
    const auj = T.dateDe(tout.maintenant), avant = e.jour; oublier(); e.libre = true; e.haut = null; e.plus = 0; e.glisse = null
    if (e.vue === 'jour') aller(T.plusJours(e.jour, s)); else if (e.vue === 'semaine') e.jour = T.plusJours(debutSemaine(auj, e.jour), 7 * s); else { const [a, b] = e.jour.split('-').map(Number), k = a * 12 + b - 1 + s, mo = `${Math.floor(k / 12)}-${String(k % 12 + 1).padStart(2, '0')}`; e.jour = mo === auj.slice(0, 7) ? auj : `${mo}-01` }
    if (e.jour < premier() && e.vue !== 'semaine') { e.jour = avant; return } monde.courant(s > 0 ? 3.4 : .35); peindre({ sens: [34 * s, 0], w: 14, retard: 5, vite: true })
  },
  aujourdhui() { if (e.ici !== 'agenda') return agir.ecran('agenda'); const auj = T.dateDe(tout.maintenant), s = Math.sign(T.joursEntre(e.jour, auj)); if (!s && e.repli) return agir.replier(0); oublier(); e.repli = e.plus = 0; e.glisse = null; e.libre = true; e.haut = null; aller(auj); peindre({ sens: [30 * s, 0], w: 14, retard: 5, vite: true }) },
  choisir(r) { if (T.dateDe(r.debut) !== e.jour) return agir.ouvrir(r); if (t.tel) e.repli = e.plus = 0; const meme = e.choisi === r.id && !e.foyer; oublier(); e.choisi = r.id; e.libre = meme; if (t.tel) { e.libre = false; e.foyer = { genre: 'client', id: r.id } } peindre({ w: 17, sens: [0, 8], vite: true, depuis: { coeur2: `r${r.id}-h`, coeur3: `r${r.id}-n` } }) },
  defiler(n) { if (!e.pages) return; e.haut = Math.max(0, Math.min(Math.max(e.pages.haut, e.pages.n - e.pages.max), e.pages.haut + n)); peindre({ w: 16, sens: [0, n > 0 ? 18 : -18], vite: true }) },
  apercu: apercevoir,
  appeler(r) { if (!souris.matches) return; e.numero = !e.numero; e.annonce = e.numero ? ['Appelez', net(r.telephone), net(r.nom)] : null; peindre({ w: 18, vite: true }) },
  annuler(r) { faire('annuler', { id: r.id }, { dit: `${r.nom} : rendez-vous annulé.`, defaire: ['retablir', { id: r.id }] }) },
  deplacer(r) { choisirQuand({ titre: `Déplacer ${r.nom}`, id: r.id, coeur: coeurDuClient(e, r), duree: T.minutesEntre(r.debut, r.fin), pose: T.poseDe(r), sauf: r.id, jour: T.dateDe(r.debut), non: r.debut, prendre: (m) => { e.apercu = null; e.annonce = [majuscule(T.direJour(m, tout.maintenant)), geante(m), net(r.nom)]; poser(r, m) }, apercu: (m) => [majuscule(T.direJour(m, tout.maintenant)), geante(m), net(r.nom)] }) },
  corriger: (r, quoi, donne) => corrigerLe(r, quoi, donne),
  ajouter(quand = null) { nouveau({ quand }) },
  // une absence se règle dans « Mon salon », avec les autres fermetures
  fermeture(a) { pages.ouvrir('salon', `f${a.id}`) },
  message(q) { const m = lireMessage(q.nom ? tout.messages.find((y) => y.id === q.id) ?? q : q); if (m.question) return agir.question(m.question); oublier(); e.foyer = { genre: 'message', id: `m${m.id}`, message: m, coeur: ['À rappeler', net(m.telephone || 'Message'), net(m.nom)], gestes: [m.telephone && !souris.matches && { cle: 'appeler', signe: 'appeler', mot: 'Appeler', lien: `tel:${m.telephone.replaceAll(' ', '')}` }, { cle: 'fait', signe: 'fait', mot: 'C’est fait', faire: () => { oublier(); faire('message', { id: m.id, fait: true }, { dit: `${m.nom} : c’est fait.`, defaire: ['message', { id: m.id, fait: false }] }) } }, m.telephone && { cle: 'noter', signe: 'plus', mot: 'Lui noter un rendez-vous', faire: () => nouveau({ nom: m.nom, telephone: m.telephone }) }, conversationDe(m) && { cle: 'relire', signe: 'relire', mot: 'Relire l’appel', faire: () => lireLaConversation(conversationDe(m)) }, { cle: 'fermer', signe: 'croix', mot: 'Fermer', faire: fermer }].filter(Boolean) }; peindre({ w: 17, vite: true }) },
  // une question dont ECHOID n'avait pas la réponse : elle s'écrit au cœur, et l'on répond juste dessous, en écrivant ou de vive voix. Rien ne presse : elle attend le temps qu'il faut
  question(question, ecrit = '') {
    chezLAgenda(); const q = enAttente(tout).find((y) => y.question === question); if (!q) return dire('Cette question n’attend plus.'); if (e.ecrit) rangerLaBarre(); oublier(); e.annonce = null
    const { gens } = q, n = gens.length, z = $('reponse'), c = conversationDe(gens[0]), joints = [...new Map(gens.filter((y) => /\d/.test(y.telephone ?? '')).map((y) => [y.telephone, y])).values()].slice(0, 2)
    e.foyer = { genre: 'question', id: `m${q.id}`, question: q, coeur: [[n > 1 ? `${n} personnes demandent` : gens[0].nom && `${gens[0].nom} demande`, 'On vous demande', 'On demande'].filter(Boolean), '', ''], joints: souris.matches ? joints.map((y) => [y.nom, y.telephone].filter(Boolean).join(', ')) : [],
      gestes: [{ cle: 'noter', signe: 'fait', mot: 'Noter', faire: () => lire() }, { cle: 'fermer', signe: 'croix', mot: 'Fermer', faire: fermer }],
      autres: [...(souris.matches ? [] : joints.map((y, i) => ({ cle: `appeler${i || ''}`, signe: 'appeler', mot: joints.length > 1 && y.nom ? `Appeler ${y.nom.split(' ')[0]}` : 'Appeler', nom: `Appeler ${y.nom ?? 'cette personne'}`, lien: `tel:${y.telephone.replaceAll(' ', '')}` }))), { cle: 'sans', signe: 'moins', mot: 'Ne pas répondre', faire: () => { oublier(); faire('message', { id: q.id, fait: true }, { dit: 'Cette question ne vous attend plus.', defaire: ['message', { id: q.id, fait: false }] }) } }, c && { cle: 'relire', signe: 'relire', mot: 'Relire l’appel', faire: () => lireLaConversation(c) }].filter(Boolean) }
    z.value = ecrit; peindre({ w: 17, vite: true }); if (souris.matches) { z.focus({ preventScroll: true }); z.setSelectionRange(ecrit.length, ecrit.length) }
  },
  fait(y) { if (y.appel) return lireLaConversation(y.appel); const r = tout.agenda.find((q) => q.id === y.rendez_vous); if (r && r.statut === 'confirmé') { if (e.vue === 'jour' && T.dateDe(r.debut) === e.jour) { oublier(); e.choisi = r.id; e.libre = false; peindre({ w: 17, vite: true }) } else agir.ouvrir(r) } else dire('Ce rendez-vous a été annulé.') },
  ecrire() { if (e.foyer?.genre === 'question') return $('reponse').focus(); if (ECRANS[e.ici]?.grand) agir.ecran('agenda'); if (t.tel) oublier(); e.ecrit = true; peindre({ leger: !t.tel, vite: true }); $('dire').classList.add('la'); $('phrase').focus() },
  // sa note, pour le patron seul : elle s'écrit dans la barre, « Entrée » et c'est noté
  ecrireLaNote(r) { const p = $('phrase'); laisserLaDictee(); if (t.tel) { oublier(); e.annonce = coeurDuClient(e, r) } e.note = { id: r.id, nom: r.nom, avant: r.note ?? '' }; e.ecrit = true; peindre({ leger: !t.tel, vite: true }); $('dire').classList.add('la'); p.maxLength = 500; p.value = e.note.avant; p.focus(); p.setSelectionRange(p.value.length, p.value.length) },
  parler() { if (dictee) return dictee.arreter(); if (pages.enLecture()) return dire('Finissez votre lecture, ou touchez « Arrêter ».'); if (e.note) rangerLaBarre(); if (ECRANS[e.ici]?.grand) agir.ecran('agenda'); if (!Dictee.possible()) { agir.ecrire(); return dire(Dictee.impossible) } if (e.foyer?.question) { agir.question(e.foyer.question.question); return ecouter() } if (t.tel) oublier(); e.ecrit = true; ecouter() },
  // la conversation d'où vient un rendez-vous ou un message, quand on l'a
  conversation(r) { const c = conversationDe(r); return c ? () => lireLaConversation(c) : null },
  prendre: (r, ev) => tirer(r, ev),
}
const majuscule = (x) => x[0].toUpperCase() + x.slice(1)
// la barre redevient la barre : rien d'écrit, plus de note en cours
function rangerLaBarre() { const p = $('phrase'); e.ecrit = false; e.note = null; p.value = ''; p.maxLength = 300; p.blur() }
// (au téléphone, on revient à la fiche qu'on avait ouverte ; à l'ordinateur, elle n'a pas bougé)
const revoirLeClient = (id) => { if (t.tel) { e.choisi = id; e.libre = false; e.foyer = { genre: 'client', id } } }
function ecrireLaNote() {
  const { id, nom, avant } = e.note, note = $('phrase').value.trim(); rangerLaBarre(); e.annonce = null; if (note === avant.trim()) { revoirLeClient(id); return peindre({ w: 17, vite: true }) }
  return faire('note', { id, note }, { dit: note ? `${nom} : c’est noté, pour vous seul.` : `${nom} : la note est effacée.`, defaire: ['note', { id, note: avant }], ensuite: () => revoirLeClient(id), retour: () => revoirLeClient(id) })
}
const chezLAgenda = () => { if (e.ici !== 'agenda') { pages.quitter(e.ici); e.ici = 'agenda'; e.exemple = '' } }
function fermer() { laisserLaDictee(); const ouvert = e.foyer || e.numero || e.ecrit; if (!ouvert && e.ici !== 'agenda') return pages.fermer(); if (!ouvert && e.repli) return agir.replier(0); const n = e.note; if (e.ecrit) rangerLaBarre(); oublier(); e.annonce = null; if (!ouvert || t.tel) e.libre = true; if (n) revoirLeClient(n.id); peindre({ w: 17, vite: true }) }
// (revenir en arrière ramène aussi au jour d'où il était parti)
const poser = (r, m, avant = r.debut) => faire('deplacer', { id: r.id, debut: m }, { ensuite: () => { e.jour = T.dateDe(m); e.choisi = r.id; e.libre = false }, dit: `${r.nom} : ${T.direJour(m, tout.maintenant)} à ${T.direHeure(m)}.`, defaire: ['deplacer', { id: r.id, debut: avant }], retour: () => { e.jour = T.dateDe(avant); e.choisi = r.id; e.libre = false } })

// ——— Choisir un jour et une heure : on ne propose que ce qui est vraiment possible ———
function choisirQuand({ titre, id, coeur, duree, pose, prestation: p, sauf, jour, non, prendre, apercu }) {
  const auj = T.dateDe(tout.maintenant), possibles = Array.from({ length: Math.min(42, tout.salon.jours_max) }, (_, i) => T.plusJours(auj, i)).map((d) => [d, T.creneaux(tout, { duree, jours: p?.jours ?? null, ...pose }, d, sauf, { delai: 0 }).filter((m) => m !== non)]).filter(([, l]) => l.length)
  if (!possibles.length) return dire('Aucune place assez longue dans les semaines qui viennent.', null, true)
  const n = t.tel ? 3 : 5, fleche = (cle, signe, i, nom_) => ({ cle, html: icone(SIGNES[signe], 13, 12), l: 13, nom: nom_, mot: '', faire: () => aller(possibles[Math.max(0, i)][0]) })
  const aller = (d) => { const k = Math.max(0, possibles.findIndex(([x]) => x === d)), v = possibles[k], de = Math.floor(k / n) * n; oublier(); e.annonce = null; e.foyer = { genre: 'quand', id, titre, coeur, prendre, apercu, heures: v[1], jours: [de > 0 && fleche('avant', 'precedent', de - n, 'Plus tôt'), ...possibles.slice(de, de + n).map(([x]) => ({ cle: x, mot: majuscule(T.joursEntre(auj, x) < 2 ? T.direJour(x, tout.maintenant) : `${T.jourDe(x).slice(0, 3)}. ${Number(x.slice(8))}`), nom: T.direDate(x), choisi: x === v[0], faire: () => aller(x) })), de + n < possibles.length && fleche('apres', 'suivant', de + n, 'Plus tard')].filter(Boolean) }; peindre({ w: 17, vite: true, retard: 8 }) }
  aller(jour)
}
// Noter quelqu'un : pour quoi, quand, qui. Trois touches, puis son nom.
function nouveau({ nom: n = '', telephone: tel = '', quand = null }) {
  const p0 = { nom: n, telephone: tel }
  const quoi = () => { oublier(); e.foyer = { genre: 'nouveau', etape: 'quoi', titre: 'Pour quoi ?', coeur: quand && !n ? [majuscule(T.direJour(quand, tout.maintenant)), geante(quand), 'Nouveau rendez-vous'] : n ? ['Nouveau rendez-vous', '+', net(n)] : ['Nouveau', '+', 'rendez-vous'], choix: tout.prestations.filter((p) => p.duree).map((p) => ({ mot: p.nom, dit: T.direDuree(p.duree), faire: () => quandDonc(p) })) }; peindre({ w: 17, vite: true, retard: 10 }) }
  const quandDonc = (p) => (quand && T.creneaux(tout, p, T.dateDe(quand), null, { delai: 0 }).includes(quand) ? qui(p, quand) : choisirQuand({ titre: `${p.nom}, quand ?`, coeur: ['Nouveau', p.nom.length > 9 ? '+' : net(p.nom), T.direDuree(p.duree)], duree: p.duree, pose: T.poseDe(p), prestation: p, jour: quand ? T.dateDe(quand) : e.jour, prendre: (m) => qui(p, m), apercu: (m) => [majuscule(T.direJour(m, tout.maintenant)), geante(m), net(p.nom)] }))
  const qui = (p, m) => quiEstCe({ ...p0, titre: `${p.nom}, ${T.direJour(m, tout.maintenant)} à ${T.direHeure(m)}`, mot: 'Noter', coeur: (n) => [majuscule(T.direJour(m, tout.maintenant)), geante(m), net(n || p.nom)],
    fini: (a, b) => faire('noter', { prestation: p.id, debut: m, nom: a, telephone: b }, { dit: `${a} : ${T.direJour(m, tout.maintenant)} à ${T.direHeure(m)}${b ? '' : ', sans numéro'}.`, defaire: (r) => ['annuler', { id: r.id }], ensuite: (r) => { oublier(); e.jour = T.dateDe(m); e.choisi = r.id; e.libre = false } }) })
  quoi()
}
// Son nom et son numéro : deux cases, et les clients qu'on connaît déjà. Le numéro peut manquer, le nom jamais. « fini » reçoit les deux.
function quiEstCe({ id, titre, nom: n = '', telephone = '', coeur, mot, fini, laisser = fermer, champ }) {
  let ecrit = n
  const bon = () => { const [a, b] = [$('qui-nom').value.trim(), $('qui-tel').value.trim()]; if (!a) return $('qui-nom').focus(), dire('Il manque son nom.', null, true); fini(a, b) }
  const montrer = () => { const v = ecrit.trim().toLowerCase(), connus = v.length < 2 || (id && ecrit === n) ? [] : tout.clients.filter((y) => y.nom.toLowerCase().split(' ').some((z) => z.startsWith(v)) && !(y.nom.toLowerCase() === v && y.telephone === $('qui-tel').value)).slice(0, 3); oublier(); e.foyer = { genre: 'nouveau', etape: 'qui', id, titre, coeur: coeur(ecrit.trim()), connus: connus.map((y) => ({ mot: `${y.nom}, ${y.telephone}`, faire: () => { $('qui-nom').value = ecrit = y.nom; $('qui-tel').value = y.telephone; montrer(); $('qui-tel').focus() } })), gestes: [{ cle: 'noter', signe: 'fait', mot, faire: bon }, { cle: 'fermer', signe: 'croix', mot: 'Laisser', faire: laisser }] }; peindre({ w: 17, vite: true, force: true }) }
  $('qui-nom').value = n; $('qui-tel').value = telephone ?? ''; $('qui-nom').oninput = () => { ecrit = $('qui-nom').value; montrer() }; $('qui').onsubmit = (ev) => { ev.preventDefault(); if (document.activeElement === $('qui-nom') && !$('qui-tel').value) $('qui-tel').focus(); else bon() }; montrer(); $(champ ?? (n ? 'qui-tel' : 'qui-nom')).focus()
}
// Corriger un rendez-vous : on touche ce qui est faux, son nom, son numéro, la prestation ou la durée. L'heure se change avec « Déplacer ».
// (« quoi » : on arrive tout de suite au bon endroit. « donne » : ce que le patron vient de dire, déjà écrit dans les cases)
const COURTES = [15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180], LONGUES = [210, 240, 300, 360, 420, 480, 540, 600]
function corrigerLe(r, quoi = null, donne = {}) {
  chezLAgenda(); aller(T.dateDe(r.debut)); e.repli = e.plus = 0; if (!(t.tel && e.vue === 'semaine')) e.vue = 'jour'; e.choisi = r.id; e.libre = false
  const { id } = r, coeur = coeurDuClient(e, r), duree = T.minutesEntre(r.debut, r.fin), sienne = tout.prestations.find((p) => p.id === r.prestation), court = (x) => net(phraseQuiTient(x, 184, 15, large, 1)[0])
  const revoir = () => { e.choisi = id; e.libre = false; if (t.tel) e.foyer = { genre: 'client', id } }, laisser = () => { oublier(); revoir(); peindre({ w: 17, vite: true }) }
  const change = (rendez_vous, quoi_) => faire('corriger', { id, rendez_vous }, { dit: (x) => direCorrection(x, id, quoi_), defaire: (x) => ['corriger', { id, rendez_vous: x.avant }], ensuite: revoir, retour: revoir })
  const ouvrir = (etape, titre, choix, plus) => { oublier(); e.annonce = null; e.foyer = { genre: 'nouveau', etape, id, titre, coeur, choix, ...plus }; peindre({ w: 17, vite: true, retard: 10 }) }
  const qui = (champ) => quiEstCe({ id, champ, titre: 'Son nom et son numéro', nom: donne.nom ?? r.nom, telephone: donne.telephone ?? r.telephone, mot: 'Corriger', laisser, coeur: (n) => [coeur[0], coeur[1], net(n || r.nom)], fini: (a, b) => (a === r.nom && b === (r.telephone ?? '') ? laisser() : change({ nom: a, telephone: b }, a === r.nom ? 'numero' : 'nom')) })
  const laquelle = () => { const l = tout.prestations.filter((p) => p.id !== r.prestation); if (!l.length) return dire('Les prestations s’ajoutent dans « Mon salon ».', null, true); ouvrir('quoi', 'Quelle prestation ?', l.map((p) => ({ mot: p.nom, dit: p.duree ? T.direDuree(p.duree) : '', faire: () => change({ prestation: p.id }, 'prestation') }))) }
  // (jusqu'au client suivant : jamais deux clients à la même heure. Les très longues n'apparaissent que là où l'on en fait)
  const combien = () => { const pose = T.poseDe(r.pose ? r : sienne), autres = tout.agenda.filter((y) => y.statut === 'confirmé' && y.id !== id), genes = (d) => autres.filter((y) => T.empeche(y, { ...pose, debut: r.debut, fin: T.plusMinutes(r.debut, d) })), suivant = genes(600).filter((y) => y.debut >= r.fin).sort((a, b) => (a.debut < b.debut ? -1 : 1))[0], place = suivant ? T.minutesEntre(r.debut, suivant.debut) : 600, longues = Math.max(duree, ...tout.prestations.map((p) => p.duree ?? 0)) >= 180, l = [...new Set([...COURTES, ...(longues ? LONGUES : []), duree, sienne?.duree ?? duree])].filter((d) => d <= place && !genes(d).length).sort((a, b) => a - b)
    ouvrir('duree', 'Combien de temps ?', l.map((d) => { const fin = T.plusMinutes(r.debut, d); return { mot: T.direDuree(d), choisi: d === duree, apercu: [coeur[0], coeur[1], `jusqu’à ${T.direHeure(fin)}`], faire: () => (d === duree ? laisser() : change({ duree: d }, 'duree')) } }), { dit: suivant && place < (longues ? 600 : 180) ? `${suivant.nom} arrive à ${T.direHeure(suivant.debut)}.` : '' }) }
  const tous = () => ouvrir('quoi', 'Que faut-il corriger ?', [['Nom', net(nomCourt(r.nom, 184, (x) => large(x, 15))), () => qui('qui-nom')], ['Numéro', net(r.telephone ?? 'Aucun'), () => qui('qui-tel')], ['Prestation', court(sienne?.nom ?? 'Aucune'), laquelle], ['Durée', T.direDuree(duree), combien]].map(([mot, dit, faire]) => ({ mot, dit, faire })));
  ({ nom: () => qui('qui-nom'), numero: () => qui('qui-tel'), prestation: laquelle, duree: combien }[quoi] ?? tous)()
}

// ——— Tirer un rendez-vous ailleurs, dans la semaine : l'heure où il tomberait s'écrit au cœur ———
let avale = 0, finEcart = 0          // (les noms qu'il recouvre s'effacent, puis reviennent, en douceur)
// (à la souris, on le prend dès qu'elle bouge. Au doigt, on reste appuyé un instant : un doigt qui part tout de suite change de semaine)
const TENIR = 330
function tirer(r, ev) {
  if (ev.button || !e.grille) return
  const auDoigt = ev.pointerType !== 'mouse', el = ev.currentTarget ?? ev.target, X = ev.clientX, Y = ev.clientY, h0 = enH(r.debut), dans = Y / t.S - e.grille.Y(h0), duree = T.minutesEntre(r.debut, r.fin); let la = false, g = e.grille, main = ev, glisse = 0
  const prendre = () => { la = true; appui = 0; oublier(); clearTimeout(finEcart); corps.classList.add('tient', 'ecarte'); if (t.tel) requestAnimationFrame(auBord) }
  const bouge = (m) => {
    if (m.pointerId !== ev.pointerId) return; main = m; g = e.grille
    if (!la) { const loin = Math.hypot(m.clientX - X, m.clientY - Y); if (auDoigt) { if (loin > 9) finir(); return } if (loin < 6) return; prendre(); el.setPointerCapture?.(m.pointerId) }
    // (un doigt qui n'a pas bougé, ou qui remonte sur le trou noir : le rendez-vous garde sa place)
    const reste = auDoigt && (Math.hypot(m.clientX - X, m.clientY - Y) < 6 || t.tel && m.clientY / t.S < g.haut - 58), x = m.clientX / t.S, y = m.clientY / t.S - dans, i = reste ? T.joursEntre(g.de, r.debut) : Math.max(0, Math.min(6, Math.floor((x - g.X0 + (g.air ?? 22) / 2) / g.pas))), q = reste ? h0 : Math.max(g.h0, Math.min(g.h1 - duree / 60, Math.round((g.h0 + (y - g.Y(g.h0)) / g.H) * 4) / 4)), d = T.plusJours(g.de, i), vers = reste ? r.debut : T.plusMinutes(`${d}T00:00`, q * 60), fin = T.plusMinutes(vers, duree)
    if (e.tenu?.vers === vers && !glisse) return; const autre = tout.agenda.find((z) => z.id !== r.id && T.empeche(z, { ...T.poseDe(r), debut: vers, fin })), gene = vers === r.debut ? '' : autre ? (autre.statut === 'indisponible' ? 'Le salon est fermé' : `Déjà pris par ${autre.nom}`) : vers < tout.maintenant ? 'C’est déjà passé' : !T.estOuvert(tout, d) ? 'Le salon est fermé' : ''
    e.tenu = { id: r.id, vers, i, q, gene, r }; e.annonce = [t.tel ? (gene ? [gene, autre && autre.statut !== 'indisponible' ? 'Déjà pris' : /passé/.test(gene) ? 'Déjà passé' : 'Fermé'] : [majuscule(T.direJour(vers, tout.maintenant)), majuscule(jourCourt(vers))]) : gene || majuscule(T.direJour(vers, tout.maintenant)), geante(vers), net(r.nom)]; peindre(glisse ? { direct: true, leger: true, force: true } : { w: 30, leger: true, vite: true, force: true, sec: true, sens: [0, 0], attente: 100 })
  }
  // (tout en haut ou tout en bas de la semaine, elle glisse toute seule tant qu'on y reste)
  let avantBord = 0; const auBord = (h) => { if (!la || !e.tenu) return; const dt = Math.min(.05, avantBord ? (h - avantBord) / 1000 : 0); avantBord = h; const y = main.clientY / t.S, k = !g.max || Math.hypot(main.clientX - X, main.clientY - Y) < 6 ? 0 : y < g.haut + 26 && y > g.haut - 46 ? -1 : y > g.fin - 22 ? 1 : 0, but = Math.min(g.max, Math.max(0, g.plus + k * 190 * dt)); if (k && but !== g.plus) { glisse = k; e.glisse = but; peindre({ direct: true, leger: true, force: true }); bouge(main); glisse = 0 } requestAnimationFrame(auBord) }
  const finir = () => { clearTimeout(attente); for (const [n, f] of l) removeEventListener(n, f, true) }
  const lache = (m) => { if (m?.pointerId !== undefined && m.pointerId !== ev.pointerId) return; finir(); corps.classList.remove('tient'); finEcart = setTimeout(() => corps.classList.remove('ecarte'), 300); const k = e.tenu; e.tenu = null; e.annonce = null; if (!la) return; avale = performance.now(); if (!k || k.gene || k.vers === r.debut) { peindre({ w: 16, vite: true, force: true, sec: true, sens: [0, 0], attente: 80 }); if (k?.gene) dire(`${k.gene}. ${r.nom} n’a pas bougé.`, null, true); return } r.debut = k.vers; r.fin = T.plusMinutes(k.vers, duree); peindre({ w: 18, vite: true, force: true, sec: true, sens: [0, 0], attente: 80 }); faire('deplacer', { id: r.id, debut: k.vers }, { dit: `${r.nom} : ${T.direJour(k.vers, tout.maintenant)} à ${T.direHeure(k.vers)}.`, defaire: ['deplacer', { id: r.id, debut: avant }] }).then((x) => { if (!x.ok && tout.agenda.includes(r)) { r.debut = avant; r.fin = T.plusMinutes(avant, duree); peindre({ vite: true }) } }) }, avant = r.debut, laisser = (m) => { if (m?.pointerId !== undefined && m.pointerId !== ev.pointerId) return; if (auDoigt && !la) return finir(); e.tenu = null; la = true; lache() }
  const echap = (k) => { if (k.key === 'Escape' && la) { k.stopPropagation(); laisser() } }, l = [['pointermove', bouge], ['pointerup', lache], ['pointercancel', laisser], ['keydown', echap], ['contextmenu', (m) => m.preventDefault()]]; for (const [n, f] of l) addEventListener(n, f, true)
  // (il est pris : il s'allume sous le doigt, son jour et son heure s'écrivent au cœur, et le téléphone vibre quand il sait le faire)
  const attente = auDoigt && setTimeout(() => { doigt = null; prendre(); navigator.vibrate?.(12); gesteAppris(); bouge(ev) }, TENIR)
}
// le geste se dit deux fois, à l'arrivée dans la semaine, tant que personne ne l'a fait
const LE_GESTE = 'echoid-tenir', combien = () => { try { return Number(localStorage.getItem(LE_GESTE) ?? 0) } catch { return 9 } }, gesteAppris = (n = 9) => { try { localStorage.setItem(LE_GESTE, String(n)) } catch { /* rien n'est gardé */ } }
function montrerLeGeste() { const n = combien(); if (!t.tel || souris.matches || fige || n > 1 || e.avis) return; setTimeout(() => { if (e.vue !== 'semaine' || e.ici !== 'agenda' || e.foyer || e.tenu || e.avis || !e.grille || !tout.agenda.some((r) => r.statut === 'confirmé' && r.fin > tout.maintenant)) return; gesteAppris(n + 1); dire('Restez appuyé sur un nom pour le déplacer.') }, 1100) }
const enH = (m) => Number(m.slice(11, 13)) + Number(m.slice(14, 16)) / 60
addEventListener('click', (ev) => { if (performance.now() - avale < 250) { ev.stopPropagation(); ev.preventDefault() } }, true); addEventListener('contextmenu', (ev) => { if (performance.now() - avale < 600) ev.preventDefault() }, true)

// ——— Une nouvelle arrive : le trou noir l'annonce en son cœur, puis sa lumière part l'écrire à sa place ———
let finNeuf = 0
const jourCourt = (m) => { const j = T.direJour(m, tout.maintenant); return /\d/.test(j) ? j.replace(/[\u00a0 ]\p{L}+$/u, '') : j }
function ecrireParLaLumiere(r, { fait = null, mot = 'Réservé pour' }) {
  if (!r || r.statut !== 'confirmé' || document.hidden || fige) return false
  const avant = fait ? { choisi: e.choisi, libre: e.libre } : { choisi: r.id, libre: false }; oublier(); e.neuf = { id: r.id, fait: fait?.id, r, avant, ou: null }; const j = jourCourt(r.debut); e.annonce = [[`${mot} ${j}`, `${mot.split(/[ ,]/)[0]}, ${j}`, majuscule(j)], geante(r.debut), net(r.nom)]; e.choisi = r.id; e.libre = false
  monde.courant(2.6); if (CALME.matches) monde.onde(1); peindre({ w: 14, vite: true, neuf: true, force: true }); clearTimeout(finNeuf); finNeuf = setTimeout(rendre, fait ? 6600 : 4200); return true
}
// l'annonce finie, le cœur revient au prochain client (jamais pendant que la main est sur un geste de celui qu'on annonce)
function rendre() { if (!e.neuf) return; if (e.numero || document.querySelector('.zone[data-cle^="agir-"]:hover')) { finNeuf = setTimeout(rendre, 1200); return } laisserLeNeuf(); peindre({ w: 12, vite: true }) }
function laisserLeNeuf() { if (!e.neuf) return; clearTimeout(finNeuf); const { choisi, libre } = e.neuf.avant; Object.assign(e, { neuf: null, annonce: null, choisi, libre }); monde.porter(null) }
// la place où elle l'écrit : dans la liste ou le calendrier s'il s'y trouve ; sinon, là où ses nouvelles se racontent
function poserLeNeuf(f, o) {
  const n = e.neuf; if (!n) return; if (o.neuf) n.ou = [`r${n.id}`, `s${n.id}`, `j${T.dateDe(n.r.debut)}`, T.dateDe(n.r.debut) === T.plusJours(e.jour, 1) && 'demain', `fait${n.fait}`, `bas${n.fait}`, 'centre'].find((c) => f.places[c]) ?? null
  const p = f.places[n.ou]; if (!p) { if (o.neuf && !CALME.matches) monde.onde(1.1); return } let plume;          // (sa date n'est pas à l'écran : l'anneau le dit)
  if (o.neuf) { n.place = p; plume = monde.porter({ ...p, horizon: f.monde.horizon, rayon: f.monde.rayon }) ?? undefined; if (plume) for (const m of f.mots) if (p.mots ? m.cle === p.mots : m.cle.startsWith(n.ou === 'centre' ? 'centre' : `${n.ou}-`)) m.plume = plume } else if (n.place && Math.abs(p.x - n.place.x) + Math.abs(p.y - n.place.y) > .5) { n.place = null; monde.porter(null) }
  if (p.haut) f.mots.push({ cle: 'neuf-lueur', filet: true, x: p.x, l: p.x2 - p.x, y: p.y - p.haut, h: p.haut, k: 'lueur', lent: 900, plume })
}
// ce qu'il a fait pendant qu'on regarde ailleurs ou qu'on écrit : une phrase suffit
function annoncer(f) {
  e.recent = f.id; const r = f.type && tout.agenda.find((y) => y.id === f.rendez_vous), dit = f.type ? `${enTexte(direFait(tout, f).join(' '))}.` : f.question ? `${f.nom ?? 'On'} vous demande\u00a0: «\u00a0${f.question}\u00a0»` : `${lireMessage(f).nom} vous a laissé un message.`
  if (e.repos) { const [a, b] = nouvelleDe(f) ?? []; e.nouvelle = { jusqua: performance.now() + 40_000, petit: f.type ? { 'rendez-vous pris': 'ECHOID vient de réserver', 'rendez-vous annulé': 'ECHOID note une annulation' }[f.type] ?? 'ECHOID vient de décaler' : f.question ? 'On vous demande' : 'ECHOID prend un message', geant: f.type && b ? T.direHeure(r.debut) : f.question ? 'Question' : 'Message', qui: f.type && r ? T.direJour(r.debut, tout.maintenant) : 'à lire ici' }; monde.onde(1.3); return peindre({ w: 13, vite: true }) }
  if (e.ici === 'agenda' && /pris|déplacé/.test(f.type ?? '') && !e.foyer && !e.ecrit && !e.numero && !e.avis?.defaire && ecrireParLaLumiere(r, { fait: f, mot: /pris/.test(f.type) ? 'Réservé pour' : 'Décalé,' })) { $('dit').textContent = dit; return }
  if (!/INPUT/.test(document.activeElement?.tagName)) peindre({ w: 13, vite: true }); monde.onde(1.3); if (e.avis?.defaire) { $('dit').textContent = dit; ensuite = dit } else dire(dit)          // (« Revenir en arrière » garde sa place jusqu'au bout : la nouvelle se dit juste après)
}

// ——— Dire ce qui vient de se passer, et pouvoir revenir en arrière ———
let finAvis = 0, ensuite = ''
function dire(texte, defaire = null, attention = false) { clearTimeout(finAvis); e.avis = { texte, defaire, attention, n: (e.avis?.n ?? 0) + 1 }; $('dit').textContent = texte; peindre({ leger: true, vite: true }); finAvis = setTimeout(() => { e.avis = null; if (ensuite) { const d = ensuite; ensuite = ''; dire(d) } else peindre({ leger: true, vite: true }) }, defaire ? 12_000 : attention ? 8000 : 5000) }
function poserAvis(f) {
  if (!e.avis) return; const a = e.avis, x = t.L / 2, y = f.avisY ?? f.barre.y - 47, l0 = large(a.texte, 16, 480), l2 = a.defaire ? large('Revenir en arrière', 16, 500) + 26 : 0, max = t.L - 36, k = t.tel && l0 + (l2 ? l2 + 26 : 0) > max ? 1 : 0
  // (au téléphone : le message au-dessus de « Revenir en arrière », un rien plus petit s'il le faut, puis sur deux lignes ; ce qu'il recouvre s'efface le temps qu'il reste)
  const t1 = k ? Math.max(14.4, Math.min(16, 16 * max / l0 * .985)) : 16, l1 = l0 * t1 / 16, lignes = k ? Math.ceil(l1 / max) : 1, total = k ? Math.min(max, Math.max(l1, l2)) : l1 + (l2 ? l2 + 26 : 0), y1 = k ? y - (l2 ? 22 : 0) - 21 * (lignes - 1) : y
  f.mots = f.mots.filter((m) => !(m.b ?? m.y) || m.filet || (m.b ?? m.y) < y1 - 16 || (m.b ?? m.y) > y + 16 || Math.abs((m.x ?? m.d) - x) > total / 2 + 40 || /^(barre|micro|choix)/.test(m.cle)); const X = k ? x - l1 / 2 : x - total / 2
  f.mots.push({ cle: 'avis', html: enMots(net(a.texte)), x: k ? x : X, y: y1, t: t1, i: k ? 21 : 22, g: 480, k: k ? 'c' : '', c: !!k, ...(lignes > 1 ? { max, lignes: true } : {}) }); if (a.defaire) { const X2 = k ? x - l2 / 2 : X + l1 + 26; f.mots.push({ cle: 'avis-retour', html: `<span class="geste" style="gap:calc(8 * var(--p))"><svg viewBox="0 0 20 20" class="trait" style="width:calc(18 * var(--p));height:calc(18 * var(--p))"><path d="M4.500 8.500h7.500a3.800 3.800 0 0 1 0 7.600H8M7.800 5 4.300 8.500 7.800 12"/></svg>Revenir en arrière</span>`, x: X2, y, t: 16, i: 22, g: 500, k: '' }); f.zones.push({ cle: 'avis-retour', x: X2 - 12, y: y - 22, l: l2 + 24, h: 44, nom: 'Revenir en arrière', faire: () => { const d = a.defaire; e.avis = null; d() }, mots: ['avis-retour'] }) }
}
// Un geste à la fois : le suivant attend la réponse du précédent.
let file = Promise.resolve()
const envoyer = (geste, donnees) => { const r = file.then(() => demander(geste, typeof donnees === 'function' ? donnees() : donnees)); file = r.catch(() => {}); return r }
async function faire(geste, donnees, { dit = 'C’est noté.', defaire, ensuite, retour, panne } = {}) {
  try {
    const r = await envoyer(geste, donnees); if (!r.ok) { e.annonce = null; await rafraichir(true); pages.perimer(); peindre({ vite: true }); dire(r.explication, null, true); return r }
    recevoir(r.tout); laisserLeNeuf(); e.foyer = null; e.annonce = null; e.numero = false; ensuite?.(r); if (geste !== 'noter' || !ecrireParLaLumiere(tout.agenda.find((y) => y.id === r.id), {})) { monde.onde(.8); peindre({ w: 14, vite: true }) } const c = typeof defaire === 'function' ? defaire(r) : defaire; dire(typeof dit === 'function' ? dit(r) : dit, c && (() => faire(...c, { dit: 'C’est remis comme avant.', ensuite: retour }))); return r
  } catch (erreur) { if (!(erreur instanceof Souci)) console.error(erreur); e.annonce = null; pages.perimer(); peindre({ vite: true }); dire(panne ?? (erreur.message || 'Rien n’a changé.'), null, true); return { ok: false } }
}
async function faireTout(liste, { dit = 'C’est noté.' } = {}) {
  const contraires = [], retour = async () => { for (const [g, d] of contraires.splice(0).reverse()) { const r = await envoyer(g, d); if (r.ok) recevoir(r.tout) } }
  try { for (const { geste, donnees, defaire } of liste) { const r = await envoyer(geste, donnees); if (!r.ok) { await retour(); peindre({}); dire(`${r.explication} Rien n’a changé.`, null, true); return r } recevoir(r.tout); const c = typeof defaire === 'function' ? defaire(r) : defaire; if (c) contraires.push(c) } oublier(); monde.onde(1); peindre({ w: 14, vite: true }); dire(dit, async () => { await retour(); peindre({}); dire('C’est remis comme avant.') }); return { ok: true } } catch (erreur) { if (!(erreur instanceof Souci)) console.error(erreur); await retour().catch(() => {}); peindre({}); dire(erreur.message || 'Rien n’a changé.', null, true); return { ok: false } }
}

// ——— Lui écrire. Il relit ce qu'il a compris, et rien ne change avant « Oui » ———
const EXEMPLES = () => { if (e.ici !== 'agenda') return pages.exemples(t ?? taille())[0] ?? ''; const p = tout.agenda.filter((r) => r.statut === 'confirmé' && r.debut > tout.maintenant).sort((a, b) => (a.debut < b.debut ? -1 : 1)), sam = p.find((r) => T.jourDe(r.debut) === 'samedi' && T.joursEntre(tout.maintenant, r.debut) < 7), auj = p.filter((r) => T.dateDe(r.debut) === T.dateDe(tout.maintenant))[1] ?? p[1]
  // (on propose une heure vraiment libre, et une phrase qui tient dans la barre : le nom entier d'abord, sinon le prénom)
  const tient = (l) => l.find((x) => !t || t.tel || t.large(`Dites-lui, par exemple : « ${x} »`, 16.5) < 430), avec = (r, phrase) => (/^(Monsieur|Madame) /.test(r.nom) ? [phrase(r.nom)] : [phrase(r.nom), phrase(r.nom.split(' ')[0])]), libre = [auj, ...p.slice(0, 8)].find((r) => r && place(r))
  return tient({ jour: libre ? avec(libre, (n) => `Décale ${n} à ${T.direHeure(place(libre))}`) : [], semaine: sam ? avec(sam, (n) => `Annule ${n} samedi`) : [], mois: ['Je ferme le 2 janvier'] }[e.vue]) ?? 'Je ferme samedi après-midi' }
const place = (r) => T.creneaux(tout, { duree: T.minutesEntre(r.debut, r.fin), ...T.poseDe(r) }, T.dateDe(r.debut), r.id).filter((m) => m > r.debut)[0]
$('dire').addEventListener('submit', (ev) => { ev.preventDefault(); lire() })
$('phrase').addEventListener('focus', () => { if (e.ecoute) { laisserLaDictee(); peindre({ leger: !t.tel, vite: true }) } if (!e.ecrit) { e.ecrit = true; peindre({ leger: true, vite: true }) } })
$('phrase').addEventListener('blur', () => setTimeout(() => { if (e.note && document.activeElement !== $('phrase') && $('phrase').value.trim() === e.note.avant.trim()) return fermer(); if (!$('phrase').value && !e.note && document.activeElement !== $('phrase') && !e.ecoute) { e.ecrit = false; peindre({ leger: true, vite: true }) } }, 120))
// (le champ de la réponse : « Entrée » la garde ; il grandit, et ce qui est dessous lui fait de la place)
$('reponse').addEventListener('beforeinput', (ev) => { if (/^insert(LineBreak|Paragraph)$/.test(ev.inputType)) { ev.preventDefault(); lire() } })
$('reponse').addEventListener('focus', () => { if (e.ecoute) { laisserLaDictee(); peindre({ leger: !t.tel, vite: true }) } })
const grandir = () => { const { champ } = derniere ?? {}; if (!champ) return; const f = champ.forme(); if (f.n !== champ.n || f.t !== champ.t) peindre({ leger: true, vite: true, w: 20 }) }; $('reponse').addEventListener('input', grandir)
$('phrase').addEventListener('input', () => { if (e.foyer?.genre === 'reponse') { e.foyer = null; e.annonce = null; peindre({ vite: true }) } })
// Sa réponse à une question. Écrite, elle est gardée comme il l'a écrite. Dictée, ECHOID la relit d'abord : une oreille peut se tromper.
function repondreALaQuestion(dicte) {
  const q = e.foyer.question, z = $('reponse'), reponse = z.value.trim().replace(/\s+/g, ' '); if (!reponse) { z.focus(); return dire('Il manque votre réponse.', null, true) }
  const garder = () => { const f = e.foyer; if (f.part) return; f.part = true; laisserLaDictee(); const long = setTimeout(() => { if (f.part && e.foyer === f) dire('Un instant…') }, 800); return faire('repondre', { id: q.id, reponse }, { panne: 'Votre réponse n’est pas encore notée : l’agenda ne répond pas.', dit: 'C’est noté. ECHOID le dira dès le prochain appel.', defaire: (x) => ['repondre', { id: q.id, avant: x.avant }], ensuite: () => { z.value = ''; z.blur() }, retour: () => agir.question(q.question, reponse) }).finally(() => { clearTimeout(long); f.part = false }) }
  if (!dicte) return garder()
  z.blur(); e.foyer = { ...e.foyer, genre: 'reponse', dit: `« ${majuscule(reponse)}${/[.!?…]$/.test(reponse) ? '' : '.'} »`, note: 'ECHOID le dira aux prochains clients.', gestes: [{ cle: 'oui', signe: 'fait', mot: 'Oui', faire: garder }, { cle: 'non', signe: 'croix', mot: 'Non', faire: () => agir.question(q.question, reponse) }] }; peindre({ w: 17, vite: true }); $('dit').textContent = e.foyer.dit
}
function lire(dicte = false) {
  if (e.foyer?.question) return repondreALaQuestion(dicte); if (e.note) return ecrireLaNote(); const phrase = $('phrase').value.trim(); if (!phrase) return fermer(); let r = null; try { r = comprendre(phrase, tout, e.ici === 'agenda' ? 'jour' : e.ici) } catch (erreur) { console.error(erreur) }
  const finir = () => { laisserLaDictee(); rangerLaBarre() }, non = { cle: 'non', signe: 'croix', mot: 'Non', faire: () => { e.foyer = null; e.annonce = null; peindre({ vite: true }); $('phrase').focus() } }, oui = (o) => { finir(); e.foyer = null; e.annonce = null; return o.plusieurs ? faireTout(o.plusieurs, { dit: o.fait }) : faire(o.geste, o.donnees, { dit: o.fait, defaire: o.defaire }) }
  const repondre = (o) => { oublier(); e.annonce = null; e.foyer = { genre: 'reponse', ...o }; peindre({ w: 17, vite: true }); $('dit').textContent = o.dit }
  if (!r || r.aide) return repondre({ dit: r ? 'Dites-le comme vous le diriez à quelqu’un.' : 'Je n’ai pas compris.', note: `Par exemple : « ${EXEMPLES()} »`, gestes: [{ cle: 'bien', signe: 'fait', mot: 'D’accord', faire: () => { finir(); fermer() } }] })
  if (r.reponse) return repondre({ dit: r.reponse, gestes: [r.appeler && !souris.matches && { cle: 'appeler', signe: 'appeler', mot: 'Appeler', lien: `tel:${r.appeler.replaceAll(' ', '')}` }, { cle: 'bien', signe: 'fait', mot: 'D’accord', faire: () => { finir(); fermer() } }].filter(Boolean) })
  if (r.corriger) { finir(); return agir.corriger(tout.agenda.find((y) => y.id === r.corriger), r.quoi, r.donne) }
  if (r.manque) return repondre({ dit: r.manque, gestes: [non] })
  if (r.question) return repondre({ dit: r.question, options: [...r.options.map((o) => ({ mot: o.dit, faire: () => oui(o) })), { mot: 'Aucun', faire: non.faire }] })
  // (le jour est déjà écrit au cœur : quand il ne change pas, on ne le répète pas)
  repondre({ dit: r.dit.replace(/ : (.+?) à (.+?), au lieu (?:de |d’)(.+?) à /, (tel, a, h, b) => (a === b ? ` à ${h}, au lieu de ` : tel)), note: r.note, coeur: coeurDuGeste(r), gestes: [{ cle: 'oui', signe: 'fait', mot: 'Oui', faire: () => oui(r) }, non] })
}

// ce que la phrase va changer, écrit au cœur avant même le « oui »
function coeurDuGeste(r) {
  const d = r.donnees ?? {}, y = tout.agenda.find((z) => z.id === d.id), J = (x) => T.direJour(x, tout.maintenant), mois = (x) => T.MOIS[Number(x.slice(5, 7)) - 1]
  const fermeture = (mot, a, b) => { const entier = T.heureDe(a) === '00:00' && T.heureDe(b) === '00:00', n = T.joursEntre(a, b), fin = T.plusJours(T.dateDe(b), -1); return !entier ? [`${mot} ${J(a)}`, geante(a), `jusqu’à ${T.direHeure(b)}`] : n > 1 ? [mot, `${n} jours`, `du ${T.direDate(a, { jour: false })} au ${T.direDate(fin, { jour: false })}`] : [`${mot} ${T.jourDe(a)}`, String(Number(a.slice(8, 10))), mois(a)] }
  if (r.plusieurs) { const n = r.plusieurs.length, g = r.plusieurs[0].geste; return r.plusieurs.every((z) => z.geste === g) && { annuler: ['Vous annulez', String(n), 'rendez-vous'], fermer: ['Vous fermez', String(n), n > 1 ? 'fois' : 'fois'], deplacer: ['Vous déplacez', String(n), 'rendez-vous'] }[g] || null }
  return { deplacer: () => [majuscule(J(d.debut)), geante(d.debut), net(y?.nom)], noter: () => [majuscule(J(d.debut)), geante(d.debut), net(d.nom)], annuler: () => [`Annuler, ${J(y.debut)}`, geante(y.debut), net(y.nom)], note: () => [majuscule(J(y.debut)), geante(y.debut), net(y.nom)], corriger: () => [majuscule(J(y.debut)), geante(y.debut), net(d.rendez_vous.nom ?? y.nom)], fermer: () => fermeture('Vous fermez', d.debut, d.fin), rouvrir: () => fermeture('Vous rouvrez', y.debut, y.fin) }[r.geste]?.() ?? null
}

// ——— Le clavier et la molette ———
addEventListener('keydown', (ev) => {
  if (document.querySelector('dialog[open]') || !tout) return; const ecrit = /INPUT|TEXTAREA/.test(document.activeElement?.tagName)
  if (ev.key === 'Escape') { ev.preventDefault(); return fermer() } if (e.foyer?.genre === 'reponse' && ev.key === 'Enter' && document.activeElement !== $('phrase')) { const o = e.foyer.gestes?.[0]; if (o && document.activeElement === corps) { ev.preventDefault(); return o.faire?.() } }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && e.avis?.defaire && !ecrit) { ev.preventDefault(); const d = e.avis.defaire; e.avis = null; return d() }
  if (ecrit || ev.ctrlKey || ev.metaKey || ev.altKey) return; const s = { ArrowLeft: -1, ArrowRight: 1 }[ev.key], p = { ArrowUp: -1, ArrowDown: 1 }[ev.key]
  if (e.ici !== 'agenda') { if (ev.key.length === 1 && /[\p{L}\d«]/u.test(ev.key) && !e.foyer && !ECRANS[e.ici].grand && !document.activeElement?.closest?.('#page button')) agir.ecrire(); return }
  if (s && !e.foyer) { ev.preventDefault(); if (s > 0 || agir.avant) agir.naviguer(s) } else if (p && e.vue === 'jour' && !e.foyer) { ev.preventDefault(); const l = duJour(tout, e.jour), i = l.findIndex((r) => r.id === e.choisi), r = l[i < 0 ? 0 : i + p]; if (r) { oublier(); e.choisi = r.id; e.libre = false; const q = l.indexOf(r); if (e.pages && (q <= e.pages.haut || q >= e.pages.haut + e.pages.max - 1)) e.haut = Math.max(0, q - 2); peindre({ w: 18, vite: true }) } }
  else if (ev.key.length === 1 && /[\p{L}\d«]/u.test(ev.key) && (!e.foyer || e.foyer.genre === 'question')) agir.ecrire()                              // on commence à écrire, n'importe où : c'est à ECHOID qu'on parle
})
const roue = { t: 0, page: 0, somme: 0, fait: false }
addEventListener('wheel', (ev) => {
  if (!tout || !prete || e.foyer || e.tenu || ev.ctrlKey || e.ici !== 'agenda') return; const cote = Math.abs(ev.deltaX) > Math.abs(ev.deltaY), k = (cote ? ev.deltaX : ev.deltaY) * (ev.deltaMode ? 33 : 1), h = performance.now(), cran = !cote && Math.abs(k) >= 90 && h - roue.t > 45
  if (h - roue.t > 170) Object.assign(roue, { somme: 0, fait: false }); roue.t = h; roue.somme += k; if (!cran && (roue.fait || Math.abs(roue.somme) < 42) || h - roue.page < 170) return; roue.fait = true; roue.page = h; const s = Math.sign(cran ? k : roue.somme)
  if (t.tel && !cote && (e.vue === 'jour' || e.vue === 'semaine' && derniere?.defil?.max)) { const enRoute = defil.actif; if (saisirLeDefil()) { const la = enRoute ? defil.r.but : deploye(); lacherLeDefil(s > 0 ? (la < defil.T ? defil.T : Math.min(defil.T + defil.max, la + 120)) : la > defil.T ? Math.max(defil.T, la - 120) : 0) } }
  else if (e.vue === 'jour' && !cote) { if (e.pages?.n > e.pages?.max) agir.defiler(2 * s) } else if (s > 0 || agir.avant) agir.naviguer(s)
}, { passive: true })
// ——— La main éclaire : les reflets du verre, du sol et de l'horizon la suivent, puis s'éteignent quand elle ne bouge plus ———
let finMain = 0
const eclairer = (x, y, reste = 0) => { if (!t || !prete || fige || CALME.matches) return; monde.main(x / t.S, y / t.S); clearTimeout(finMain); if (reste) finMain = setTimeout(() => monde.main(null), reste) }, eteindre = () => { clearTimeout(finMain); monde?.main(null) }
addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') eclairer(ev.clientX, ev.clientY, 5000) }, { passive: true }); document.documentElement.addEventListener('pointerleave', eteindre); addEventListener('blur', eteindre)
for (const n of ['touchstart', 'touchmove']) addEventListener(n, (ev) => eclairer(ev.touches[0].clientX, ev.touches[0].clientY), { passive: true }); for (const n of ['touchend', 'touchcancel']) addEventListener(n, eteindre, { passive: true })
// ——— Au doigt : on pousse la journée, la semaine ou le mois ; ce qui est posé sous l'horizon suit ———
let doigt = null
const suivreLeDoigt = (x, y, fin = false) => { for (const { e: el } of doigt.mots) { el.style.transition = fin ? 'translate .32s cubic-bezier(.2, .9, .3, 1)' : 'none'; el.style.translate = fin ? '' : `${x}px ${y}px` } }
$('ecran').addEventListener('touchstart', (ev) => { doigt = ev.touches.length > 1 || e.foyer || e.ecrit || e.ici !== 'agenda' || e.repos || !derniere ? null : { x: ev.touches[0].clientX, y: ev.touches[0].clientY, t: performance.now(), sens: '', mots: [], pistes: [] }; if (doigt && defil.actif) { defil.n++; doigt.sens = 'y'; doigt.s0 = deploye() } }, { passive: true })
$('ecran').addEventListener('touchmove', (ev) => { if (!doigt) return; const dx = ev.touches[0].clientX - doigt.x, dy = ev.touches[0].clientY - doigt.y; if (!doigt.sens) { if (Math.hypot(dx, dy) < 10) return; doigt.sens = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (doigt.sens === 'y' && saisirLeDefil()) { doigt.s0 = deploye(); doigt.y = ev.touches[0].clientY } const [a, b] = derniere.sol; doigt.mots = mots.tous().filter((m) => m.y > a && m.y < b && !/^(heure\d|reglette|maintenant)/.test(m.cle)) } doigt.dx = dx; doigt.dy = dy; if (doigt.sens === 'x') suivreLeDoigt(dx * (dx > 0 && !agir.avant ? .15 : .5), 0); else if (doigt.s0 !== undefined) { const y = ev.touches[0].clientY, h = performance.now(); doigt.pistes = [...doigt.pistes.filter((z) => h - z[0] < 90), [h, y]]; placerLeDefil(doigt.s0 - (y - doigt.y) / t.S) } }, { passive: true })
for (const n of ['touchend', 'touchcancel']) $('ecran').addEventListener(n, () => { const d = doigt; if (!d?.sens) { doigt = null; return } if (d.s0 !== undefined) { const [a, b] = [d.pistes[0], d.pistes.at(-1)], v = a && b && b[0] > a[0] && performance.now() - b[0] < 60 ? -(b[1] - a[1]) / t.S / (b[0] - a[0]) * 1000 : 0, vise = deploye() + v * .16, { T: T1, max } = defil; doigt = null; appui = 0; avale = performance.now(); return lacherLeDefil(vise < T1 ? (vise > T1 * (e.repli > .5 && v >= 0 ? .4 : .5) ? T1 : 0) : Math.min(T1 + max, vise), v) } const v = performance.now() - d.t; suivreLeDoigt(0, 0, true); doigt = null; appui = 0; avale = performance.now(); if (n === 'touchcancel') return; if (d.sens === 'x' && (Math.abs(d.dx) > 70 || Math.abs(d.dx) > 28 && v < 260)) { if (d.dx < 0 || agir.avant) agir.naviguer(d.dx < 0 ? 1 : -1) } })
const aLaPlace = () => { if (t?.tel && tout) peindre({ w: 13, vite: true, force: true }) }; visualViewport?.addEventListener('resize', aLaPlace); appareil?.ecouter((dit, etat) => { if (etat) aLaPlace() })
// (pendant qu'un doigt appuie, l'écran attend : redessiné à cet instant, le bouton changerait sous le doigt)
addEventListener('pointerdown', () => { appui = performance.now() }, true); addEventListener('click', () => { appui = 0 }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => setTimeout(() => { appui = 0; if (attend) peindre(attend) }, 60), true)
// toucher à côté : ce qu'on avait ouvert se referme
$('ecran').addEventListener('click', (ev) => { if (ev.isTrusted && (e.foyer || e.numero || pages.ouverte) && !ev.composedPath().some((n) => n.matches?.('.zone, button, input, textarea, label, form.la, .fiche'))) fermer() })
let mesure = 0; addEventListener('resize', () => { cancelAnimationFrame(mesure); mesure = requestAnimationFrame(() => peindre({ direct: true, force: true })) })

// ——— Les autres écrans (pages.js) ———
const pages = creerPages($('page'), {
  e, agir, tout: () => tout, telephone: () => moduleTelephone, arrive: () => prete && !fige, peindre, faire, dire: (...a) => dire(...a), demander, rafraichir: () => rafraichir(), entendre, onde: (k) => monde?.onde(k), force: () => { const v = monde?.dedans().voix; return v?.x ?? v ?? 0 }, sousLigne: (l) => ligneSous(l), montrerLesTours, masquer: () => { if (t && e.ici !== 'agenda') masquer() },
  // (une colonne défile : le trait de lumière reste au bas de ce qui est choisi)
  tracer() { if (!derniere || !t) return; derniere.traits = [...derniere.traits.filter((z) => !z.cle.startsWith('ici-page')), ...pages.traits(t).map((z) => ({ ...z, sol: true }))]; monde.traits(derniere.traits, true) },
})
// la touche « retour » : elle referme d'abord la fiche ouverte, puis ramène à l'agenda (une fiche déjà refermée au doigt ne demande pas de la toucher deux fois)
addEventListener('popstate', (ev) => { if (e.ici === 'agenda' || pages.fermer()) return; if (ev.state?.ecran) history.back(); else agir.ecran('agenda', true) })

// ——— Les voix dans l'anneau : il gonfle avec celle qui parle, la sienne ou celle qu'il écoute ———
let bouclee = 0
function entendre(source) {
  cancelAnimationFrame(bouclee); if (!source) { monde.voix(0); return }
  const lui = oreille(), client = oreille(); let avant = performance.now()
  const image = (h) => { bouclee = requestAnimationFrame(image); const dt = Math.min(.05, Math.max(0, (h - avant) / 1000)); avant = h; monde.voix(Math.min(1, Math.max(lui(source.dite(), dt).force, .8 * client(source.recue(), dt).force))) }
  bouclee = requestAnimationFrame(image)
}

// ——— Lui parler : ses mots s'écrivent pendant qu'on les dit, puis ECHOID relit ce qu'il a compris. On peut répondre « oui » de vive voix ———
let dictee = null
const OUI = /^(oui|ouais|ok|okay|d['’ ]accord|vas[- ]y|allez[- ]y|c['’ ]est ça|c['’ ]est bon|exactement|parfait|très bien)\b/i, NON = /^(non|laisse|laissez|annule|annulez|stop|arrête|arrêtez|pas maintenant)\b/i
function laisserLaDictee() { const d = dictee; dictee = null; e.ecoute = false; e.entendu = false; d?.laisser() }
function ecouter(reponse = false) {
  laisserLaDictee(); e.ecoute = true; const plume = e.foyer?.question ? $('reponse') : $('phrase'); if (!reponse) { plume.value = ''; monde.onde(.7) } const foyer = e.foyer
  const moi = dictee = Dictee.dicter({
    auDoigt: !souris.matches, surForce: (f) => { if (dictee === moi || !dictee) monde.voix(.95 * f) },
    surMots(m) { if (dictee !== moi || reponse) return; plume.value = m; if (!e.entendu) { e.entendu = true; peindre({ leger: true, vite: true }) } else grandir() },
    surFin(m, panne, bloquee) {
      if (dictee !== moi) return; dictee = null; e.ecoute = false; e.entendu = false
      if (reponse) {
        // (« oui », « non », le nom d'un des choix ; autre chose : c'est une nouvelle demande)
        if (!m || e.foyer !== foyer) return peindre({ leger: true, vite: true }); const g = foyer.gestes ?? [], choix = foyer.options?.find((z) => m.toLowerCase().includes(z.mot.toLowerCase()) || z.mot.toLowerCase().includes(m.toLowerCase()))
        if (choix) return choix.faire(); if (OUI.test(m)) return (g.find((z) => z.cle === 'oui') ?? g.find((z) => z.cle === 'bien'))?.faire?.(); if (NON.test(m)) return foyer.question ? g.find((z) => z.cle === 'non').faire() : fermer()
        plume.value = m; return comprendreDeViveVoix()
      }
      if (m) { plume.value = m; return comprendreDeViveVoix() }
      e.ecrit = bloquee && !foyer?.question; peindre({ leger: !t.tel, vite: true }); if (bloquee && !t.tel) plume.focus(); if (panne) dire(panne, null, true)
    },
  })
  peindre({ leger: !t.tel, vite: true })
}
function comprendreDeViveVoix() { lire(true); if (e.foyer?.genre === 'reponse' && (e.foyer.options || e.foyer.gestes?.some((z) => z.cle === 'oui'))) setTimeout(() => { if (e.foyer?.genre === 'reponse' && !dictee) ecouter(true) }, 350) }

// ——— Relire une conversation ———
const GESTES = { renseigner: 'Il relit les informations', voir_les_places: 'Il cherche une place', reserver: 'Il demande le rendez-vous', retrouver: 'Il cherche le rendez-vous', deplacer: 'Il demande le changement', annuler: 'Il demande l’annulation', prendre_un_message: 'Il note le message', noter_une_question: 'Il note votre question' }
function montrerLesTours(titre, tours) { $('lecture-titre').textContent = titre; $('tours').replaceChildren(...tours.map((l) => Object.assign(document.createElement('p'), { className: l.qui, textContent: l.texte }))); if (!$('lecture').open) $('lecture').showModal() }
async function lireLesConversations() {
  if (fige) return; const r = await demander('conversations').catch(() => null); if (!r?.ok) return
  // (les conversations comptent les secondes depuis 1970 : on les remet à l'heure du salon)
  const local = (s) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' }).format(new Date(s * 1000)).replace(' ', 'T')
  conversations = r.conversations.filter((c) => c.paroles > 1).map((c) => ({ ...c, moment: local(c.le) })); if (rangerLesAppels() && prete && e.ici === 'agenda' && !e.tenu && !e.revue && !e.neuf) peindre({ leger: true, vite: true })
}
// les appels qui n'ont donné ni rendez-vous ni message : ECHOID a répondu, le patron doit pouvoir les relire
function rangerLesAppels() {
  const avant = (e.appels ?? []).map((a) => a.id).join(), notes = [...tout.faits, ...tout.messages]
  e.appels = (conversations ?? []).filter((c) => !c.en_cours && !notes.some((f) => f.le >= c.moment && f.le <= T.plusMinutes(c.moment, Math.ceil((c.secondes ?? 0) / 60) + 1))).map((c) => ({ id: `c${c.id}`, le: c.moment, appel: c })); return e.appels.map((a) => a.id).join() !== avant
}
// d'où vient ce rendez-vous ou ce message : la conversation qui avait lieu quand il a été noté
function conversationDe(x) {
  const le = x.debut ? tout.faits.find((f) => f.rendez_vous === x.id && /pris|déplacé/.test(f.type))?.le : x.le; if (!le) return null
  return conversations?.find((c) => le >= c.moment && le <= T.plusMinutes(c.moment, Math.ceil((c.secondes ?? 0) / 60) + 1)) ?? null
}
async function lireLaConversation(c) {
  montrerLesTours(c.titre ?? 'La conversation', [{ qui: 'geste', texte: 'Un instant…' }])
  try { const r = await demander('conversation', { id: c.id }); montrerLesTours(c.titre ?? 'La conversation', r.ok ? r.tours.filter((l) => l.qui !== 'geste' || GESTES[l.geste]).map((l) => ({ qui: l.qui, texte: l.qui === 'geste' ? GESTES[l.geste] : joli(l.texte) })) : [{ qui: 'geste', texte: r.explication }]) } catch (erreur) { montrerLesTours('La conversation', [{ qui: 'geste', texte: erreur.message }]) }
}

// ——— ECHOID est en ligne : l'anneau respire tant qu'un client lui parle ———
let porteAncienne = false
// (personne n'a touché l'écran depuis un quart d'heure : il demande moins souvent. L'agenda en ligne a une limite de questions par mois, qu'ECHOID partage au téléphone)
const auCalme = () => e.repos && performance.now() - geste > NUIT * 1000
function enCommunication(l) { const avant = !!e.ligne; e.ligne = l; if (avant === !!l) return; monde.souffler(!!l); peindre({ leger: true, vite: true }); if (l) $('dit').textContent = 'ECHOID est en ligne avec un client.'; else { rafraichir(); setTimeout(lireLesConversations, 4000); setTimeout(lireLesConversations, 45_000) } }          // (l'appel fini, son titre met un moment à arriver)
async function guetter() {
  if (fige) return
  for (;;) {
    await pause(exemple ? 2000 : porteAncienne ? 45_000 : e.ligne ? 6000 : auCalme() ? 30_000 : 12_000); if (document.hidden || !prete || souci || e.ici === 'essai') continue
    // (la porte d'avant ne connaît pas encore cette question : on lit alors la liste des conversations, moins souvent)
    const r = await demander(porteAncienne ? 'conversations' : 'en_ligne').catch(() => null); if (r?.raison === 'geste') { porteAncienne = true; continue } if (!r?.ok || e.ici === 'essai') continue
    enCommunication(r.en_ligne ?? r.conversations?.find((c) => c.en_cours && Date.now() / 1000 - c.le < 1200) ?? null)
  }
}

// ——— Ce qui a changé sans lui ———
// Ce navigateur garde le numéro de la dernière chose qu'il a pu voir. Quand il revient, tout ce qui s'est passé depuis s'allume, une chose après l'autre, une seule fois.
const VU = exemple ? 'echoid-vu-exemple' : 'echoid-vu', dernierId = (x) => Math.max(0, ...x.faits.map((y) => y.id), ...x.messages.map((y) => y.id)), plusRecents = (id) => [...tout.faits, ...tout.messages.filter((m) => !m.question || !tout.messages.some((y) => y.question === m.question && y.id < m.id && y.traite === m.traite))].filter((f) => f.id > id).sort((a, b) => a.id - b.id)
let geste = performance.now(), vus = null, revues = 0
const devant = () => !document.hidden && !e.repos && performance.now() - geste < 120_000
const garder = (id) => { vus = id; try { localStorage.setItem(VU, String(id)) } catch { /* rien n'est gardé */ } }
// (la toute première fois, ou si l'agenda a été remis à neuf : tout est déjà vu)
function retenir() { const n = dernierId(tout); if (vus === null) { let g = null; try { g = localStorage.getItem(VU) } catch { /* rien n'est gardé */ } vus = g === null || Number(g) > n ? n : Number(g); if (vus === n) garder(n) } else garder(n) }
const nouvelleDe = (f) => { if (!f.type) { const m = lireMessage(f); if (m.question) return ['On vous demande', 'Question', m.nom === 'Sans nom' ? 'à lire ici' : net(m.nom)]; return ['À rappeler', net(m.telephone || 'Message'), net(m.nom)] } const r = tout.agenda.find((y) => y.id === f.rendez_vous); if (!r) return null; const j = jourCourt(r.debut), mot = /pris/.test(f.type) ? 'Réservé pour' : /annulé/.test(f.type) ? 'Annulé,' : 'Décalé,'; return [[`${mot} ${j}`, majuscule(j)], geante(r.debut), net(r.nom)] }
async function revenir() {
  if (!tout || !prete || fige || e.repos) return; const l = plusRecents(vus ?? Infinity).filter(nouvelleDe); garder(dernierId(tout)); if (!l.length || e.foyer || e.ecrit || e.tenu || e.neuf) return
  if (e.ici !== 'agenda') return dire(`Pendant votre absence : ${l.length > 1 ? `${l.length} nouvelles` : 'une nouvelle'}.`)
  if (l.length === 1) return annoncer(l[0])
  oublier(); if (e.vue === 'jour') { e.jour = T.dateDe(tout.maintenant); e.libre = true } const n = ++revues; e.revue = { passees: [], ici: null }; e.annonce = [['Pendant votre absence', 'En votre absence', 'Depuis'], String(l.length), 'nouvelles']; monde.courant(2.6); monde.onde(.8); peindre({ w: 14, vite: true })
  await pause(1700)
  for (const f of l.slice(-6)) { if (n !== revues || !e.revue) return; if (e.revue.ici) e.revue.passees.push(e.revue.ici); e.revue.ici = f; e.annonce = nouvelleDe(f); peindre({ w: 13, vite: true }); await pause(1500) }
  if (n !== revues || !e.revue) return; laisserLaRevue(); peindre({ w: 12, vite: true })
}
function laisserLaRevue() { if (!e.revue) return; revues++; e.revue = null; e.annonce = null }
// chaque nouvelle s'allume à sa place : le trait de lumière va de l'une à l'autre, et sa lueur reste jusqu'à la fin
function poserLaRevue(f) {
  if (!e.revue) return
  const ou = (x) => { const r = x.type && tout.agenda.find((y) => y.id === x.rendez_vous), d = r && T.dateDe(r.debut); return (x.type ? [r?.statut === 'confirmé' && `r${r.id}`, r?.statut === 'confirmé' && `s${r.id}`, `fait${x.id}`, `bas${x.id}`, r && `j${d}`, r && d === T.plusJours(e.jour, 1) && 'demain'] : [`m${x.id}`]).map((c) => f.places[c]).find(Boolean) }, dits = new Set()
  for (const x of [...e.revue.passees, e.revue.ici]) { const p = x && ou(x); if (!p) continue; const c = `${p.x}|${p.y}`, la = x === e.revue.ici
    if (p.haut && !dits.has(c)) { dits.add(c); f.mots.push({ cle: `revue${x.id}`, filet: true, x: p.x, l: p.x2 - p.x, y: p.y - p.haut, h: p.haut, k: 'lueur', lent: 900 }) }
    if (la) f.traits.push(p.y2 ? { cle: 'revue', x: p.x, x2: p.x, y: p.y, y2: p.y2, e: .95, f: [2.8, .3, 3.2, 0] } : { cle: 'revue', x: p.x, x2: p.x2, y: p.y, e: .9, f: [2.8, .40, 3.8, .8], voyage: true }) }
}

// ——— Au repos : personne ne touche l'écran depuis un moment. Il ne reste que l'heure et le prénom du prochain ———
// (des clients peuvent le voir : jamais un nom entier, jamais un numéro. Un geste, et tout revient)
const REPOS = 180, NUIT = 900
const ouvert = () => T.ouvertures(tout, tout.maintenant).some(([a, b]) => a <= tout.maintenant && b > tout.maintenant), prenom = (n) => n.split(' ').slice(0, /^(m\.?|mr|mme|mlle|dr|madame|monsieur)$/i.test(n.split(' ')[0]) ? 2 : 1).join(' ')
let veille = null
function seReposer() {
  if (fige || !prete || !tout) return; const seul = (performance.now() - geste) / 1000
  if (e.repos) { if (seul > NUIT && !ouvert() && !e.ligne && monde.etat.vit) monde.arreter(); return }          // (la nuit, le salon est fermé et personne n'est là : la machine se repose)
  if (seul < REPOS || document.hidden || e.foyer || e.ecrit || e.tenu || e.neuf || e.revue || e.numero || pages.occupe() || document.querySelector('dialog[open]')) return
  chezLAgenda(); oublier(); e.repos = true; e.vue = 'jour'; e.jour = T.dateDe(tout.maintenant); e.libre = true; e.repli = e.plus = 0; corps.classList.add('repos'); peindre({ w: 7, adieu: 900 })
  // pendant les heures d'ouverture, une tablette posée à l'accueil ne s'éteint pas
  if (ouvert() && Math.min(screen.width, screen.height) >= 700) navigator.wakeLock?.request('screen').then((v) => { if (e.repos) veille = v; else v.release() }, () => {})
}
function auRepos() {
  const f = feuille(), m = tout.maintenant, base = t.tel ? telephone({ ...e, foyer: null, ecrit: false, annonce: null }, t, agir) : ordinateur({ ...e, foyer: null, annonce: null }, t, agir), { horizon: hz, rayon: R } = base.monde, p = prochain(tout), la = auFauteuil(tout), auj = T.dateDe(m)
  const qui = p && T.dateDe(p.debut) === auj ? `${prenom(p.nom)}, ${T.dansCombien(p.debut, m)}` : la ? `${prenom(la.nom)}, jusqu’à ${T.direHeure(la.fin)}` : p ? `${prenom(p.nom)}, ${T.direJour(p.debut, m)} à ${T.direHeure(p.debut)}` : ouvert() ? 'Personne d’attendu' : 'Le salon est fermé'
  if (e.nouvelle && performance.now() > e.nouvelle.jusqua) e.nouvelle = null
  coeurDePage(f, t, e.nouvelle ?? { petit: e.ligne ? ['ECHOID est en ligne', 'En ligne'] : [majuscule(T.direDate(m)), majuscule(`${T.jourDe(m)} ${Number(m.slice(8, 10))}`)], geant: T.direHeure(m), qui }, { cx: t.L / 2, hz, R, tel: t.tel })
  return { ...f, sol: base.sol, avisY: base.avisY, monde: base.monde, barre: base.barre }
}
function seReveiller() {
  if (!e.repos) return; e.repos = false; corps.classList.remove('repos'); if (!monde.etat.vit) monde.tourner(); veille?.release().catch(() => {}); veille = null
  peindre({ w: 9, vite: true, retard: 16 }); rafraichir(false, true).then(() => setTimeout(revenir, 900))
}
// un vrai geste. (quand l'écran change, le navigateur invente des mouvements de souris sans que la main ait bougé)
let sx = 0, sy = 0, premierGeste = -1e9
function signeDeVie(ev) {
  if (ev.type === 'pointermove') { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 9) return; sx = ev.clientX; sy = ev.clientY }
  const seul = performance.now() - geste; geste = performance.now(); if (!tout || !prete || fige) return
  // (ce premier geste ne fait que réveiller l'écran : il ne touche à rien d'autre)
  if (e.repos) { if (ev.type !== 'pointermove') { premierGeste = performance.now(); if (ev.cancelable) ev.preventDefault(); ev.stopPropagation() } return seReveiller() }
  if (seul > 120_000) setTimeout(revenir, 500)
}
for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) addEventListener(n, signeDeVie, { capture: true, passive: false })
addEventListener('click', (ev) => { if (performance.now() - premierGeste < 700) { premierGeste = -1e9; ev.preventDefault(); ev.stopPropagation() } }, true)

// ——— Se tenir à jour ———
const enTexte = (html) => { const d = document.createElement('div'); d.innerHTML = html.replace(/<s[^>]*>h<\/s>/g, ' h '); return d.textContent.replace(/ +/g, ' ').trim() }
async function rafraichir(muet = false, absent = false) {
  try {
    const avant = tout, r = await demander('tout'); if (!r.ok || !r.salon) throw new Souci(r.explication ?? 'Votre agenda n’est pas encore prêt pour l’application.'); recevoir(r); if (souci) { souci = ''; e.avis = null }
    if (!avant) { retenir(); return true } const neufs = plusRecents(dernierId(avant))
    if (neufs.length) lireLesConversations(); if (neufs.length && !muet && !e.tenu && !absent) { if (devant() && neufs.length > 1) revenir(); else { if (devant()) retenir(); annoncer(neufs[0]) } } else if (!e.tenu && !muet && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) peindre({ w: 13, vite: true, leger: e.ici !== 'agenda' }); return true
  } catch (erreur) { if (!(erreur instanceof Souci)) console.error(erreur); if (erreur.message) { souci = erreur.message; if (tout && prete) dire(erreur.message, null, true); else $('panne').textContent = erreur.message } return false }
}
async function suivre() { for (;;) { await pause(!tout || souci || exemple ? 5000 : auCalme() ? 60_000 : 20_000); if (!document.hidden && !e.tenu) { await rafraichir(); demarrer() } } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && tout) { geste = performance.now(); if (e.repos) seReveiller(); else rafraichir(false, true).then(() => { revenir(); lireLesConversations() }) } })
let minute = ''; const battre = () => { if (!prete || fige || document.hidden) return; const m = maintenant(); perle(); if (m !== minute) { if (minute && T.dateDe(minute) !== T.dateDe(m) && e.jour === T.dateDe(minute)) { e.jour = T.dateDe(m); e.libre = true } minute = m; if (e.ici !== 'agenda' && !pages.occupe() && !pages.ouverte) pages.perimer(); if (!e.tenu && !e.apercu && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) peindre({ w: 8, leger: true }) } seReposer() }; setInterval(battre, 1000)
// (en ligne, on entre avec un lien : le même endroit le demande, si l'adresse ne l'a pas)
if (enLigne) { $('cle-titre').textContent = 'Votre lien personnel'; Object.assign($('cle-phrase'), { type: 'text', autocomplete: 'off', placeholder: appareil ? 'Ou collez-le ici' : 'Collez-le ici', ariaLabel: 'Votre lien personnel' }) }
demanderLaCleAvec((refus) => new Promise((fini) => { const b = $('cle'); $('cle-refus').textContent = refus || (appareil ? 'Il est resté dans Chrome, là où vous ouvriez ECHOID avant.' : enLigne ? 'ECHOID s’ouvre avec le lien que vous avez reçu.' : ''); b.returnValue = ''; b.showModal(); if (appareil) document.activeElement.blur(); b.addEventListener('close', () => { fini(b.returnValue === 'oui' ? $('cle-phrase').value.trim() : ''); $('cle-phrase').value = '' }, { once: true }) }))
if (appareil) $('cle-phrase').before(Object.assign(document.createElement('button'), { type: 'button', textContent: 'Le reprendre dans Chrome', style: 'display: block; margin: 20px 0 14px', onclick: () => appareil.dire('reprendre') }))          // (d'abord la touche, qui évite de chercher le lien : android/reprise.js)
for (const b of document.querySelectorAll('[data-ferme]')) b.onclick = () => b.closest('dialog').close()

// ——— Les alertes : une nouvelle arrive pendant qu'on regarde, ou l'on vient de toucher une notification ———
async function ouvrirLAlerte({ rendez_vous, journal }) {
  if (e.repos) seReveiller(); await rafraichir(true); if (e.ici !== 'agenda') agir.ecran('agenda')
  const r = tout.agenda.find((y) => y.id === Number(rendez_vous)), m = tout.messages.find((y) => y.id === Number(journal)); if (r) agir.fait({ rendez_vous: r.id }); else if (m) agir.message(m); else return revenir(); garder(dernierId(tout))
}
const entendreLAlerte = (dit) => { if (!prete) return; if (dit?.ouvrir) ouvrirLAlerte(dit.ouvrir); else if (dit?.alerte && !document.hidden && !e.tenu) rafraichir() }
navigator.serviceWorker?.addEventListener('message', ({ data }) => entendreLAlerte(data)); relais?.ecouter(entendreLAlerte)

// ——— En route : l'horizon se tire, l'arche s'allume, puis les mots, dans l'ordre où on les lit ———
const ouvrir = () => { monde.cacher(); monde.naitre(); mots.vider(); peindre({ attente: 520, retard: 30, sens: [0, 12], force: true }) }
// (une carte graphique trop vieille, ou absente : le trou noir se montre en photo, et tout le reste marche)
async function laLumiere(o) { try { if (Q.has('photo')) throw new Error('en photo, pour essayer'); await noirAffiche; return await creerMonde($('lumiere'), o).ouvrir() } catch (x) { corps.dataset.lumiere = `en photo : ${x.message}`; return (await import('./lumiere/fixe.js')).creerMondeFixe($('lumiere'), o) } }
// (la version 34 gardait une lumière moins fine d'un jour à l'autre : refusé. Sa note s'efface, et la lumière repart comme avant)
try { if (JSON.parse(localStorage.getItem('echoid-finesse') ?? '[]').length > 3) localStorage.removeItem('echoid-finesse') } catch { /* rien n'est gardé */ }
await Promise.all([rafraichir(), Promise.all([200, 270, 450, 500].map((g) => document.fonts.load(`${g} 16px Inter`))).then(() => (fige || CALME.matches ? 0 : mots.apprendre(taille().S))), (async () => { const forme = taille().tel; if (forme) { moduleTelephone = await import('./agenda_telephone.js'); ({ telephone } = moduleTelephone) } monde = await laLumiere({ telephone: forme, fige, matiere: Q.get('matiere') ?? 'vingt-quinze', filantes: Q.has('filantes') || !Q.has('matiere') }) })()])
// une répétition, rideau fermé : tout est dessiné une fois sans que rien ne se voie, et l'ouverture ne bute sur rien
async function repeter() { const s = $('ecran').style; s.opacity = .004; monde.cacher(); peindre({ premier: true }); monde.repeter(); for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); s.opacity = '' }
// les autres vues s'écrivent d'avance, pendant que rien ne bouge. (au doigt : par toutes petites gorgées, et seulement quand rien ne presse ; l'ouverture reste fluide, même sur un vieux téléphone)
async function rienNePresse(repos = 0) { monde.occuper?.(false); await pause(repos); while (document.hidden || monde.enRoute || monde.pose?.() === false || performance.now() - geste < 800) await pause(200); monde.occuper?.(true) }
async function preparerLesVues() {
  await pause(2300); const doux = t.tel || matchMedia('(pointer: coarse)').matches; if (doux) for (let i = 0; i < 150 && monde.alaise === false; i++) await pause(200)          // (d'abord la lumière trouve son allure, trente secondes au plus ; ensuite le reste se prépare)
  try { await ecrireDAvance(doux) } finally { monde.occuper?.(false) }
}
async function ecrireDAvance(doux) { for (const vue of ['semaine', 'mois', 'jour']) { while (document.hidden || monde.enRoute) await pause(400); if (vue !== e.vue) await mots.chauffer((t.tel ? telephone : ordinateur)({ ...e, vue, foyer: null, annonce: null, neuf: null, tenu: null }, t, agir).mots, doux && (async (repos) => { await rienNePresse(repos); return vue !== e.vue })) } while (document.hidden || monde.enRoute) await pause(400); await pages.chauffer(t, doux && rienNePresse) }
function demarrer() {
  if (prete || !tout || !monde) return; prete = true; $('panne').textContent = ''; e.exemple = EXEMPLES(); globalThis.echoid = { pages, revenir, seReposer, attendre: (s) => { geste = performance.now() - s * 1000; seReposer() }, ligne: enCommunication, entendre, dicter: ecouter,  battre, attente: () => vue?.d * 60, e, agir, mots, monde, peindre, faire, ouvrir, rafraichir, get tout() { return tout } }
  if (fige) { peindre({ direct: true }); monde.figer() } else if (CALME.matches) peindre({ direct: true }); else repeter().then(() => { ouvrir(); monde.tourner(); setTimeout(() => { lireLesConversations(); revenir() }, 3200); return preparerLesVues() }).catch((x) => console.error(x))
  corps.classList.add('ouvert'); globalThis.pret = performance.now()
  // (ce que l'adresse demande une seule fois s'en efface aussitôt)
  const demande = (...noms) => { const d = Object.fromEntries(Q); for (const c of noms) Q.delete(c); history.replaceState(history.state, '', `./${`${Q}` && `?${Q}`.replace(/=(?=&|$)/g, '')}`); return d }, tard = (ms) => (fige || CALME.matches ? 0 : ms)
  if (Q.has('alerte')) { const d = demande('alerte', 'id', 'rendez_vous', 'journal'); setTimeout(() => ouvrirLAlerte(d), tard(1500)) }
  if (relais?.alerte) setTimeout(() => ouvrirLAlerte(relais.alerte), tard(1500))          // (touchée sur le téléphone, et c'est l'application qui a ouvert la page)
  // (il arrive du navigateur : l'écran s'ouvre d'abord, puis le téléphone pose sa question)
  if (Q.has('venu')) { const d = demande('venu', 'alertes', 'ancien'); setTimeout(() => reprendre(d).then((r) => { if (r) { recevoir(r); dire(d.alertes === 'tout' ? 'ECHOID vous préviendra ici pour tout.' : 'ECHOID vous préviendra ici pour l’essentiel.') } }, (x) => dire(x.message, null, true)), tard(3800)) }
  if (ancienneIcone()) setTimeout(() => dire('Ici, c’est l’ancienne icône. Enlevez-la, et gardez l’autre.', null, true), tard(3600))
  appareil?.dire('prete')
  if (Q.has('telephone') && !enLigne) import('./telephone.js').then((x) => x.montrer(dire)).catch((x) => console.error(x))
  const redire = () => { if (e.ici === 'salon' && !pages.occupe()) { pages.perimer(); peindre({ leger: true, vite: true }) } }
  surveiller(redire); seReconnaitre(tout).then((r) => { if (r?.salon) recevoir(r); if (r) redire() }).catch(() => {})
}
demarrer(); suivre(); guetter()
