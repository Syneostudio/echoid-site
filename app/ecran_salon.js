// « Mon salon » : les horaires, les prestations, les fermetures, les alertes, les règles et l'adresse. On touche une ligne : elle s'ouvre en grand sous le cœur, et
// ce qu'on règle s'écrit au cœur pendant qu'on le règle. Tout s'enregistre tout seul.
import { action, champ, choix, groupe, h, ico, pas, plein, prix } from './elements.js'
import { direDelai, preparerFermeture } from './phrases.js'
import { LETTRES, mois } from './mois.js'
import { le, prestationDAvant, unePose } from './journal.js'
import * as alertes from './alertes.js'
import * as T from './temps.js'

const heuresDe = (tout, j) => tout.horaires.filter(([y]) => y === j).map(([, a, b]) => [a, b])
const direPlage = ([a, b]) => `${T.direHeure(a)} à ${T.direHeure(b)}`
const pareil = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const enMinutes = (v) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3))
const plusHeure = (v, n) => { const t = enMinutes(v) + n; return t < 0 || t > 1435 ? null : `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
// d'une valeur à la suivante dans une liste (« 7, 14, 30, 60 jours »)
const dansLaListe = (l) => (v, s) => (s > 0 ? l.find((y) => y > v) : l.findLast((y) => y < v)) ?? v
const DUREES = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 75, 90, 105, 120, 135, 150, 165, 180, 210, 240, 300, 360, 420, 480, 540, 600]
const REGLES = [
  ['Au plus tard', 'delai_min_minutes', (v) => (v ? `${direDelai(v)} avant` : 'à la dernière minute'), [0, 15, 30, 60, 120, 180, 240, 720, 1440, 2880], (v) => (v ? [direDelai(v), 'avant le rendez-vous'] : ['0 min', 'à la dernière minute'])],
  ['Au plus tôt', 'jours_max', (v) => (v % 30 === 0 && v > 30 ? `${v / 30} mois avant` : `${v} jours avant`), [7, 14, 21, 30, 60, 90, 120, 180, 360], (v) => [v % 30 === 0 && v > 30 ? `${v / 30} mois` : `${v} jours`, 'avant le rendez-vous']],
  ['Par personne', 'max_par_personne', (v) => `${v} rendez-vous`, [1, 2, 3, 4, 5, 6, 8, 10], (v) => [String(v), 'rendez-vous par personne']],
  ['Un horaire', 'pas_minutes', (v) => `toutes les ${v} min`, [5, 10, 15, 20, 30, 60], (v) => [`${v} min`, 'entre deux horaires proposés']],
]
const ICI = { jamais: 'jamais', essentiel: 'l’essentiel', tout: 'tout' }, EMAIL = { jamais: 'jamais', soir: 'le soir', chaque: 'à chaque fois' }
const parEmail = (s) => (s.alerte_email ? s.alerte_email_quand : 'jamais'), enChoix = (l) => Object.entries(l).map(([valeur, texte]) => ({ valeur, texte }))

export const salon = {
  nom: 'Mon salon', signe: 'salon',
  exemples: (tout) => ['Le samedi je ferme à 17 h', `${le(tout.prestations[0]?.nom ?? 'coupe').replace(/^l/, 'L')} passe à ${Math.round((tout.prestations[0]?.prix ?? 25) + 3)} €`, 'Vacances du 10 au 17 août', 'Ajoute un brushing, 30 minutes, 22 €', 'Tous les prix augmentent de 2 €'],

  dessiner(x) {
    const c = this.choisi(x)
    if (!c) x.ui.ouvert = null
    return {
      essentiel: this.coeur(x, c), fiche: c && this.fiche(x, c),
      titre: 'Mon salon', sous: 'Ce que vous changez ici, ECHOID le dit dès le prochain appel.',
      gauche: [this.horaires(x), this.regles(x), this.adresse(x)], centre: [this.fermetures(x), this.alertes(x)], droite: [this.prestations(x)],
    }
  },

  choisi({ tout, ui }) {
    const o = ui.ouvert, reste = o?.slice(1)
    if (T.JOURS.includes(o)) return { genre: 'jour', j: o }
    if (o === 'neuve') return ui.neuve ? { genre: 'prestation', p: ui.neuve } : null
    if (o === 'calendrier') return ui.cal ? { genre: 'calendrier' } : null
    if (o === 'regles' || o === 'adresse' || (o === 'alertes' && tout.salon.alerte_de)) return { genre: o }
    if (o?.[0] === 'p') { const p = tout.prestations.find((y) => String(y.id) === reste); return p ? { genre: 'prestation', p } : null }
    if (o?.[0] === 'f') { const r = tout.agenda.find((y) => String(y.id) === reste && y.statut === 'indisponible'); return r ? { genre: 'fermeture', r } : null }
    return null
  },
  // une ligne de la page, qui s'ouvre quand on la touche
  rang({ ui, redessiner }, cle, classe, ...contenu) {
    const la = ui.ouvert === cle
    return h('button', { type: 'button', class: `rang ${classe} ${la ? 'choisi' : ''}`, 'aria-expanded': String(la), 'data-cle': cle, surClick: () => { Object.assign(ui, { ouvert: la ? null : cle, cal: null, neuve: null, regle: null, email: null, heures: null }); redessiner() } }, contenu)
  },

  // ----- Au cœur : ce qu'on règle ; sinon, ouvert ou fermé -----
  coeur({ tout, ui }, c) {
    const m = tout.maintenant
    if (c?.genre === 'alertes') return this.direLesAlertes(tout, ui)
    if (c?.genre === 'jour') return this.direLeJour(c.j, heuresDe(tout, c.j))
    if (c?.genre === 'prestation') return this.direLaPrestation(c.p)
    if (c?.genre === 'fermeture') return { petit: 'Le salon est', geant: 'Fermé', qui: c.r.note ?? '', quoi: T.direPeriode(c.r.debut, c.r.fin).replace(/^./, (y) => y.toUpperCase()) }
    if (c?.genre === 'calendrier') return this.direLaFermeture(ui.cal)
    if (c?.genre === 'regles' && ui.regle) { const [nom, cle, , , dire] = REGLES.find((r) => r[1] === ui.regle); return this.direLaRegle(nom, dire(tout.salon[cle])) }
    const la = T.ouvertures(tout, m).find(([a, b]) => a <= m && b > m), suite = la ? null : Array.from({ length: 60 }, (_, i) => T.plusJours(m, i)).flatMap((d) => T.ouvertures(tout, d)).find(([a]) => a > m)
    return { petit: 'Votre salon est', geant: la ? 'Ouvert' : 'Fermé', qui: la ? `jusqu’à ${T.direHeure(la[1])}` : suite ? `jusqu’à ${T.direJour(suite[0], m) === 'aujourd’hui' ? '' : `${T.direJour(suite[0], m)}, `}${T.direHeure(suite[0])}` : 'pour le moment' }
  },
  direLeJour: (j, l) => (l.length ? { petit: `Le ${j}`, geant: `${T.direHeure(l[0][0])}\u2002à\u2002${T.direHeure(l.at(-1)[1])}`, quoi: l.length > 1 ? `Pause de ${l.slice(1).map((p, i) => `${T.direHeure(l[i][1])} à ${T.direHeure(p[0])}`).join(', et de ')}` : 'Sans pause' } : { petit: `Le ${j}`, geant: 'Fermé', quoi: 'Toute la journée' }),
  direLaPrestation: (p) => ({ petit: p.a_partir_de && p.prix != null ? 'À partir de' : '', geant: p.prix != null ? T.direPrix(p.prix) : p.reservable ? T.direDuree(p.duree ?? 30) : 'Au choix', qui: p.nom.trim() || 'Nouvelle prestation', quoi: [p.reservable ? `${T.direDuree(p.duree ?? 30)}${p.pose ? `, dont ${T.direDuree(p.pose)} de pose` : ''}` : 'ECHOID prend un message', p.jours && (p.jours.length > 2 ? `${p.jours.length} jours par semaine` : `le ${p.jours.join(' et le ')}`)].filter(Boolean).join(', ') }),
  direLaRegle: (nom, [geant, quoi]) => ({ petit: nom, geant, quoi: quoi.replace(/^./, (c) => c.toUpperCase()) }),
  direLesAlertes(tout, ui) {
    const s = { ...tout.salon, ...ui.heures }, la = alertes.ici(tout), email = ui.email ?? parEmail(s), heure = (v) => T.direHeure(v)
    if (ui.regle === 'heures' && this.sonnent(tout)) return { petit: 'Les notifications', geant: `${heure(s.alerte_de)}\u2002à\u2002${heure(s.alerte_a)}`, quoi: ['La nuit, elles attendent le matin', 'Pas la nuit'] }
    if (ui.regle === 'email' || ui.regle === 'heures' || (!ui.regle && la === 'jamais' && email !== 'jamais')) {
      const manque = email !== 'jamais' && !s.alerte_email && 'Il manque votre adresse'
      return { jamais: { petit: 'Par e-mail', geant: 'Jamais' }, soir: { petit: ['ECHOID vous écrit', 'Par e-mail'], ras: true, geant: 'Le soir', quoi: manque || [`Un seul e-mail, à ${heure(s.alerte_a)}`, `À ${heure(s.alerte_a)}`] }, chaque: { petit: ['ECHOID vous écrit', 'Par e-mail'], ras: true, geant: 'À chaque fois', quoi: manque || ['Un rendez-vous, un e-mail', 'Tout de suite'] } }[email]
    }
    // (un autre appareil sonne peut-être : « jamais » ne vaut alors que pour celui-ci)
    return la === 'jamais' ? { petit: ui.regle || this.sonnent(tout) ? ['Ici, ECHOID ne vous prévient', 'Sur cet appareil'] : ['ECHOID ne vous prévient', 'Vos alertes'], geant: 'Jamais' } : { petit: ['Ici, ECHOID vous prévient pour', 'Il vous prévient pour', 'Vos alertes'], ras: true, geant: la === 'tout' ? 'Tout' : 'L’essentiel' }
  },
  direLaFermeture(c) {
    if (!c.de) return { petit: 'Vous fermez', geant: 'Quand ?', quoi: ['Le premier jour, puis le dernier', 'Touchez un jour'] }
    const n = T.joursEntre(c.de, c.a ?? c.de) + 1
    return { petit: 'Vous fermez', geant: n > 1 ? `${n} jours` : c.partie === 'matin' ? 'Le matin' : c.partie === 'soir' ? 'L’après-midi' : '1 jour', qui: n > 1 ? `du ${T.direDate(c.de, { jour: false })} au ${T.direDate(c.a, { jour: false })}` : T.direDate(c.de) }
  },

  fiche(x, c) {
    const f = { jour: 'unJour', prestation: 'unePrestation', fermeture: 'uneFermeture', calendrier: 'calendrier', alertes: 'lesAlertes', regles: 'lesRegles', adresse: 'lAdresse' }[c.genre]
    return { cle: x.ui.ouvert, nom: { jour: c.j, prestation: c.p?.nom, fermeture: 'Une fermeture', calendrier: 'Fermer le salon', alertes: 'Vos alertes', regles: 'Pour réserver', adresse: 'Où vous trouver' }[c.genre] || 'Une prestation', contenu: [this[f](x, c)], ecrire: x.ui.ouvert === 'neuve' }
  },

  // ----- Les horaires de chaque semaine : une barre par jour, à la vraie taille des heures -----
  horaires(x) {
    const { tout } = x, m = tout.maintenant, auj = T.jourDe(m), l = tout.horaires.flatMap(([, a, b]) => [enMinutes(a), enMinutes(b)]), de = l.length ? Math.min(...l) - 30 : 480, a = l.length ? Math.max(...l) + 30 : 1200
    const part = (t) => `${(100 * (enMinutes(t) - de) / (a - de)).toFixed(1)}%`, ici = T.heureDe(m)
    return h('section', { class: 'horaires' }, h('h2', {}, 'Vos horaires'), T.JOURS.map((j) => {
      const lui = heuresDe(tout, j)
      return this.rang(x, j, `semaine ${lui.length ? '' : 'vide'}`, h('span', { class: 'nom' }, j), h('span', { class: 'plages', 'aria-hidden': 'true' }, lui.map(([p, q]) => h('i', { style: { '--a': part(p), '--b': part(q) } })), j === auj && enMinutes(ici) > de && enMinutes(ici) < a && h('b', { style: { '--a': part(ici) } })), h('span', { class: 'quoi' }, lui.length ? lui.map(direPlage).join(', ') : 'fermé'))
    }))
  },

  unJour(x, { j }) {
    const { tout, faire } = x, l = heuresDe(tout, j), de = (y) => heuresDe(tout, y), dire = (n) => `Le ${j} : ${n.length ? n.map((p) => `de ${direPlage(p)}`).join(' et ') : 'fermé'}.`
    const regler = (jours, n, dit) => faire('horaires', { semaine: Object.fromEntries(jours.map((y) => [y, n])) }, { dit, defaire: ['horaires', { semaine: Object.fromEntries(jours.map((y) => [y, de(y)])) }] })
    if (!l.length) { const n = T.JOURS.map(de).find((y) => y.length) ?? [['09:00', '19:00']]; return h('div', { class: 'touches' }, plein(`Ouvrir le ${j}, de ${n.map(direPlage).join(' et de ')}`, () => regler([j], n, dire(n)), { signe: 'rouvrir' })) }
    // (les quatre heures partagent la même copie : en changer deux coup sur coup garde les deux)
    const vif = l.map((p) => [...p]), dernier = l.length - 1
    const heure = (nom, i, k) => groupe(nom, pas({
      nom: `${nom}, le ${j}`, valeur: l[i][k], dire: T.direHeure, surChange: (v) => { vif[i][k] = v; x.essentiel(this.direLeJour(j, vif), { vif: true }) }, surFin: () => regler([j], vif, dire(vif)),
      suivant: (v, s) => { const n = plusHeure(v, s * 15), min = k ? vif[i][0] : vif[i - 1]?.[1], max = k ? vif[i + 1]?.[0] : vif[i][1]; return !n || (min && n <= min) || (max && n >= max) ? v : n },
    }))
    const autres = T.JOURS.filter((y) => y !== j && de(y).length && !pareil(de(y), l)), seule = l.length === 1 && l[0][0] < '12:00' && l[0][1] > '14:00'
    return [
      h('div', { class: 'groupes' }, heure('Ouvre à', 0, 0), l.slice(1).map((_, i) => [heure('Pause de', i, 1), heure('à', i + 1, 0)]), heure('Ferme à', dernier, 1)),
      h('div', { class: 'touches' },
        seule && action('Ajouter une pause', () => { const n = [[l[0][0], '12:00'], ['14:00', l[0][1]]]; regler([j], n, dire(n)) }, { signe: 'plus' }),
        l.length > 1 && action('Enlever la pause', () => { const n = [[l[0][0], l[dernier][1]]]; regler([j], n, dire(n)) }, { signe: 'moins' }),
        autres.length > 0 && action(autres.length === 1 ? `Pareil le ${autres[0]}` : 'Pareil les autres jours', () => regler(autres, l, `${autres.length === 1 ? `Le ${autres[0]}` : 'Tous vos jours'} : ${l.map((p) => `de ${direPlage(p)}`).join(' et ')}.`), { signe: 'fait' }),
        action(`Fermer le ${j}`, () => regler([j], [], dire([])), { signe: 'absent' })),
    ]
  },

  // ----- Les fermetures : un jour férié, des vacances, un après-midi -----
  fermetures(x) {
    const { tout, ui, redessiner } = x, l = tout.agenda.filter((r) => r.statut === 'indisponible' && r.fin > tout.maintenant).sort((a, b) => (a.debut < b.debut ? -1 : 1))
    return h('section', { class: 'fermetures' }, h('h2', {}, 'Vos fermetures'),
      l.slice(0, ui.toutes ? 99 : 5).map((r) => this.rang(x, `f${r.id}`, 'deux', h('span', { class: 'nom' }, T.direPeriode(r.debut, r.fin)), h('span', { class: 'quoi' }, r.note ?? ''))),
      h('div', { class: 'touches' }, action('Fermer un jour, ou des vacances', () => { Object.assign(ui, { ouvert: 'calendrier', neuve: null, cal: { mois: tout.maintenant.slice(0, 7), de: null, a: null, partie: 'jour', note: '' } }); redessiner() }, { signe: 'plus', 'data-cle': 'calendrier' }),
        l.length > 5 && !ui.toutes && action(`Voir les ${l.length} fermetures`, () => { ui.toutes = true; redessiner() })))
  },
  uneFermeture: ({ faire }, { r }) => [h('div', { class: 'touches' }, plein('Rouvrir', () => faire('rouvrir', { id: r.id }, { dit: 'C’est rouvert.', defaire: ['retablir', { id: r.id }] }), { signe: 'rouvrir' })), h('p', { class: 'second' }, 'ECHOID ne propose aucune place pendant cette fermeture.')],

  // On touche le premier jour, puis le dernier.
  calendrier({ tout, ui, faire, redessiner }) {
    const c = ui.cal, toucher = (d) => { if (!c.de || c.a || d === c.de) { c.de = d; c.a = null } else if (d < c.de) c.de = d; else c.a = d; redessiner() }
    const heures = c.de && !c.a ? T.plages(tout, c.de) : [], coupe = heures.length > 0 && heures[0][0] < `${c.de}T12:00` && heures.at(-1)[1] > `${c.de}T12:00`
    let r = null
    if (c.de) r = preparerFermeture(tout, ...(coupe && c.partie === 'matin' ? [heures[0][0], `${c.de}T12:00`] : coupe && c.partie === 'soir' ? [`${c.de}T12:00`, heures.at(-1)[1]] : [`${c.de}T00:00`, `${T.plusJours(c.a ?? c.de, 1)}T00:00`]), c.note || null)
    return h('div', { class: 'calendrier' },
      mois({ tout, mois: c.mois, surMois: (m) => { c.mois = m; redessiner() }, dedans: (d) => c.de && (d === c.de || (c.a && d >= c.de && d <= c.a)), surJour: toucher, bouts: c.de ? [c.de, c.a ?? c.de] : [] }),
      h('div', { class: 'dit' }, c.de && [
        coupe && choix([{ valeur: 'jour', texte: 'La journée' }, { valeur: 'matin', texte: 'Le matin' }, { valeur: 'soir', texte: 'L’après-midi' }], c.partie, (v) => { c.partie = v; redessiner() }, 'Quand'),
        r.manque ? h('p', { class: 'chaud' }, r.manque) : r.note && h('p', { class: 'second' }, r.note),
        groupe('Pourquoi, pour vous seul', champ({ nom: 'Pourquoi, pour vous seul', valeur: c.note, indication: 'Vacances, formation…', max: 200, surChange: (v) => { c.note = v } })),
        h('div', { class: 'touches' }, r?.geste && plein('Fermer', () => faire('fermer', { ...r.donnees, note: c.note || null }, { dit: r.fait, defaire: r.defaire, ensuite: () => { ui.cal = ui.ouvert = null } }), { signe: 'fait' }))]))
  },

  // ----- Les alertes : comment ECHOID prévient le patron, et quand -----
  sonnent: (tout) => (tout.appareils ?? []).length > 0,
  alertes(x) {
    const { tout } = x, s = tout.salon; if (!s.alerte_de) return null                        // (une porte d'avant ne les connaît pas)
    const attendent = tout.en_retard?.emails ?? 0, email = parEmail(s)
    return h('section', { class: 'alertes' }, h('h2', {}, 'Vos alertes'), this.rang(x, 'alertes', 'pour-reserver au-choix', [['Sur cet appareil', ICI[alertes.ici(tout)]], ['Par e-mail', attendent ? `${attendent} en attente` : email === 'soir' ? `à ${T.direHeure(s.alerte_a)}` : EMAIL[email]], this.sonnent(tout) && ['Notifications', `${T.direHeure(s.alerte_de)} à ${T.direHeure(s.alerte_a)}`]]
      .filter(Boolean).map(([nom, dit]) => h('span', { class: 'une-regle' }, h('small', {}, nom), h('span', {}, dit)))))
  },
  lesAlertes(x) {
    const { tout, ui, faire, redessiner } = x, s = tout.salon, la = alertes.ici(tout), non = alertes.empechement(), email = ui.email ?? parEmail(s), attendent = tout.en_retard?.emails ?? 0
    const regler = (d, dit) => faire('regler', { reglages: d }, { dit, defaire: ['regler', { reglages: Object.fromEntries(Object.keys(d).map((k) => [k, s[k]])) }] })
    // (le premier e-mail part tout de suite : on sait ainsi s'il arrive)
    const premier = (r) => (!r.premiere ? 'C’est noté.' : r.premiere.ok ? 'Un premier e-mail vient de partir : regardez votre boîte.' : alertes.direSouci(r.premiere))
    const heure = (nom, cle, autre) => groupe(nom, pas({
      nom, valeur: s[cle], dire: T.direHeure, surFin: (v) => { ui.heures = null; regler({ [cle]: v }, this.sonnent(tout) ? `Les notifications : de ${T.direHeure(cle === 'alerte_de' ? v : s.alerte_de)} à ${T.direHeure(cle === 'alerte_a' ? v : s.alerte_a)}.` : `L’e-mail partira à ${T.direHeure(v)}.`) }, surChange: (v) => { ui.regle = 'heures'; ui.heures = { [cle]: v }; x.essentiel(this.direLesAlertes(tout, ui), { vif: true }) },
      suivant: (v, sens) => { const n = plusHeure(v, sens * 30); return !n || (cle === 'alerte_de' ? n >= s[autre] : n <= s[autre]) ? v : n },
    }))
    return [
      h('div', { class: 'groupes' },
        groupe('Une notification sur cet appareil', non ? [h('p', { class: 'second milieu' }, non), alertes.installable() && h('div', { class: 'touches' }, action('Installer ECHOID', alertes.installer, { signe: 'plus', 'data-cle': 'installer' }))] : choix(enChoix(ICI), la, (v) => this.sonnerIci(x, v), 'Une notification sur cet appareil'),
          ui.attend && h('p', { class: 'second milieu' }, alertes.consigne())),
        groupe('Un e-mail', choix(enChoix(EMAIL), email, (v) => {
          ui.regle = 'email'; if (v === email) return
          if (v !== 'jamais' && !s.alerte_email) { ui.email = v; redessiner(); return requestAnimationFrame(() => document.querySelector('#page [data-cle="Votre adresse e-mail"]')?.focus()) }
          ui.email = null; if (v === parEmail(s)) return redessiner(); regler({ alerte_email_quand: v }, (r) => (r.premiere ? premier(r) : { jamais: 'Plus d’e-mail.', soir: `Un seul e-mail, le soir à ${T.direHeure(s.alerte_a)}.`, chaque: 'Un e-mail à chaque fois.' }[v]))
        }, 'Un e-mail')),
        email !== 'jamais' && groupe('Votre adresse e-mail', champ({ nom: 'Votre adresse e-mail', valeur: s.alerte_email ?? '', indication: 'nom@exemple.fr', max: 254, options: { type: 'email', inputMode: 'email', autocomplete: 'email', autocapitalize: 'off' }, surFin: (v) => {
          ui.regle = 'email'; const quand = ui.email ?? s.alerte_email_quand; ui.email = null; return regler(v ? { alerte_email: v, alerte_email_quand: quand } : { alerte_email: '', alerte_email_quand: 'jamais' }, (r) => (v ? premier(r) : 'Plus d’e-mail.'))
        } })),
        this.sonnent(tout) ? [heure('Les notifications, à partir de', 'alerte_de', 'alerte_a'), heure('jusqu’à', 'alerte_a', 'alerte_de')] : email === 'soir' && heure('Il part à', 'alerte_a', 'alerte_de')),
      alertes.lesAutres(tout).length > 0 && groupe('ECHOID prévient aussi', h('div', { class: 'touches' }, alertes.lesAutres(tout).map((a) => action(a.nom, () => faire('appareil', { empreinte: a.empreinte }, { dit: `${a.nom} : ECHOID ne le prévient plus.`, defaire: ['appareil', { empreinte: a.empreinte, quoi: a.quoi }] }), { signe: 'retirer', title: 'Ne plus le prévenir', 'data-cle': `a${a.empreinte}` })))),
      h('p', { class: 'second milieu egal' }, attendent ? `${attendent > 1 ? `${attendent} e-mails attendent` : 'Un e-mail attend'} : l’envoi ne répond pas. ${attendent > 1 ? 'Ils partiront tout seuls' : 'Il partira tout seul'}.` : 'L’essentiel : messages, questions, et\u00a0ce\u00a0qui\u00a0change aujourd’hui ou demain.'),
    ]
  },
  async sonnerIci(x, v) {
    const { tout, ui, faire, dire, redessiner } = x, avant = alertes.ici(tout); if (v === avant) return; ui.regle = 'ici'
    const dit = { jamais: 'ECHOID ne vous préviendra plus ici.', essentiel: 'ECHOID vous préviendra ici pour l’essentiel.', tout: 'ECHOID vous préviendra ici pour tout.' }[v], garder = () => alertes.retenirLeChoix(v)
    if (avant !== 'jamais') return faire('appareil', { empreinte: alertes.moi(), quoi: v === 'jamais' ? null : v }, { dit, ensuite: garder, defaire: ['appareil', { empreinte: alertes.moi(), quoi: avant }], retour: () => alertes.retenirLeChoix(avant) })
    if (globalThis.Notification?.permission === 'default') { ui.attend = true; redessiner() }          // (la consigne reste écrite tant que le navigateur attend sa réponse)
    let a; try { a = await alertes.sAbonner() } catch (non) { ui.attend = false; redessiner(); return dire(non.message, null, true) }
    ui.attend = false
    return faire('appareil', { ...a, quoi: v }, { dit: (r) => (r.premiere?.ok === false ? 'C’est réglé, mais la première notification n’est pas partie.' : dit), ensuite: garder, defaire: ['appareil', { empreinte: alertes.moi() }], retour: () => alertes.retenirLeChoix(null) })
  },

  // ----- Les prestations -----
  prestations(x) {
    const { tout, ui, redessiner } = x
    return h('section', { class: 'prestations' }, h('h2', {}, 'Vos prestations'),
      tout.prestations.map((p) => this.rang(x, `p${p.id}`, 'presta', h('span', { class: 'nom' }, p.nom, p.jours && h('small', {}, p.jours.length > 2 ? `${p.jours.length} jours` : p.jours.join(', '))), h('span', { class: 'quoi' }, p.reservable && p.duree ? T.direDuree(p.duree) : 'sur demande'), h('span', { class: 'prix' }, p.prix == null ? '' : `${p.a_partir_de ? 'dès ' : ''}${T.direPrix(p.prix)}`))),
      h('div', { class: 'touches' }, action('Ajouter une prestation', () => { Object.assign(ui, { ouvert: 'neuve', cal: null, neuve: { nom: '', duree: 30, prix: null, a_partir_de: false, jours: null, reservable: true } }); redessiner() }, { signe: 'plus', 'data-cle': 'neuve' })))
  },

  unePrestation(x, { p }) {
    const { ui, faire, redessiner, dire } = x, neuve = p === ui.neuve
    const change = (d) => { if (neuve) { Object.assign(p, d); if (p.pose && p.pose_apres + p.pose >= p.duree) p.pose = p.pose_apres = null; return redessiner() } return faire('prestation', { id: p.id, prestation: d }, { dit: (r) => `${d.nom ?? p.nom} : c’est à jour.${r.pose_retiree ? ' Le temps de pose n’y tient plus : il est retiré.' : ''}`, defaire: prestationDAvant(p, d) }) }
    // la pose : trente minutes d'abord, puis cinq par cinq ; toujours un peu de travail avant et après
    const plusDePose = (v, s) => { const max = p.duree - (p.pose_apres ? p.pose_apres + 5 : 10); return !v ? (s > 0 && max >= 5 ? Math.min(30, Math.floor(max / 5) * 5) : 0) : v + 5 * s > max ? v : Math.max(0, v + 5 * s) }
    const montrer = (d) => { if (neuve) Object.assign(p, d); x.essentiel(this.direLaPrestation({ ...p, ...d }), { vif: true }) }          // (en grand, au cœur, pendant qu'on règle)
    const jours = p.jours ?? [], unJour = (j) => { const n = T.JOURS.filter((y) => (y === j ? !jours.includes(j) : jours.includes(y))); return change({ jours: n.length === 7 || !n.length ? null : n }) }
    const nom = champ({ nom: 'Le nom de la prestation', valeur: p.nom, indication: 'Son nom', max: 80, ...(neuve ? { surChange: (v) => montrer({ nom: v }) } : { cle: `nom${p.id}`, surFin: (v) => (v ? change({ nom: v }) : dire('Il faut un nom.', null, true)) }) })
    return [
      h('div', { class: 'groupes' },
        neuve && groupe('Son nom', nom),
        groupe('Prix', h('div', { class: 'touches' }, prix({ nom: 'Le prix', valeur: p.prix, surChange: (v) => montrer({ prix: v }), surFin: (v) => change({ prix: v }) }), choix([{ valeur: false, texte: 'fixe' }, { valeur: true, texte: 'à partir de' }], !!p.a_partir_de, (v) => change({ a_partir_de: v }), 'Le prix est'))),
        p.reservable && groupe('Durée', pas({ nom: 'La durée', valeur: p.duree ?? 30, dire: T.direDuree, suivant: dansLaListe(DUREES), surChange: (v) => montrer({ duree: v }), surFin: (v) => change({ duree: v }) })),
        p.reservable && (p.pose || p.duree >= 45) && groupe('Temps de pose', pas({ nom: 'Le temps de pose', valeur: p.pose ?? 0, dire: (v) => (v ? T.direDuree(v) : 'aucun'), suivant: plusDePose, surChange: (v) => montrer(unePose(p, v)), surFin: (v) => change(unePose(p, v)) }), p.pose && h('p', { class: 'second milieu' }, 'Pendant la pose, une autre personne peut venir.')),
        p.reservable && p.pose && groupe('La pose commence après', pas({ nom: 'Le début de la pose', valeur: p.pose_apres, dire: T.direDuree, suivant: (v, s) => (v + 5 * s >= 5 && v + 5 * s + p.pose < p.duree ? v + 5 * s : v), surChange: (v) => montrer({ pose_apres: v }), surFin: (v) => change({ pose_apres: v, pose: p.pose }) })),
        groupe('Quand on la demande, ECHOID', choix([{ valeur: true, texte: 'la réserve' }, { valeur: false, texte: 'prend un message' }], !!p.reservable, (v) => change(v ? { reservable: true, duree: p.duree ?? 30 } : { reservable: false }), 'Quand on la demande')),
        p.reservable && groupe('Les jours où vous la faites', h('div', { class: 'semaine-jours', role: 'group', 'aria-label': 'Quels jours' }, h('button', { type: 'button', class: 'tous', 'aria-pressed': String(!p.jours), 'data-cle': 'jtous', surClick: () => p.jours && change({ jours: null }) }, 'tous'), T.JOURS.map((j) => h('button', { type: 'button', 'aria-pressed': String(jours.includes(j)), 'aria-label': j, title: j, 'data-cle': `j${j}`, surClick: () => unJour(j) }, LETTRES[j])))),
        !neuve && groupe('Son nom', nom)),
      h('div', { class: 'touches' }, neuve
        ? plein('Ajouter', () => { if (!p.nom.trim()) { nom.focus(); return dire('Il manque le nom.', null, true) } faire('prestation', { prestation: { ...p, nom: p.nom.trim(), ...(!p.reservable && { duree: null, pose_apres: null, pose: null }) } }, { dit: `« ${p.nom.trim()} » est ajoutée.`, defaire: (r) => ['retirer_prestation', { id: r.id }], ensuite: () => { ui.neuve = ui.ouvert = null } }) }, { signe: 'fait' })
        : action('Retirer cette prestation', () => { const { id, ...reste } = p; faire('retirer_prestation', { id }, { dit: `« ${p.nom} » est retirée.`, defaire: ['prestation', { prestation: reste }], ensuite: () => { ui.ouvert = null } }) }, { signe: 'retirer' })),
    ]
  },

  // ----- Les règles pour réserver, et où vous trouver -----
  regles(x) {
    const s = x.tout.salon
    return h('section', { class: 'reserver' }, h('h2', {}, 'Pour réserver'), this.rang(x, 'regles', 'pour-reserver', REGLES.slice(0, 3).map(([nom, cle, dire]) => h('span', { class: 'une-regle' }, h('small', {}, nom), h('span', {}, dire(s[cle]))))))
  },
  lesRegles(x) {
    const { tout, ui, faire } = x, s = tout.salon
    return h('div', { class: 'groupes' }, REGLES.map(([nom, cle, dire, liste, grand]) => groupe(nom, pas({ nom, valeur: s[cle], dire, suivant: dansLaListe(liste), surChange: (v) => { ui.regle = cle; x.essentiel(this.direLaRegle(nom, grand(v)), { vif: true }) }, surFin: (v) => faire('regler', { reglages: { [cle]: v } }, { dit: `${nom} : ${dire(v)}.`, defaire: ['regler', { reglages: { [cle]: s[cle] } }] }) }))))
  },
  adresse(x) { return h('section', { class: 'trouver' }, h('h2', {}, 'Où vous trouver'), this.rang(x, 'adresse', 'ou', h('span', { class: 'nom' }, x.tout.salon.adresse || 'Votre adresse'), ico('note'))) },
  lAdresse({ tout, faire }) {
    const s = tout.salon, un = (nom, cle, indication, max) => groupe(nom, champ({ nom, valeur: s[cle] ?? '', indication, lignes: 2, max, surFin: (v) => faire('regler', { reglages: { [cle]: v } }, { dit: 'C’est noté.', defaire: ['regler', { reglages: { [cle]: s[cle] } }] }) }))
    return h('div', { class: 'groupes larges' }, un('Votre adresse', 'adresse', 'Le numéro, la rue, la ville', 200), un('Pour venir', 'acces', 'Le métro, le parking, le code', 300), un('Le nom du salon', 'nom', 'Le nom qu’ECHOID dit en décrochant', 80))
  },
}
