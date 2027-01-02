// Les mots de l'écran. Chacun a une clé : quand l'écran change, un mot qui existe encore voyage jusqu'à sa nouvelle place, les autres s'effacent ou naissent.
// Tout se place en points (l'écran validé en compte 1920 de large) ; S dit combien de pixels vaut un point.
import { CALME, COURBE, duree } from './mouvement.js'

try { CSS.registerProperty({ name: '--encre', syntax: '<length>', inherits: false, initialValue: '0px' }) } catch { /* déjà fait */ }
export function creerMots(hote, touches) {
  const la = new Map(), zones = new Map(), partis = new Set(), socles = new Map(); let S = 1
  const probe = document.createElement('div'); probe.className = 'mesure'; probe.ariaHidden = 'true'; hote.append(probe)
  const px = (n) => `${+(n * S).toFixed(3)}px`
  // à quelle hauteur les lettres se posent, pour chaque taille d'écriture (mesuré une fois)
  function mesurerLesSocles(liste) {
    const f = [...new Set(liste.filter((m) => m.b !== undefined && !socles.has(`${m.t}/${m.i}`)).map((m) => `${m.t}/${m.i}`))]; if (!f.length) return
    probe.replaceChildren(...f.map((c) => { const [t, i] = c.split('/'), e = document.createElement('div'); e.style.fontSize = px(+t); e.style.lineHeight = px(+i); e.innerHTML = 'x<span></span>'; return e }))
    const r = [...probe.children].map((e) => e.lastChild.getBoundingClientRect().bottom - e.getBoundingClientRect().top); f.forEach((c, k) => socles.set(c, r[k] / S)); probe.replaceChildren()
  }
  const haut = (m) => (m.b === undefined ? m.y - m.i / 2 : m.b - socles.get(`${m.t}/${m.i}`))
  // l'ancre : le point du mot qui ne bouge pas quand il change de taille
  const ancre = (n, m) => ({ x: m.filet ? m.x : m.c ? m.x : m.d !== undefined ? m.d : m.x, y: m.b ?? m.y })
  const gauche = (n, m) => (m.c ? m.x - n.l / 2 : m.d !== undefined ? m.d - n.l : m.x)
  function habiller(n, m) {
    const s = n.e.style; n.m = m
    if (m.filet) { s.left = px(m.x); s.width = px(m.l); s.top = px(m.h ? m.y : m.y - m.epais / 2); s.height = px(m.h ?? m.epais); if (m.fond) s.background = m.fond; if (n.html !== m.html) { n.html = m.html; n.e.innerHTML = m.html ?? '' } s.opacity = m.o ?? ''; return }
    if (n.k !== m.k) { const l = n.e.classList; for (const c of (n.k ?? '').split(' ')) if (c) l.remove(c); for (const c of (m.k ?? '').split(' ')) if (c) l.add(c); n.k = m.k }
    s.left = px(gauche(n, m)); s.top = px(haut(m)); s.opacity = m.o ?? ''; s.fontWeight = m.g ?? ''; s.letterSpacing = m.e ? `${m.e}em` : ''; if (m.max) s.maxWidth = px(m.max)
    s.transformOrigin = `${m.c ? '50%' : m.d !== undefined ? '100%' : '0'} ${px((m.b ?? m.y) - haut(m))}`
  }
  function naitre(m) {
    const e = document.createElement(m.balise ?? 'div'); e.className = `mot ${m.filet ? 'filet ' : ''}${m.k ?? ''}`; const s = e.style
    if (!m.filet) { s.fontSize = px(m.t); s.lineHeight = px(m.i); if (m.e) s.letterSpacing = `${m.e}em`; if (m.g) s.fontWeight = m.g; if (m.max) { s.maxWidth = px(m.max); e.classList.add(m.lignes ? 'lignes' : 'court') } if (m.lignes) s.width = px(m.max); e.innerHTML = m.html } else if (m.html) e.innerHTML = m.html
    if (m.muet) e.ariaHidden = 'true'
    return { e, m, k: m.k, l: m.l ?? 0, html: m.html, forme: forme(m) }
  }
  // (un mot qui change seulement d'éclat, comme « Semaine » quand on la choisit, reste en place : sa couleur glisse)
  const TEINTES = /(^| )(moyen|doux|eteint)(?= |$)/g, forme = (m) => `${(m.k ?? '').replace(TEINTES, '').trim()}|${m.max ? 1 : 0}|${m.lignes ? m.max : 0}|${m.filet ? 1 : 0}`
  // où il en est : sa taille, son décalage, et s'il finissait à peine de naître
  const sien = (e) => { const { transform: t, opacity: o } = getComputedStyle(e); if (t === 'none') return [1, 0, 0, +o]; const m = new DOMMatrix(t); return [m.a, m.e, m.f, +o] }
  // écrit par la lumière : chaque lettre naît quand elle passe dessous, très claire, puis elle refroidit
  function ecrireALaLumiere(n, m) {
    const a = gauche(n, m), l = m.filet ? m.l : n.l, air = m.filet ? 90 : 20, t0 = m.plume.quand(a - 2), t1 = m.plume.quand(a + l) + (m.filet ? 160 : 90), D = t1 - t0, s = n.e.style, N = 12
    s.maskImage = s.webkitMaskImage = `linear-gradient(90deg, #000 calc(var(--encre) - ${px(air)}), transparent var(--encre))`
    const v = n.e.animate(Array.from({ length: N + 1 }, (_, i) => ({ '--encre': px(Math.max(0, m.plume.ou(t0 + D * i / N) - a) * (i === N ? 0 : 1) + (i === N ? l + air : air * i / N)), offset: i / N })), { duration: D, delay: t0, fill: 'both', easing: 'linear' }); v.onfinish = v.oncancel = () => { s.maskImage = s.webkitMaskImage = '' }
    if (m.filet) return; const clair = `brightness(1.5) drop-shadow(0 0 ${px(6)} rgb(132 182 255 / .95))`, k = D / (D + 1100); n.e.animate([{ filter: clair }, { filter: clair, offset: k * .8 }, { filter: `brightness(1) drop-shadow(0 0 ${px(6)} rgb(132 182 255 / 0))` }], { duration: D + 1100, delay: t0, easing: 'ease-in-out' })
  }
  // quand l'arche change de place, les nouveaux mots se préparent d'abord, immobiles ; partez() les lance tous au même instant que la lumière
  let retient = false; const retenus = [], animer = (e, images, o) => { const a = e.animate(images, o); if (retient) { a.pause(); retenus.push(a) } return a }, partez = () => { for (const a of retenus.splice(0)) if (a.playState === 'paused') a.play() }
  function partir(n, dy = 0, ms = 130, dx = 0) { ms = n.m.lent ?? ms; const o = getComputedStyle(n.e).opacity, t = getComputedStyle(n.e).transform; n.va?.cancel(); partis.add(n); n.e.ariaHidden = 'true'; const a = n.e.animate([{ opacity: o, transform: t }, { opacity: 0, transform: `translate(${dx}px, ${dy}px) ${t === 'none' ? '' : t}` }], { duration: CALME.matches ? 1 : ms, easing: 'cubic-bezier(.4, 0, .8, .4)', fill: 'forwards' }); a.onfinish = a.oncancel = () => { n.e.remove(); partis.delete(n) } }

  // pendant le chargement, la lumière écrit une fois quelques lettres, presque éteintes : le navigateur apprend ce geste, et la première vraie réservation ne bute sur rien
  async function apprendre(s) {
    S = s; const image = () => new Promise(requestAnimationFrame), scene = document.createElement('div'), plume = { quand: (x) => x / 5, ou: (t) => t * 5 }; scene.ariaHidden = 'true'; scene.style.cssText = 'position:fixed;left:0;top:0;width:360px;height:200px;pointer-events:none'; document.body.append(scene)
    const l = [{ k: 'heure', html: '16<i>h</i>45', x: 12, y: 40, t: 34, i: 48 }, { html: 'Camille Roche', x: 120, y: 40, t: 20, i: 28, g: 500 }, { k: 'moyen', html: 'Coupe', x: 260, y: 40, t: 15.5, i: 22 }, { filet: true, k: 'lueur', x: 12, l: 320, y: 60, h: 52 }].map((m) => ({ ...m, plume, o: .004 })).map((m) => { const n = naitre(m); if (m.filet) habiller(n, m); else Object.assign(n.e.style, { left: px(m.x), top: px(m.y), opacity: m.o }); scene.append(n.e); return n })
    for (const n of l) { n.l ||= n.e.getBoundingClientRect().width / S; ecrireALaLumiere(n, n.m) } for (let k = 0; k < 18; k++) await image(); scene.remove()
  }
  // écrit d'avance, derrière un voile, ce que les autres vues diront : chaque mot y naît, y bouge et s'y pose comme il le fera. Le premier passage est alors aussi fluide que les suivants
  // (calme : au doigt, deux mots à la fois, un repos entre deux, et seulement quand rien ne presse. Tant que l'appareil suit sans peine, un peu plus à chaque fois)
  async function chauffer(liste, calme = null) {
    const image = () => new Promise(requestAnimationFrame), voile = document.createElement('div'); voile.ariaHidden = 'true'; voile.style.cssText = 'position:absolute;inset:0;opacity:.004;pointer-events:none'; hote.append(voile)
    let n = calme ? 2 : 10, assez = 10, repos = calme ? 240 : 0
    for (let i = 0; i < liste.length;) {
      if (calme && !await calme(repos)) break; let avant = performance.now(), pire = 0
      const g = liste.slice(i, i + n).map((m) => { if (!m.filet) m.i ??= Math.round(m.t * 1.4); const { e } = naitre(m), s = e.style; s.opacity = m.o ?? ''; if (m.filet) Object.assign(s, { left: px(m.x), width: px(m.l), top: px(m.h ? m.y : m.y - m.epais / 2), height: px(m.h ?? m.epais), background: m.fond ?? '' }); else Object.assign(s, { left: px(m.d ?? m.x), top: px((m.b ?? m.y) - m.i / 2) }); return e })
      voile.append(...g); for (const e of g) e.animate([{ opacity: .004, transform: 'translate(.37px, .61px) scale(.983)' }, {}], { duration: 50, easing: COURBE }); i += n; for (let k = 0; k < 7; k++) { await image(); const h = performance.now(); pire = Math.max(pire, h - avant); avant = h } voile.replaceChildren()
      if (calme) { if (pire > 60) { assez = Math.max(2, n - 1); n = Math.max(2, n >> 1); repos = 240 } else { n = Math.min(assez, n + 1); repos = Math.max(0, repos - 40) } }          // (un à-coup : plus petit, plus tard)
    }
    voile.remove()
  }

  // monde : { de: [horizon, rayon], a: [horizon, rayon], cx, sol: [haut, bas] } quand l'arche change de place : ce qui est posé au sol suit l'horizon, le cœur reste dans l'arche.
  // depuis : { cle: autre } ce mot part de l'endroit où se trouve un autre (ce qu'on touche va au cœur).
  // sec : pendant qu'on tire un rendez-vous, un mot qui change est remplacé net, à l'endroit même où il était, et voyage avec les autres : le nom et l'heure ne se quittent jamais ; ce qui s'en va disparaît aussitôt.
  // direct : tout est en place d'un coup ; w : la nervosité du voyage ; sens : d'où viennent les nouveaux ; retard : ils attendent un peu, dans l'ordre de lecture ; attente : quand commencer
  function ecrire(liste, { direct = false, w = 12, sens = [0, 9], retard = 0, attente = 0, vite = false, monde = null, depuis = null, sec = false, doigt = false, arme = false, adieu = 0 } = {}) {
    partez(); retient = arme
    if (CALME.matches) { sens = [0, 0]; retard = 0 }
    const sources = depuis && !direct ? Object.fromEntries(Object.entries(depuis).map(([c, a]) => [c, la.get(a)]).filter(([, n]) => n).map(([c, n]) => [c, { x: gauche(n, n.m), y: n.m.b ?? n.m.y, l: n.l, t: n.m.t }])) : {}
    const suit = (m) => monde && (/^coeur/.test(m.cle) ? 'coeur' : (m.b ?? m.y) > monde.sol[0] && (m.b ?? m.y) < monde.sol[1] ? 'sol' : '')
    const vus = new Set(), neufs = [], voyages = []; for (const m of liste) if (!m.filet) m.i ??= Math.round(m.t * 1.4)
    mesurerLesSocles(liste.filter((m) => !m.filet))
    const bouge = !direct && [...la.values()].some((n) => n.va?.playState === 'running'), ici = new Map(bouge ? [...la].filter(([, n]) => n.va?.playState === 'running').map(([c, n]) => [c, sien(n.e)]) : [])
    const ajouts = document.createDocumentFragment()
    for (const m of liste) {
      vus.add(m.cle); let n = la.get(m.cle), change = false, depart = null
      if (n && (n.html !== m.html && !m.filet || n.forme !== forme(m))) { if (sec && !direct && !m.filet && !n.m.filet) depart = [ancre(n, n.m), ici.get(m.cle) ?? [1, 0, 0]]; if (direct || sec) n.e.remove(); else partir(n, suit(m) ? (monde.a[0] - monde.de[0]) * S * .35 : m.filet || sens[0] ? 0 : -7, sens[0] ? 90 : 85, monde ? 0 : -sens[0] * .6); n = null; change = true }
      if (n && !direct && !m.filet && !n.m.filet && monde && Math.hypot((ancre(n, m).x) - (ancre(n, n.m).x), (m.b ?? m.y) - (n.m.b ?? n.m.y)) > 560) { partir(n, (monde.a[0] - monde.de[0]) * S * .35, 130); n = null }
      if (!n) { n = naitre(m); n.change = change; n.depart = depart; la.set(m.cle, n); neufs.push(n); ajouts.append(n.e) }
      // au bout du doigt, un mot qui change de taille est seulement agrandi ou réduit ; il reprend sa vraie écriture quand tout s'arrête
      else if (doigt && !m.filet && !n.m.filet && m.c && m.b === undefined && (n.echelle || n.m.t !== m.t)) { n.va?.cancel(); const z = n.echelle ??= { t: n.m.t, i: n.m.i, l: n.l }, r = m.t / z.t; Object.assign(n.e.style, { left: px(m.x - z.l / 2), top: px(m.y - z.i / 2), transformOrigin: '50% 50%', transform: `scale(${r.toFixed(5)})`, opacity: m.o ?? '' }); n.m = m; n.l = z.l * r }
      else { if (n.echelle) { n.echelle = null; Object.assign(n.e.style, { transform: '', fontSize: px(m.t), lineHeight: px(m.i) }); n.taille = true } voyages.push([n, n.m, m]); if (n.m.g !== m.g && !m.filet) { n.e.style.fontWeight = m.g ?? ''; n.taille = true } if (n.m.t !== m.t) { n.e.style.fontSize = px(m.t); n.e.style.lineHeight = px(m.i); n.taille = true } }
    }
    for (const [cle, n] of la) if (!vus.has(cle)) { la.delete(cle); if (direct || sec) n.e.remove(); else partir(n, suit(n.m) ? (monde.a[0] - monde.de[0]) * S * .35 : 0, adieu || (vite ? 80 : 130), -sens[0] * .7) }
    hote.append(ajouts)
    const larges = neufs.concat(voyages.filter(([n]) => n.taille).map(([n]) => n)).filter((n) => !n.m.filet).map((n) => [n, n.e.getBoundingClientRect().width, sien]); for (const [n, l] of larges) { const [k] = n.taille && ici.has(n.m.cle) ? ici.get(n.m.cle) : [1]; n.l = l / S / k; n.taille = false }
    for (const n of neufs) { habiller(n, n.m); if (!n.depart) continue; const [a, [, e0, f0]] = n.depart, b = ancre(n, n.m), dx = (a.x - b.x) * S + e0, dy = (a.y - b.y) * S + f0; n.depart = null; if (Math.abs(dx) + Math.abs(dy) >= .4) n.va = animer(n.e, [{ transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)` }, { transform: 'none' }], { duration: CALME.matches ? 1 : duree(w), easing: COURBE }) }
    for (const [n, avant, m] of voyages) {
      const a = ancre(n, avant), g0 = avant; const [k0, e0, f0, o0] = ici.get(m.cle) ?? [1, 0, 0, null]; habiller(n, m); if (direct) { n.va?.cancel(); continue } const b = ancre(n, m)
      let ax = a.x; const genre = (z) => (z.c ? .5 : z.d !== undefined ? 1 : 0), dg = genre(m) - genre(g0); if (dg && !m.filet) ax += dg * n.l * (g0.t / m.t)
      const k = m.filet ? 1 : k0 * g0.t / m.t, dx = (ax - b.x) * S + e0, dy = (a.y - b.y) * S + f0; if (Math.abs(dx) + Math.abs(dy) < .4 && Math.abs(k - 1) < .002) continue
      n.va?.cancel(); n.va = animer(n.e, [{ transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${k.toFixed(4)})` }, { transform: 'none' }], { duration: CALME.matches ? 1 : duree(w), easing: COURBE })
      if (o0 !== null && o0 < (m.o ?? 1) - .03) animer(n.e, [{ opacity: o0 }, {}], { duration: CALME.matches ? 1 : 170, easing: 'ease-out' })
    }
    if (!direct && neufs.length) {
      const ordre = [...neufs].sort((p, q) => (p.m.rang ?? (p.m.b ?? p.m.y)) - (q.m.rang ?? (q.m.b ?? q.m.y)) || (p.m.x ?? p.m.d) - (q.m.x ?? q.m.d)); let rang = -1, haut_ = -1e9; const vole = Object.keys(sources).length > 0, page = sens[0] !== 0 && !monde, jouer = (n, images, o) => { const a = animer(n.e, images, { fill: 'backwards', ...o, duration: CALME.matches ? 1 : o.duration }); return a }
      for (const n of ordre) {
        if (sec && n.change) continue; if (n.m.plume) { ecrireALaLumiere(n, n.m); continue }
        const m = n.m, y = m.rang ?? (m.b ?? m.y), ou = suit(m); if (!ou && y > haut_ + 6) { rang++; haut_ = y } const source = sources[m.cle], yy = m.b ?? m.y
        // la lumière s'étend depuis le centre de l'horizon : ce qui est près naît d'abord
        const delay = source ? 0 : ou === 'coeur' ? 60 : ou === 'sol' ? (vole && !m.filet ? 270 : 110) + .17 * Math.max(0, yy - monde.a[0]) + .13 * Math.abs((m.filet ? m.x + m.l / 2 : gauche(n, m) + n.l / 2) - monde.cx) : (vole && !m.filet ? 210 : n.change ? (page || w < 20 ? 70 : 35) : attente || (page ? 70 : 0)) + (n.change ? 0 : Math.min(rang * retard, 520)) + (m.retard ?? 0), long = page ? 300 : vite ? 190 : m.filet ? 480 : 360
        if (source) { const k = source.t / m.t, dx = (source.x + source.l / 2 - (gauche(n, m) + n.l / 2)) * S, dy = (source.y - yy) * S; n.va = jouer(n, [{ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${k.toFixed(3)})` }, { transform: 'none' }], { duration: duree(13), easing: COURBE }); jouer(n, [{ opacity: .004 }, { opacity: .004, offset: .12 }, {}], { duration: 330, easing: 'ease-out' }); continue }
        if (ou) { const k = ou === 'coeur' ? monde.de[1] / monde.a[1] : 1, dy = (ou === 'coeur' ? monde.de[0] + (yy - monde.a[0]) * k - yy : monde.de[0] - monde.a[0]) * S; n.va = jouer(n, [{ transform: `translate(0px, ${dy.toFixed(1)}px) scale(${k.toFixed(4)})` }, { transform: 'none' }], { duration: duree(12), easing: COURBE }); jouer(n, [{ opacity: .004 }, {}], { duration: long, delay, easing: 'cubic-bezier(.2, .8, .3, 1)' }); continue }
        n.va = jouer(n, m.filet ? [{ opacity: .004, transform: m.tire ? 'scaleX(0)' : 'none' }, {}] : [{ opacity: .004, transform: `translate(${page || !n.change ? sens[0] * S : 0}px, ${n.change && !page ? 8 : sens[1]}px)` }, {}], { duration: long, delay, easing: 'cubic-bezier(.2, .8, .3, 1)' })
      }
    }
    retient = false; return neufs
  }

  // ----- Ce qui se touche : de vrais boutons, posés sur les mots -----
  function toucher(liste) {
    const vus = new Set(); let avant = null
    for (const z of liste) {
      vus.add(z.cle); let n = zones.get(z.cle); if (n && n.genre !== (z.lien ? 'a' : 'button')) { n.e.remove(); zones.delete(z.cle); n = null }
      if (!n) { const e = document.createElement(z.lien ? 'a' : 'button'); if (!z.lien) e.type = 'button'; n = { e, genre: z.lien ? 'a' : 'button' }; zones.set(z.cle, n); e.dataset.cle = z.cle; e.addEventListener('click', (ev) => n.z.faire?.(ev)); e.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') { eclairer(n.z, true); n.z.survol?.(true) } }); e.addEventListener('pointerleave', () => { eclairer(n.z, false); n.z.survol?.(false); n.z.presser?.(false) }); e.addEventListener('pointerdown', (ev) => { if (!ev.button) { n.z.presser?.(true); n.z.prendre?.(ev) } }); for (const f of ['pointerup', 'pointercancel']) e.addEventListener(f, () => n.z.presser?.(false)) }
      n.z = z; const { e } = n, s = e.style; e.className = `zone ${z.k ?? ''}`; s.left = px(z.x); s.top = px(z.y); s.width = px(z.l); s.height = px(z.h); e.setAttribute('aria-label', z.nom); e.tabIndex = z.muet ? -1 : 0; if (z.titre) e.title = z.titre; else e.removeAttribute('title')
      if (z.lien) e.href = z.lien; for (const [a, v] of [['aria-pressed', z.choisi], ['aria-current', z.ici], ['aria-expanded', z.ouvert]]) if (v === undefined) e.removeAttribute(a); else e.setAttribute(a, String(v)); e.disabled = !!z.inactif
      if (avant ? avant.nextSibling !== e : touches.firstChild !== e) touches.insertBefore(e, avant ? avant.nextSibling : touches.firstChild); avant = e
    }
    for (const [cle, n] of zones) if (!vus.has(cle)) { if (n.e.matches(':hover')) eclairer(n.z, false); n.e.remove(); zones.delete(cle) }
  }
  function eclairer(z, oui) { for (const c of z.mots ?? []) la.get(c)?.e.classList.toggle('vif', oui) }

  return {
    ecrire, partez, chauffer, apprendre, toucher, get S() { return S }, set S(v) { if (v === S) return; S = v; socles.clear(); for (const n of la.values()) if (!n.m.filet) { n.e.style.fontSize = px(n.m.t); n.e.style.lineHeight = px(n.m.i); n.taille = true; if (n.m.lignes) n.e.style.width = px(n.m.max) } },       // (la fenêtre change de taille : l'écriture aussi)
    vider() { for (const n of la.values()) n.e.remove(); la.clear(); for (const n of partis) n.e.remove(); partis.clear() },
    // la place de chaque mot, pour que les étoiles s'écartent
    boites: () => [...la.values()].filter((n) => !n.m.filet).map((n) => [gauche(n, n.m), haut(n.m), n.l, n.m.lignes ? n.e.offsetHeight / S : n.m.i]),
    mot: (cle) => la.get(cle), zone: (cle) => zones.get(cle)?.e, tous: () => [...la.values()].map((n) => ({ cle: n.m.cle, x: gauche(n, n.m), y: n.m.filet ? n.m.y : haut(n.m), l: n.l, h: n.m.i, texte: n.e.textContent, filet: !!n.m.filet, e: n.e })),
  }
}
