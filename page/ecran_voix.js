// « Sa voix » : qui parle, son allure, comment il décroche, sa façon de parler, les mots qu'il doit reconnaître. Et ce qui ne change jamais.
// Celui qu'on entend a son nom au cœur du trou noir, et la lumière suit sa voix.
// Écouter ne change rien et ne coûte rien : ce sont des exemples enregistrés avec sa voix du téléphone (exemples.js). Une voix répond au téléphone
// seulement quand on allume son rond, à droite : un seul est allumé, le sien. Au repos, trois voix : celle qui répond, puis deux autres bien différentes. « Voir les
// autres voix » ouvre la fiche des autres, sous le trou noir, femmes ou hommes ; elle se referme dès qu'une voix est prise. Son allure et sa façon de parler, elles, se choisissent en les touchant, et on les entend aussitôt.
// Ce que le patron écrit lui-même s'entend en appelant ECHOID.
// Juste dessous, « Utiliser votre propre voix » : ecran_ma_voix.js. Une fois enregistrée, elle se prend et s'écoute comme les autres.
import { ecouter, ecouterPrive, taire } from './ecouter.js'
import { NOM, deVous, ficheDeVotreVoix, lacher, preparerLaSuite, unExemple } from './ecran_ma_voix.js'
import { deNom } from './ecriture.js'
import { action, champ, choix, h, ico, joli } from './elements.js'
import { PHRASES, QUESTION, adresse } from './exemples.js'

const TONS = [
  { valeur: '', texte: 'chaleureux' },
  { valeur: 'Tu vouvoies tout le monde. Direct : poli, mais jamais un mot de trop. Par exemple : « Très bien. Quel jour ? »', texte: 'direct' },
  { valeur: 'Tu vouvoies tout le monde. Élégant, comme dans une grande maison : des tournures soignées, « Je vous en prie », « Souhaiteriez-vous… », « Avec grand plaisir », et jamais un mot familier.', texte: 'élégant' },
  { valeur: 'Tu tutoies tout le monde. Détendu et complice, comme avec un habitué du salon, avec des mots de tous les jours : « Ça marche ! », « Pas de souci », « Tu passes quand ? ».', texte: 'complice' },
]
const VIVANTE = [{ valeur: 20, texte: 'posée' }, { valeur: null, texte: 'naturelle' }, { valeur: 80, texte: 'vivante' }]
const DEVANT = ['Lucie', 'Victoria', 'Guillaume']                                       // celles qu'on propose d'abord : une femme chaleureuse, une plus grave, un homme
const DES = { dit: 'Il parlera comme ça dès le prochain appel.' }

// Le bouton d'écoute : le même verre que les autres boutons ronds (lumiere/ecoute.webp). Pendant qu'une voix parle, une lumière court dans le bord
// du verre et le laisse allumé derrière elle : on voit où elle en est. Son éclat suit la voix. Tout s'éteint avec elle, là où on l'a arrêtée.
const TOUR = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48.2" pathLength="1"/></svg><i><b></b></i>'
function bouton(nom, options, force) {
  const e = h(nom, { ...options, class: 'jouer' }), signe = h('span', { class: 'signe' }); let tour = h('span', { class: 'tour' }), vu = null; e.append(tour, signe)
  return { e, montrer(parle, entend) {
    signe.replaceChildren(ico(parle ? 'arreter' : 'ecouter'))
    if (!parle && vu) { const vieux = tour; vu = null; setTimeout(() => vieux.replaceChildren(), 700) }          // (éteinte, elle s'en va : rien ne reste à dessiner)
    if (!parle || !entend?.debut || vu === entend.debut) return
    vu = entend.debut; const neuf = h('span', { class: 'tour', style: { '--duree': `${entend.duree}s`, '--depuis': `${((entend.debut - performance.now()) / 1000).toFixed(3)}s` } }); neuf.innerHTML = TOUR; tour.replaceWith(neuf); tour = neuf
    const eclat = neuf.querySelector('b'), suivre = () => { const v = Math.min(1, force() * 1.35); eclat.style.opacity = (.42 + .58 * v).toFixed(3); eclat.style.scale = (.72 + .5 * v).toFixed(3); if (neuf.isConnected && neuf.closest('.parle')) requestAnimationFrame(suivre) }; requestAnimationFrame(suivre) } }
}

