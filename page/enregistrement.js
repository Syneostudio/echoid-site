// Ce que l'application fait d'un enregistrement : avancer dans la lecture, puis préparer le son. Des calculs seulement : ni micro, ni page, ni internet.
// La copie ressemble à ce qu'on lui donne : une seule voix, toujours au même niveau, sans longs silences, et sans bruit derrière.
export const CADENCE = 24000                                     // mesures par seconde : le double de ce que le téléphone transmet
const PAS = CADENCE / 100                                         // un centième de seconde

const dB = (x) => 20 * Math.log10(Math.max(x, 1e-6))              // 0 : le plus fort possible ; -120 : rien
export const forceDe = (son, a = 0, b = son.length) => { let e = 0; for (let i = a; i < b; i++) e += son[i] * son[i]; return dB(Math.sqrt(e / Math.max(1, b - a))) }
const auRang = (l, p) => Float32Array.from(l).sort()[Math.min(l.length - 1, Math.floor(p * l.length))]

// ——— La lecture avance toute seule. Elle écoute la voix et les silences, pas les mots : une erreur, une hésitation ou un accent ne la gênent pas.
// Elle apprend la vitesse de la personne au fil des phrases. Si elle se trompe, rien n'est perdu : tout ce qui se dit est enregistré.
//   phrase(texte)          la phrase qu'on a sous les yeux
//   entendre(force, dt)    -> 'dite' : on peut passer à la suivante ; 'muet' : on n'entend personne depuis un moment ; sinon ''
export function lecture() {
  const passe = []; let attendu = 5, parle = 0, calme = 0, rien = 0, rythme = .8, lues = 0, secondes = 0
  return {
    get secondes() { return secondes },
    // (la voix et la pièce, sur les huit dernières secondes. Trop proches, la copie garderait le bruit ; et sans personne qui parle, on ne peut rien en dire)
    get bruyante() { const haut = auRang(passe, .95); return haut > -50 && haut - auRang(passe, .05) < 18 },
    phrase(texte) { attendu = Math.max(1.4, texte.length / 15); parle = calme = rien = 0 },
    entendre(force, dt) {
      passe.push(force); if (passe.length * dt > 8) passe.shift()
      // (les deux premières secondes, on ne connaît pas encore le bruit de la pièce : une force de tous les jours suffit)
      // (ensuite, entre le bruit et la voix. Quelqu'un qui n'a pas encore soufflé n'a montré que sa voix : elle monte et descend, un bruit de fond, non)
      const fond = auRang(passe, .1), haut = auRang(passe, .95), entre = Math.max(fond + 9, haut - 26, -66), seuil = passe.length * dt < 2 ? -50 : haut - fond < 6 ? entre : Math.min(entre, haut - 12)
      // (un arrêt plus court qu'un tiers de seconde est encore de la parole : c'est la bouche qui se ferme entre deux syllabes)
      if (force > seuil) { const temps = dt + (calme < .32 && parle ? calme : 0); parle += temps; secondes += temps; calme = rien = 0 } else { calme += dt; rien += dt }
      // (la première phrase se lit d'un trait : le premier silence est sa fin, même pour quelqu'un de très rapide)
      const assez = lues ? .8 * rythme : .5
      if ((parle > assez * attendu && calme > .6) || (parle > .5 * assez * attendu && calme > 1.5)) { rythme = Math.max(.45, Math.min(2, rythme + (lues++ ? .5 : .8) * (parle / attendu - rythme))); return 'dite' }
      return rien > 5 ? 'muet' : ''
    },
  }
}

// ——— Préparer le son. son : des nombres de -1 à 1, à la bonne cadence.
// -> { raison: 'court' | 'bruit' | 'fort' | '', secondes de voix, ecart entre la voix et le fond (dB), fichier }
export function preparer(son) {
  const f = []; for (let i = 0; i + PAS <= son.length; i += PAS) f.push(forceDe(son, i, i + PAS))
  if (!f.length) return { raison: 'court', secondes: 0 }
  const fond = auRang(f, .08), seuil = Math.max(fond + 9, auRang(f, .95) - 30, -70), voix = f.map((x) => x > seuil), n = voix.filter(Boolean).length, secondes = n / 100
  const niveau = 10 * Math.log10(f.reduce((s, x, i) => s + (voix[i] ? 10 ** (x / 10) : 0), 0) / Math.max(1, n) + 1e-12), ecart = niveau - fond
  let fort = 0; for (const x of son) if (Math.abs(x) > .985) fort++
  const raison = secondes < 25 ? 'court' : ecart < 15 ? 'bruit' : fort / son.length > .004 ? 'fort' : ''
  if (raison) return { raison, secondes, ecart }

  // les silences de plus d'une demi-seconde se raccourcissent ; les mots gardent leur début et leur fin
  const AVANT = 20, APRES = 34, garde = new Uint8Array(f.length); let derniere = -1e9
  for (let i = 0; i < f.length; i++) { if (voix[i]) derniere = i; if (i - derniere <= APRES) garde[i] = 1 }
  derniere = 1e9; for (let i = f.length - 1; i >= 0; i--) { if (voix[i]) derniere = i; if (derniere - i <= AVANT) garde[i] = 1 }
  const morceaux = []; for (let i = 0; i < f.length; i++) if (garde[i]) { let j = i; while (j < f.length && garde[j]) j++; morceaux.push([i * PAS, j * PAS]); i = j }

  // toute la voix au même niveau : -20 dB, comme ElevenLabs le conseille. Les pointes s'arrondissent sans jamais se casser.
  const gain = Math.min(40, 10 ** ((-20 - niveau) / 20)), doux = (x) => { const a = Math.abs(x); return a < .5 ? x : Math.sign(x) * (.5 + .208 * Math.tanh((a - .5) / .208)) }
  const total = Math.min(170 * CADENCE, morceaux.reduce((s, [a, b]) => s + b - a, 0)), sortie = new Int16Array(total), fondu = PAS / 2; let ou = 0
  for (const [a, b] of morceaux) for (let i = a; i < b && ou < total; i++) { const bord = Math.min(1, (i - a) / fondu, (b - 1 - i) / fondu); sortie[ou++] = Math.round(32767 * doux(son[i] * gain * bord)) }
  return { raison: '', secondes, ecart, fichier: enWav(sortie) }
}

// x : des mesures entières, de -32768 à 32767
export function enWav(x, cadence = CADENCE) {
  const o = new Uint8Array(44 + x.length * 2), v = new DataView(o.buffer), mot = (i, t) => { for (let k = 0; k < 4; k++) o[i + k] = t.charCodeAt(k) }
  mot(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); mot(8, 'WAVE'); mot(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, cadence, true); v.setUint32(28, cadence * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); mot(36, 'data'); v.setUint32(40, x.length * 2, true)
  o.set(new Uint8Array(x.buffer), 44)
  return o
}
