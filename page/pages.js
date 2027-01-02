// Les quatre autres écrans : Mon salon, Ce qu'il sait, Sa voix, L'essayer. Chacun dit ce qu'il montre (ecran_*.js) ; ici, on le pose sous l'horizon, dans
// la même grille que l'Agenda. Ce qu'on touche s'ouvre juste sous le cœur, et le cœur dit en grand ce qu'on est en train de régler.
import { AIR, BASE, enBas, enTete, feuille, mesures, ouvrirFoyer, quiTient } from './agenda.js'
import { geste, net, phraseQuiTient } from './ecriture.js'
import { essai } from './ecran_essai.js'
import { salon } from './ecran_salon.js'
import { savoir } from './ecran_savoir.js'
import { voix } from './ecran_voix.js'
import { h, ico } from './elements.js'

export const ECRANS = { salon, savoir, voix, essai }

// « 9 h 30 à 19 h », « 28 € », « 2 h 30 » : les chiffres en grand, les petits mots en petit
const grand = (texte) => net(texte).replace(/(\d+)[ \u00a0]h[ \u00a0](\d\d)/g, '$1<i>h</i>$2').replace(/(\d)[ \u00a0](h|min|€|jours?|mois)(?![a-zé])/g, '$1<i>$2</i>').replace(/[\u2002 ]à[\u2002 ]/g, '<i>à</i>')

// Au cœur. La plus longue façon de le dire qui ne touche pas l'anneau ; ce qui est écrit en grand rétrécit s'il est long.
export function coeurDePage(f, t, c, { cx, hz, R, tel = false }) {
  const k = R / (tel ? 148 : 226), { pose, zone } = f
  const t1 = tel ? Math.max(11.6, 13.2 * k) : Math.max(13.2, 14.6 * k), y1 = (tel ? 100 : c.bouton ? 156 : 148) * k, y2 = (tel ? (c.bouton ? 70 : 64) : c.bouton ? 108 : 95) * k, y3 = tel ? 26 * k : 42 * k, t3 = tel ? Math.max(12.6, 17 * k) : Math.max(15.5, 20.5 * k)
  // (« ras » : au téléphone, une phrase peut venir à trois points du cercle avant qu'on prenne la plus courte)
  if (c.petit?.length) pose('coeur1', quiTient(c.petit, tel && c.ras ? (R - 3) / AIR : R, y1 + t1 * .36, t1, t.large), { x: cx, y: hz - y1, t: t1 }, 'c moyen')
  // (« court » : la même chose en moins de mots, si l'écran est trop petit pour l'écrire lisiblement)
  const mot = /^\D/.test(c.geant), mini = tel ? 13 : 17, plein = (tel ? (mot ? 34 : 46.5) : mot ? 50 : 66) * k, place = 2 * Math.sqrt(Math.max(1, (.83 * R) ** 2 - (y2 + plein * .3) ** 2)), html = [c.geant, c.court].filter(Boolean).map(grand).find((x, i, tous) => i === tous.length - 1 || plein * place / t.mesurer(x, plein) >= mini), l = t.mesurer(html, plein), g = Math.max(mini, l > place ? plein * place / l : plein)
  pose('coeur2', html, { x: cx, y: hz - y2, t: g, i: (tel ? 46.5 : 66) * k }, `c heure ${c.chiffres ? 'chrono' : ''}`)
  if (c.bouton) {
    const w = tel ? (c.bouton.length > 9 ? 130 : 104) : 124; f.pieces.push({ cle: 'essayer', type: tel ? 'capsule' : 'essayer', x: cx, y: hz - y3, l: w }); pose('essayer', geste(c.signe, c.bouton, tel ? 14 : 15, 8), { x: cx, y: hz - y3, t: tel ? 14.5 : 15.5, g: 500 }, 'c')
    zone('essayer', cx - w / 2 - 8, hz - y3 - 26, w + 16, 52, c.titre ?? c.bouton, c.toucher, { verre: 'essayer', k: 'rond', mots: ['essayer'] })
  } else {
    // (« quoi » peut donner plusieurs façons de le dire : la première qui tient sans être coupée)
    const large = 2 * Math.sqrt((.83 * R) ** 2 - (y3 + t3 * .4) ** 2) - 6, dit = c.qui || (Array.isArray(c.quoi) ? c.quoi.find((x) => t.large(net(x), t3 * .8, 480) <= large) ?? c.quoi.at(-1) : c.quoi)
    if (dit && c.signe) pose('coeur3', geste(c.signe, net(dit), t3 * .82, 7), { x: cx, y: hz - y3, t: t3, g: 480, e: -.012 }, 'c')
    else if (dit) { const [d, td] = phraseQuiTient(dit, large, t3, (x, q) => t.large(x, q, 480), .78); pose('coeur3', net(d), { x: cx, y: hz - y3, t: td, i: Math.round(t3 * 1.4), g: 480, e: -.012 }, 'c') }
    if (c.toucher) zone('coeur', cx - 140 * k, hz - (tel ? 124 : 172) * k, 280 * k, (tel ? 118 : 160) * k, c.titre ?? c.geant, c.toucher, { mots: ['coeur3'] })
  }
}