export const voix = {
  nom: 'Sa voix', signe: 'voix',
  exemples: (tout) => [`Prends la voix ${deNom(DEVANT.find((n) => n !== (tout.salon.voix ?? tout.voix[0].nom)))}`, 'Tutoie tout le monde', 'Parle plus lentement'],
  quitter(x) { taire(); lacher(x.ui); Object.assign(x.ui, { accords: null, entend: null, entendue: null, accueil: null, ouvert: null, genre: null, devant: null, prise: null }) },

  dessiner(x) {
    const { tout, ui, faire, ciel } = x, s = tout.salon, vous = deVous(tout.ma_voix?.prise), deCote = deVous(tout.ma_voix?.prete), habituelle = tout.voix.find((v) => v.nom === s.voix) ?? tout.voix[0], sienne = vous ?? habituelle
    const regler = (cle, valeur, dit, retour = true) => faire('regler', { reglages: { [cle]: valeur } }, { dit, defaire: retour && ['regler', { reglages: { [cle]: s[cle] } }] })
    const redessiner = () => { if (x.ici === 'voix') x.redessiner() }
    const quelle = (v) => v.description.replace(/ La voix habituelle\.$/, '')
    if (!ui.accords) { ui.accords = {}; x.demander('accords').then((r) => { if (r.ok) ui.accords = r; ui.montrer() }).catch(() => {}) }
    const garde = (cle) => { const e = h('p', { class: 'second petit-mot' }, 'Votre choix est gardé. On ne l’entend pas encore au téléphone : il reste une autorisation à donner.'); vivants.push(() => { e.hidden = ui.accords?.[cle] !== false }); return e }
    const vivante = s.expressivite == null ? null : s.expressivite < 34 ? 20 : s.expressivite > 66 ? 80 : null, ton = TONS.find((t) => t.valeur === (s.ton ?? ''))

    // ——— L'entendre. « cle » : ce qu'on a touché. Pendant qu'il parle, l'écran ne se redessine pas : seuls ces mots-là changent (un texte qu'on
    // est en train d'écrire ne se perd donc jamais).
    const vivants = [], montrer = () => { for (const f of vivants) f(ui.entend?.cle); if (x.ici === 'voix') x.essentiel(coeur()) }
    ui.montrer = montrer; const force = () => ciel?.force?.() ?? 0
    const entendre = (cle, { nom = sienne.nom, copie = nom === sienne.nom ? sienne.copie : undefined, allure = vivante, phrase = 'accueil', encore = false } = {}) => {
      if (ui.entend?.cle === cle && !encore) return taire()
      const moi = { cle, nom, copie, attend: !!copie }, quelle_ = VIVANTE.find((a) => a.valeur === allure).texte
      const fin = (cause) => {
        if (ui.entend !== moi) return
        ui.entend = null; ciel?.entendre(null); ui.montrer()
        if (cause) x.dire(cause, null, true)
      }
      const debut = (duree, dit) => { if (ui.entend !== moi) return; Object.assign(moi, { attend: false, duree, debut: performance.now() - dit * 1000 }); ui.montrer() }
      const source = copie ? ecouterPrive(unExemple(copie, quelle_, phrase), fin, debut) : ecouter(adresse(nom, quelle_, phrase), fin, debut)
      ui.entend = moi; if (cle.startsWith('voix')) ui.entendue = nom
      ciel?.entendre(source); ui.montrer()
    }
    // au cœur : qui parle. On le touche pour l'entendre.
    const estSienne = (v) => v.nom === sienne.nom && v.copie === sienne.copie, auCoeur = (v) => (!v.copie ? v.nom : estSienne(v) ? 'vous' : 'votre voix')
    const coeur = () => (ui.entend ? { petit: ui.entend.attend ? 'Un instant…' : estSienne(ui.entend) ? ['Au téléphone, c’est', 'Au téléphone'] : 'Vous écoutez', ras: true, geant: auCoeur(ui.entend), quoi: 'Arrêter', signe: 'arreter', titre: 'Arrêter', toucher: taire }
      : (ma?.coeur() ?? { petit: ['Au téléphone, c’est', 'Au téléphone'], ras: true, geant: auCoeur(sienne), quoi: 'Écouter', signe: 'ecouter', titre: `Écouter ${sienne.copie ? 'votre voix' : sienne.nom}`, toucher: () => entendre('sienne') }))
    // un mot qu'on touche est choisi, et on l'entend ; le toucher encore l'arrête, puis on le réentend
    const choisir = (cle, options, choisi, quoi, noter) => {
      const g = choix(options, choisi, (v) => {
        const neuf = v !== choisi; choisi = v
        if (neuf) { noter(v).then((r) => { if (!r.ok) redessiner() }); for (const [i, b] of [...g.children].entries()) b.setAttribute('aria-pressed', String(options[i].valeur === v)) }
        entendre(cle, { ...quoi(v), encore: neuf })
      }, cle)
      g.classList.add('egal')
      vivants.push((la) => { g.dataset.etat = la === cle ? 'parle' : '' })
      return g
    }
    const enAppelant = (cle) => action('L’appeler pour l’entendre', () => x.aller('essai'), { signe: 'appeler', 'data-cle': cle })

    // ——— Quand il décroche ———
    const accueil = ui.accueil ?? s.accueil ?? tout.dit.accueil
    const decrocher = async (v) => { ui.accueil = null; const r = await regler('accueil', !v || v === (s.accueil ? '' : tout.dit.accueil) ? null : v, 'Il décrochera comme ça.'); if (!r.ok) { ui.accueil = v; redessiner() } }
    const phrase = champ({ nom: 'Quand il décroche', valeur: accueil, lignes: 3, max: 300, surFin: decrocher, options: { class: 'champ ecrit' } })

    // ——— Sa façon de parler : sous le mot choisi, ce qu'il répond à une cliente. Avec les mots du patron, il n'y a pas d'exemple : il faut l'appeler. ———
    const echange = h('div', { class: 'echange', 'aria-live': 'polite' })
    const repondre = (mot) => {
      const age = Math.round(performance.now() - (ui.neuve ?? -9999))                  // (l'écran se redessine quand l'agenda répond : la phrase finit d'apparaître)
      echange.replaceChildren(h('p', { class: 'personne' }, joli(QUESTION)), h('p', { class: `echoid ${age < 500 ? 'neuve' : ''}`, style: { 'animation-delay': `${-age}ms` } }, joli(PHRASES[mot])))
    }
    if (ton) repondre(ton.texte)
    const parler = (v) => { const { texte } = TONS.find((t) => t.valeur === v); if (v !== ton?.valeur) ui.neuve = performance.now(); repondre(texte); return { phrase: texte } }
    const mots = champ({ nom: 'Avec vos mots', valeur: s.ton ?? tout.dit.ton, lignes: 3, max: 500, surFin: (v) => regler('ton', !v || v === (s.ton ? '' : tout.dit.ton) ? null : v, DES.dit) })

    // (la fiche se referme, et l'on revient en haut : c'est là qu'on lit qui répond maintenant)
    // (sa propre voix : la neuve remplace l'ancienne pour de bon, on ne revient pas en arrière)
    const prendre = (v) => { const { ouvert } = ui; taire(); ui.ouvert = null; regler('voix', v === tout.voix[0] ? null : v.nom, `Au téléphone, c’est maintenant ${v.copie ? 'vous' : v.nom}.`, !(v.copie && vous)).then((r) => { if (r.ok && v.copie) preparerLaSuite(v.copie); const c = document.querySelector('#page .une-voix')?.closest('.colonne'); if (!r.ok) { ui.ouvert = ouvert; redessiner() } else if (c) c.scrollTop = 0 }) }
    // Le rond, à droite : on le touche, il s'allume, et c'est cette voix qui répond. Il s'allume sous le doigt, sans attendre l'agenda ; l'autre s'éteint.
    // (ui.prise : ce qu'on vient d'allumer. L'écran se redessine quand l'agenda répond : la lumière finit de monter là où elle en était)
    const ronds = new Map(), laisse = (r, v, age) => { const la = ui.prise.nom === v.nom && ui.prise.copie === v.copie; r.setAttribute('aria-pressed', String(la)); r.classList.toggle('naît', la); r.classList.toggle('meurt', !la && ui.prise.avant === v.nom); r.style.setProperty('--age', `${-age}ms`) }
    const allumer = (v) => { ui.prise = { nom: v.nom, copie: v.copie, avant: sienne.nom, le: performance.now() }; for (const [r, w] of ronds) laisse(r, w, 0) }
    const rond = (v, toucher) => {
      const la = v === sienne, r = h('button', { type: 'button', class: 'prendre', 'aria-pressed': String(la), 'aria-label': la ? `${v.copie ? 'Votre voix' : v.nom} répond au téléphone` : v.copie ? 'Prendre votre voix' : `Prendre la voix ${deNom(v.nom)}`, 'data-cle': `p-${v.nom}`, surClick: () => { if (v !== sienne) { allumer(v); toucher() } } }, h('span', { class: 'voyant' }, ico('fait')))
      const age = Math.round(performance.now() - (ui.prise?.le ?? -9999)); ronds.set(r, v); if (age < 500 && ui.prise.nom === sienne.nom) laisse(r, v, age); return r
    }
    // une voix : on l'écoute à gauche, on la prend à droite. (au téléphone, « Femme » ou « Homme » ne s'écrit pas, et une longue description s'arrête à sa virgule : chaque voix tient sur deux lignes)
    const rangee = (v) => {
      const la = v === sienne, cle = `voix ${v.nom}`, jouer = bouton('button', { type: 'button', 'data-cle': `e-${cle}`, surClick: () => entendre(cle, v) }, force), [, lequel, dite] = quelle(v).match(/^((?:Femme|Homme), )?(.+)$/), [, debut, suite] = (quelle(v).length > 36 && dite.match(/^([^,]+)(, .+)\.$/)) || []
      const e = h('div', { class: `rang une-voix ${la ? 'choisi' : ''}` }, jouer.e, h('button', { type: 'button', class: 'elle', tabIndex: -1, 'aria-hidden': 'true', surClick: () => entendre(cle, v) }, h('span', { class: 'nom' }, v.nom), h('span', { class: 'quoi' }, lequel && h('span', { class: 'lequel' }, lequel), suite ? [debut, h('span', { class: 'suite' }, suite), '.'] : dite)), rond(v, () => prendre(v)))
      vivants.push((ici) => { const parle = ici === cle; e.classList.toggle('parle', parle); e.classList.toggle('entendue', !la && ui.entendue === v.nom); jouer.montrer(parle, ui.entend); jouer.e.ariaLabel = `${parle ? 'Arrêter' : 'Écouter'} ${v.nom}` })
      return e
    }
    // la fiche des autres voix : une ligne chacune. On la touche pour l'entendre, et son rond se met à briller, toujours vide (il brille encore une fois qu'il s'est tu). On touche le rond : on le voit s'allumer, puis la fiche se referme
    const genre = (v) => (/^Homme\b/.test(v.description) ? 'hommes' : 'femmes'), autres = tout.voix.filter((v) => v !== sienne).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
    const ligne = (v, i) => {
      // (« femme » ou « homme » est déjà dit au-dessus ; une description trop longue pour tenir à côté de la touche s'arrête à sa première virgule)
      const cle = `voix ${v.nom}`, court = quelle(v).replace(/^(?:Femme|Homme), (.)/, (_, l) => l.toUpperCase()), quoi = court.length > 30 ? court.replace(/,.*$/, '.') : court
      const jouer = bouton('span', null, force), elle = h('button', { type: 'button', class: 'elle', 'data-cle': `e-${cle}`, surClick: () => entendre(cle, { nom: v.nom }) }, jouer.e, h('span', { class: 'nom' }, v.nom), h('span', { class: 'quoi' }, joli(quoi)))
      const e = h('div', { class: 'rang autre-voix', style: { '--i': i } }, elle, rond(v, () => { taire(); setTimeout(() => prendre(v), 260) }))
      vivants.push((ici) => { const parle = ici === cle; e.classList.toggle('parle', parle); e.classList.toggle('entendue', ui.entendue === v.nom); jouer.montrer(parle, ui.entend); elle.ariaLabel = `${parle ? 'Arrêter' : 'Écouter'} ${v.nom}. ${quoi}` })
      return e
    }
    // celle qui répond est la première ; les deux d'après sont choisies pour qu'il y ait au moins une femme et un homme. Tant qu'on reste sur l'écran, les trois ne changent pas de place :
    // celle qu'on allume s'allume là où elle est (une voix prise dans la fiche, elle, passe devant)
    // (sa propre voix, enregistrée mais de côté : elle se propose en premier)
    const deux = (DEVANT.includes(sienne.nom) ? DEVANT : [DEVANT[0], DEVANT[2]]).map((n) => autres.find((v) => v.nom === n)).filter(Boolean), proposees = deCote && !vous ? [deCote, genre(sienne) === 'hommes' ? deux[0] : deux.at(-1)].filter(Boolean) : deux
    const retrouver = (n) => (n === NOM ? vous ?? deCote : tout.voix.find((v) => v.nom === n)), gardees = ui.devant?.map(retrouver), trois = gardees?.every(Boolean) && gardees.includes(sienne) && (!(vous ?? deCote) || gardees.includes(vous ?? deCote)) ? gardees : [sienne, ...proposees], reste = autres.filter((v) => !trois.includes(v)); ui.devant = trois.map((v) => v.nom)
    const ouvrir = (g) => { ui.ouvert = g ? 'voix' : null; ui.genre = g; ui.change = performance.now(); redessiner() }
    const voirLesAutres = reste.length > 0 && h('button', { type: 'button', class: 'rang voir-les-autres', 'data-cle': 'les-autres', 'aria-expanded': String(ui.ouvert === 'voix'), surClick: () => ouvrir(ui.ouvert === 'voix' ? null : genre(sienne)) }, h('span', { class: 'nom' }, reste.length > 1 ? `Voir les ${reste.length} autres voix` : 'Voir l’autre voix'), ico('apres'))
    const genres = ['femmes', 'hommes'].filter((g) => reste.some((v) => genre(v) === g)), g = genres.includes(ui.genre) ? ui.genre : genres[0]
    // (l'écran se redessine quand l'agenda répond : les lignes ne renaissent que si l'on vient de passer des femmes aux hommes)
    const laVotre = tout.ma_voix && h('button', { type: 'button', class: 'rang voir-les-autres', 'data-cle': 'ma-voix', 'aria-expanded': String(ui.ouvert === 'ma-voix'), surClick: () => { taire(); ui.ouvert = ui.ouvert === 'ma-voix' ? null : 'ma-voix'; redessiner() } }, h('span', { class: 'nom' }, vous || deCote ? 'Refaire ou effacer votre voix' : 'Utiliser votre propre voix'), ico('apres'))
    if (ui.ouvert !== 'ma-voix' && ui.ma) lacher(ui)
    const ma = ui.ouvert === 'ma-voix' && tout.ma_voix ? ficheDeVotreVoix(x, { entendre: (copie) => entendre('voix-ma-voix', { nom: NOM, copie }), prendre, autre: habituelle.nom }) : null; if (ma) vivants.push(ma.montrer)
    const fiche = ma ? ma.fiche : ui.ouvert === 'voix' && reste.length ? { cle: 'voix', nom: 'Les autres voix', contenu: [genres.length > 1 && choix(genres, g, (n) => { if (n !== g) ouvrir(n) }, 'Femmes ou hommes'), h('div', { class: `autres ${performance.now() - ui.change < 500 ? 'neuve' : ''}` }, reste.filter((v) => genre(v) === g).map(ligne))] } : null

    const ecran = {
      essentiel: null, fiche, titre: 'Sa voix', sous: 'Écouter ne change rien, et ne coûte rien.',
      gauche: [
        h('section', { class: 'les-voix' }, h('h2', {}, 'Qui répond au téléphone'), trois.map(rangee), voirLesAutres, laVotre, garde('voix')),
        h('section', { class: 'allure' }, h('h2', {}, 'Son allure'), choisir('Son allure', VIVANTE, vivante, (v) => ({ allure: v }), (v) => regler('expressivite', v, DES.dit)))],
      centre: [
        h('section', { class: 'facon' }, h('h2', {}, 'Sa façon de parler'), choisir('Sa façon de parler', TONS, s.ton ?? '', parler, (v) => regler('ton', v || null, DES.dit)), echange),
        h('section', { class: 'vos-mots' }, h('h2', {}, ton ? 'Ou dites-lui comment parler, avec vos mots' : 'Sa façon de parler, avec vos mots'), mots, !ton && h('div', { class: 'touches' }, enAppelant('appeler-mots')))],
      droite: [
        h('section', { class: 'decrocher' }, h('h2', {}, 'Quand il décroche'), phrase,
          h('div', { class: 'touches' }, enAppelant('appeler-accueil'), s.accueil && action('Reprendre la phrase d’avant', () => { ui.accueil = null; regler('accueil', null, 'Il décrochera comme avant.') }, { signe: 'annuler' }))),
        h('section', { class: 'reconnaitre' }, h('h2', {}, 'Les mots à reconnaître'), champ({ nom: 'Les mots à reconnaître', valeur: s.mots_a_entendre ?? '', indication: 'Prénoms de l’équipe, marques, mots du métier', lignes: 2, max: 600, surFin: (v) => regler('mots_a_entendre', v || null, 'Il les reconnaîtra mieux.') }), garde('mots')),
        h('section', { class: 'toujours' }, h('h2', {}, 'Ce qu’il fait toujours'), h('ul', {}, ['Il dit qu’il est une IA, comme la loi le demande.', 'Il relit le rendez-vous et attend un « oui » avant de le noter.', 'Il ne donne jamais le rendez-vous de quelqu’un d’autre.'].map((l) => h('li', {}, ico('fait'), joli(l)))))],
    }
    for (const f of vivants) f(ui.entend?.cle)
    ecran.essentiel = coeur()
    return ecran
  },
}
