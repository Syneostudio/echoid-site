// Ce qui se dit, écrit au bon moment. Les lettres d'ECHOID naissent avec sa voix : s'il se tait, elles attendent. Celles du client restent le
// temps d'être lues, puis tombent dans le trou noir quand ECHOID répond.
import { joli, lettres } from './elements.js'

const RYTHME = 19               // lettres par seconde de voix, pour commencer ; ensuite, on mesure le sien
const AVANCE = 10               // une lettre met une demi-seconde à naître : elle part avant son tour
const VITE = 75                 // au plus, quand il faut rattraper sa voix
const LIRE = 0.9                // (s) après sa dernière lettre, avant qu'une phrase s'en aille
const PLACE = 0.3               // (s) le temps qu'elle laisse la place à la suivante

// un long texte en morceaux d'au plus « max » signes : après une phrase si possible, sinon après une virgule, sinon entre deux mots
export function decouper(texte, max) {
  const morceaux = ['']
  const ajouter = (bout) => { const d = morceaux.at(-1); if (!d) morceaux[morceaux.length - 1] = bout; else if (d.length + 1 + bout.length <= max) morceaux[morceaux.length - 1] = `${d} ${bout}`; else morceaux.push(bout) }
  for (const phrase of texte.split(/(?<=[.!?…]) /)) {
    if (phrase.length <= max) ajouter(phrase)
    else for (const bout of phrase.split(/(?<=[,;:]) /)) bout.length <= max ? ajouter(bout) : bout.split(' ').forEach(ajouter)
  }
  return morceaux.filter(Boolean)
}

export function creerParoles(boite, max = () => 96) {
  let t = 0, blocs = [], libre = 0            // libre : l'heure où la place d'ECHOID se libère
  let vox = 0, silence = 9, nees = 0          // depuis qu'il a repris la parole : secondes de voix, lettres écrites
  let rythme = RYTHME
  const vivants = (qui) => blocs.filter((b) => b.qui === qui && !b.parti)

  const reprendre = () => {
    if (silence < 0.7 || vivants('echoid').some((b) => b.n < b.l.length)) return
    if (vox > 1.5) rythme = (rythme + Math.min(26, Math.max(12, nees / vox))) / 2
    vox = 0; nees = 0
  }
  const creer = (qui, texte) => {
    const e = lettres('p', { class: `parole ${qui}` }, texte), bloc = { qui, e, l: [...e.querySelectorAll('.lettre')], n: 0, t0: t, finie: Infinity, parti: false }
    boite.append(e); blocs.push(bloc)
    return bloc
  }
  const partir = (bloc) => {
    if (bloc.parti) return
    bloc.parti = true
    if (bloc.qui === 'personne') {
      const m = boite.getBoundingClientRect(), milieu = m.left + m.width / 2
      libre = Math.max(libre, t + 0.42)
      bloc.l.map((L) => L.getBoundingClientRect()).forEach((r, i) => { bloc.l[i].style.setProperty('--dx', `${Math.round((milieu - r.left) * 0.62)}px`); bloc.l[i].style.setProperty('--a', (i * 0.618 % 1).toFixed(2)) })
    }
    bloc.e.classList.add('part')
    setTimeout(() => bloc.e.remove(), 1700)
  }

  return {
    // vitesse : lettres par seconde, pour le client (en direct, sa phrase arrive entière)
    parler(qui, brut, vitesse = VITE) {
      const texte = joli(brut)
      if (!/[\p{L}\p{N}]/u.test(texte)) return
      if (qui === 'personne') {
        // (jamais deux phrases l'une sur l'autre : la sienne s'efface d'abord)
        const attend = vivants('echoid').some((b) => b.n) || t < libre ? 0.32 : 0
        blocs.forEach(partir)
        const m = max(), court = texte.length > m ? `…${texte.slice(-m).replace(/^\S*\s/, '')}` : texte, bloc = creer('personne', `«\u00a0${court}\u00a0»`)
        bloc.e.style.setProperty('--v', `${1 / vitesse}s`); bloc.e.style.setProperty('--d', `${attend}s`); bloc.finie = t + attend + bloc.l.length / vitesse
      } else { reprendre(); decouper(texte, max()).forEach((m) => creer('echoid', m)) }
    },
    // on lui a coupé la parole : ce qu'il n'a pas dit ne s'écrit pas
    couper() { for (const b of vivants('echoid')) { b.l.length = b.n; b.finie = t; if (!b.n) { b.parti = true; b.e.remove() } } vox = 0 },
    taire() { this.couper(); blocs.forEach(partir); blocs = [] },
    // sonne : on entend ECHOID en ce moment
    image(dt, sonne) {
      t += dt
      const siens = vivants('echoid')
      if (sonne) { reprendre(); silence = 0 } else silence += dt
      if (silence < 0.3) vox += dt
      for (const b of vivants('personne')) if (t > b.finie + 0.3 && (sonne || siens.length || t > b.finie + 7)) partir(b)
      const ici = siens.find((b) => b.n < b.l.length)
      if (ici && !vivants('personne').length) {
        // il a fini de parler, ou on ne l'entend pas (haut-parleur coupé) : la phrase s'achève quand même
        const muet = silence > 0.4 && (vox > 0.2 || t - ici.t0 > 2.5), du = muet ? Infinity : vox && vox * rythme + AVANCE, avant = siens[siens.indexOf(ici) - 1]
        if (avant && t > avant.finie + LIRE) { partir(avant); libre = t + PLACE }
        if (!avant && t > libre) {
          ici.reste = Math.min((ici.reste ?? 0) + VITE * dt, 4)
          while (ici.n < ici.l.length && nees < du && ici.reste >= 1) { ici.l[ici.n++].classList.add('ne'); nees++; ici.reste-- }
          if (ici.n === ici.l.length) ici.finie = t
        }
      }
      blocs = blocs.filter((b) => !b.parti)
    },
  }
}