// o : ce que l'application prête aux écrans (application.js)
export function creerPages(boite, o) {
  const { e } = o, uis = Object.fromEntries(Object.keys(ECRANS).map((n) => [n, {}]))
  let repose = 0, d = null, perimee = true, montree = '', ouverte = '', dessous = null, S = 1
  const x = {
    get tout() { return o.tout() }, get ui() { return uis[e.ici] ?? {} }, get ici() { return e.ici },
    faire: o.faire, dire: o.dire, demander: o.demander, rafraichir: o.rafraichir, montrerLesTours: o.montrerLesTours, ciel: { entendre: o.entendre, onde: o.onde, force: o.force },
    aller: (nom) => o.agir.ecran(nom),
    redessiner() { perimee = true; o.peindre({ w: 17, vite: true }) },
    // ce qu'on règle s'écrit au cœur pendant qu'on le règle (vif : à chaque pas, sans attendre)
    essentiel(c, { vif = false } = {}) { if (!d) return; d.essentiel = c; if (dessous) dessous.textContent = c.qui && c.quoi ? c.quoi : ''; o.peindre({ leger: true, vite: true, w: 22, sec: vif, force: true }) },
  }
  const rangs = () => [...boite.querySelectorAll('.rang.choisi')], fini = (l) => l.filter((y) => y != null && y !== false)

  // ----- Poser ce que l'écran donne -----
  // (l'agenda répond pendant qu'on écrit : le champ où l'on est garde son texte et son curseur, et chaque colonne reste où elle était)
  function dessiner(t) {
    perimee = false; const nom = e.ici, arrive = montree !== nom, avant = document.activeElement, cle = boite.contains(avant) ? avant.dataset?.cle : null
    const memes = () => [...boite.querySelectorAll(`[data-cle="${CSS.escape(cle)}"]`)], rang = cle && !arrive ? memes().indexOf(avant) : -1, texte = rang >= 0 ? avant.donner?.() : null
    const hauts = arrive ? {} : Object.fromEntries([...boite.children].map((c) => [c.dataset.nom, c.scrollTop]))
    d = ECRANS[nom].dessiner(x); montree = nom; boite.hidden = boite.inert = false; boite.style.opacity = ''; boite.dataset.ecran = nom
    const f = d.fiche, neuve = (f?.cle ?? '') !== ouverte; ouverte = f?.cle ?? ''; dessous = f ? h('p', { class: 'dessous' }, d.essentiel.qui && d.essentiel.quoi ? d.essentiel.quoi : '') : null
    const fiche = f && h('section', { class: `fiche ${neuve ? 'neuve' : ''}`, 'aria-label': f.nom }, dessous, fini(f.contenu.flat(9)), !t.tel && h('button', { type: 'button', class: 'action fermer', 'data-cle': 'fermer', surClick: () => fermer() }, ico('fermer'), h('span', {}, 'Fermer')))
    const colonne = (n, l) => h('div', { class: `colonne ${n}`, 'data-nom': n, surScroll: (ev) => { ombrer(ev.currentTarget); o.tracer(); clearTimeout(repose); repose = setTimeout(o.masquer, 160) } }, fini(l))
    // (la touche « retour » du téléphone refermera d'abord cette fiche)
    if (f && neuve && !history.state?.fiche) history.pushState({ ...history.state, fiche: true }, '')
    // (les mots de l'appel ne bougent pas quand l'agenda se met à jour)
    if (d.entier && !arrive && boite.contains(d.entier[0])) return placer(t)
    const l = d.entier ? [colonne('entier', d.entier)] : t.tel ? [colonne('seule', f ? [fiche] : [d.sous && h('p', { class: 'second sous' }, d.sous), ...d.gauche, ...d.centre, ...d.droite])] : [colonne('gauche', d.gauche), colonne('centre', f ? [fiche] : d.centre), colonne('droite', d.droite)]
    boite.classList.toggle('arrive', arrive); if (arrive || neuve) boite.classList.toggle('attend', arrive && !!o.arrive()); boite.replaceChildren(...l); placer(t)
    for (const c of l) { const n = c.dataset.nom; if (hauts[n] && !(neuve && (n === 'centre' || t.tel))) c.scrollTop = hauts[n]; ombrer(c) }
    if (arrive) [...boite.querySelectorAll('h2, .rang, .colonne > section > :not(.rang, h2)')].forEach((y, i) => y.style.setProperty('--i', Math.min(i, 24)))
    if (cle) { const m = memes()[Math.max(0, rang)]; if (texte && m?.reprendre) m.reprendre(texte); else { texte?.noter(); m?.focus({ preventScroll: true }) } }
    // au clavier, on écrit tout de suite ; au doigt, le clavier ne saute pas à la figure
    if (f && neuve && f.ecrire && !t.tel) boite.querySelector('.fiche .champ')?.focus({ preventScroll: true })
  }
  // les colonnes suivent la grille de l'Agenda ; elles défilent quand il y en a trop
  let places = {}
  function cases(t, E) {
    const { cx, v, G, col, bas } = mesures(t), hz = (E.grand ? BASE.jour : BASE.mois)[0] * v, haut = hz + 27, C = Math.min(2.3 * col, 560), serre = G + 2 * col > cx - 330
    // (fenêtre étroite : la barre du bas passe sous les trois colonnes, et ce qu'ECHOID vient de dire aussi)
    const pied = serre ? bas - (e.avis ? 74 : 44) : t.H - 40
    return { gauche: [G, haut, 2 * col, pied - haut], centre: [cx - C / 2, haut, C, bas - 72 - haut], droite: [G + 5 * col, haut, 2 * col, pied - haut], entier: [cx - 480, hz + 36, 960, bas - 60 - hz - 36] }
  }
  function placer(t) { for (const c of boite.children) { const p = places[c.dataset.nom]; if (p) ['left', 'top', 'width', 'height'].forEach((k, i) => { c.style[k] = `${p[i] * t.S}px` }); ombrer(c) } S = t.S }
  function ombrer(c) { c.classList.toggle('dessus', c.scrollTop > 4); c.classList.toggle('dessoute', c.scrollTop + c.clientHeight < c.scrollHeight - 4) }

  // les trois écrans de réglages se dessinent une fois d'avance, derrière un voile invisible : la première fois qu'on y va, rien ne se fige. (calme : au doigt, un morceau à la fois, et seulement quand rien ne presse)
  async function chauffer(t, calme = null) {
    const ranger = () => { boite.hidden = true; boite.inert = false; boite.style.opacity = boite.className = ''; boite.replaceChildren() }
    for (const nom of ['salon', 'savoir', 'voix']) {
      if (calme) await calme(600); if (e.ici !== 'agenda') return; const y = ECRANS[nom].dessiner(Object.create(x, { ui: { value: { accords: {} } }, ici: { value: nom }, demander: { value: () => new Promise(() => {}) } }))
      const l = t.tel ? [['seule', [...y.gauche, ...y.centre, ...y.droite]]] : ['gauche', 'centre', 'droite'].map((n) => [n, y[n]]); places = t.tel ? { seule: [24, 300, t.L - 48, t.H - 400] } : cases(t, ECRANS[nom])
      boite.style.opacity = .004; boite.inert = true; boite.hidden = false; boite.className = 'arrive'; boite.replaceChildren(...l.map(([n, z]) => h('div', { class: `colonne ${n}`, 'data-nom': n }, fini(z)))); const suite = calme ? [...boite.children].flatMap((c) => [...c.children].map((m) => [c, m])) : []; for (const [, m] of suite) m.remove(); placer(t)
      for (const [c, m] of suite) { await calme(120); if (e.ici !== 'agenda') return; c.append(m); for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame) }
      if (calme) { await calme(120); if (e.ici !== 'agenda') return; placer(t) } for (let i = 0; i < 9; i++) await new Promise(requestAnimationFrame)          // (entière : l'ombre au bas des colonnes se prépare aussi)
      if (calme && e.ici === 'agenda') ranger()
    }
    if (e.ici === 'agenda') ranger()
  }

  // ----- La feuille : ce que la lumière et les mots écrivent autour -----
  function feuilleDePage(t) {
    const f = t.tel ? auTelephone(t) : aLOrdinateur(t); f.traits.push(...traits(t)); return f
  }
  function aLOrdinateur(t) {
    const f = feuille(), m = mesures(t), { cx, v, G, D, col, bas } = m, E = ECRANS[e.ici], [H0, R0] = E.grand ? BASE.jour : BASE.mois, hz = H0 * v, R = R0 * v, Y1 = 236 * v; places = cases(t, E)
    if (perimee || montree !== e.ici) dessiner(t); else placer(t)
    const foyer = !!e.foyer; boite.classList.toggle('derriere', foyer)
    enTete(f, e, t, o.agir, m); const c = e.annonce ?? e.foyer?.coeur; coeurDePage(f, t, c ? enAnnonce(c) : d.essentiel, { cx, hz, R })
    f.pose('titre', net(d.titre), { x: G - 1, b: Y1, t: 36, g: 270, e: -.026, balise: 'h1' }); if (d.sous) f.pose('sous-titre', net(d.sous), { x: G, y: Y1 + 37, t: 16.5 }, 'moyen')
    if (foyer) ouvrirFoyer(f, e, { cx, hz, y: hz + 60, bas, max: Math.min(620, 2.6 * col) }, o.agir); else if (d.dessous) d.dessous.forEach((l, i) => f.pose(`centre${i + 1}`, net(l), { x: cx, b: hz + 60 + i * 28, t: i ? 15.5 : 20, g: i ? 450 : 500, e: i ? undefined : -.012 }, i ? 'c moyen' : 'c'))
    let barre = { x: cx - 226, y: bas, l: 420, t: 16.5 }; if (E.grand) { if (d.bas?.length) f.rangee('bas', d.bas, { cx, y: bas, t: 16.5, air: 44 }, t.large) } else barre = enBas(f, e, t, o.agir, m)
    return { ...f, sol: [hz, bas - 40], monde: { vue: E.grand ? 'jour' : 'mois', horizon: hz, rayon: R }, barre }
  }
  function auTelephone(t) {
    const E = ECRANS[e.ici]; if (perimee || montree !== e.ici) dessiner(t)
    return o.telephone().pageTelephone(e, t, o.agir, { titre: E.nom, grand: E.grand, ouverte: !!ouverte, foyer: !!e.foyer,
      remplir(cadre) { places = { seule: cadre, entier: cadre }; placer(t); boite.classList.toggle('derriere', !!e.foyer || e.ecrit); return d },
      coeur: (f, ou) => { const c = e.annonce ?? e.foyer?.coeur; coeurDePage(f, t, c ? enAnnonce(c) : d.essentiel, { ...ou, tel: true }) }, fermer })
  }
  // (l'Agenda écrit son cœur en trois morceaux déjà mis en forme : « 12<i>h</i>45 »)
  const enAnnonce = ([a, b, c]) => ({ petit: a, geant: String(b).replace(/<i>h<\/i>(?=\d)/, ' h ').replace(/<i>h<\/i>/, ' h').replace(/<[^>]*>/g, ''), qui: c })
  // le trait de lumière, au bas de ce qui est choisi
  function traits(t = { S }) {
    if (boite.hidden) return []; const o0 = boite.getBoundingClientRect(), s = t.S
    return rangs().map((r, i) => { const b = r.getBoundingClientRect(), c = r.closest('.colonne').getBoundingClientRect(), y = b.bottom - new DOMMatrixReadOnly(getComputedStyle(r).transform).m42;          // (là où la ligne sera posée, même si elle arrive encore)
      return y > c.bottom - 4 || y < c.top + 6 ? null : { cle: `ici-page${i || ''}`, x: (b.left - o0.left) / s, x2: (b.right - o0.left) / s, y: (y - o0.top) / s, e: .75, f: [2.4, .34, 3.6, .78], voyage: true } }).filter(Boolean)
  }

  // la place de chaque mot près de l'horizon, pour que les étoiles s'en écartent
  function boites(t) {
    if (boite.hidden) return []; const z = boite.getBoundingClientRect(), s = t.S, l = document.createRange(), bas = z.top + z.height * .62, vues = []
    for (const y of boite.querySelectorAll('h2, .nom, .quoi, .prix, .second, small, .phrase :is(b, span), .plages, .champ, .pas, .touches, .choix, .echange p, .plein, .jouer, .voyant, .dessous')) { l.selectNodeContents(y); let r = l.getBoundingClientRect(); if (!r.width) r = y.getBoundingClientRect(); if (r.width && r.top < bas && r.bottom > z.top) vues.push([(r.left - z.left) / s, (r.top - z.top) / s, r.width / s, r.height / s]) }
    return vues
  }

  // ----- Refermer ce qu'on avait ouvert ; quitter l'écran -----
  const enLecture = () => e.ici === 'voix' && uis.voix.ma?.etape === 'lit'                 // (le patron est en train de lire pour donner sa voix)
  function fermer() { if (!ouverte) return false; Object.assign(x.ui, { ouvert: null, cal: null, neuve: null, regle: null, email: null, heures: null }); x.redessiner(); return true }
  function quitter(nom) {
    ECRANS[nom]?.quitter?.(x); Object.assign(uis[nom] ?? {}, { ouvert: null, cal: null, neuve: null, regle: null, email: null, heures: null }); montree = ouverte = ''; d = null; perimee = true
    const c = document.activeElement; if (boite.contains(c)) c.blur(); boite.hidden = true; boite.replaceChildren()
  }

  // la ligne qu'on survole s'éclaire comme dans l'Agenda ; toucher à côté referme
  boite.addEventListener('pointerover', (ev) => { if (ev.pointerType !== 'mouse') return; const r = ev.target.closest?.('.rang:not(.choisi)'); if (!r) return o.sousLigne(null); const b = r.getBoundingClientRect(), z = boite.getBoundingClientRect(); o.sousLigne([(b.left - z.left) / S, (b.right - z.left) / S, (b.bottom - z.top) / S]) })
  boite.addEventListener('pointerleave', () => o.sousLigne(null))

  return {
    feuille: feuilleDePage, traits, boites, chauffer, enLecture, fermer, quitter, ouvrir(nom, cle) { uis[nom].ouvert = cle; o.agir.ecran(nom) }, perimer() { perimee = true }, get ouverte() { return !!ouverte }, get x() { return x },
    // (l'exemple écrit dans la barre doit y tenir en entier)
    exemples: (t) => { const l = ECRANS[e.ici].exemples(o.tout()), tient = l.filter((y) => t.tel || t.large(`Dites-lui, par exemple : « ${y} »`, 16.5) < 430); return tient.length ? tient : l }, occupe: () => !!ECRANS[e.ici]?.occupe?.() || boite.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName),
  }
}
