// Les sons de l'application : les exemples de sa voix, et l'appel d'exemple. Tous sont enregistrés : les écouter ne coûte rien. Chaque son passe par
// une mesure, pour que la lumière suive la voix.
let contexte = null
// (à appeler pendant un clic : sans ça, l'iPhone et l'iPad restent muets)
export function son() { contexte ??= new AudioContext(); if (contexte.state === 'suspended') contexte.resume(); return contexte }

// Les mêmes mesures que celles du module d'ElevenLabs : 1 024 valeurs de 0 à 255, de 100 à 8 000 Hz.
export function mesurer() {
  const c = son(), appareil = c.createAnalyser()
  appareil.fftSize = 2048
  const brut = new Uint8Array(appareil.frequencyBinCount), voix = new Uint8Array(1024), pas = c.sampleRate / 2 / brut.length
  return { appareil, lire() { appareil.getByteFrequencyData(brut); for (let i = 0; i < 1024; i++) voix[i] = brut[Math.min(brut.length - 1, Math.round((100 + i / 1023 * 7900) / pas))]; return voix } }
}

// Un son à la fois. surFin(cause) : à la fin, ou si on l'arrête ; cause : ce qui n'a pas marché.
let enCours = null
export function taire() { enCours?.() }
// prive : le son n'a pas d'adresse, il arrive par la porte (la voix du patron). C'est alors une promesse de ses octets.
// surDebut(durée, déjà dit) : on commence à l'entendre ; en secondes.
export function ecouterPrive(octets, surFin, surDebut) {
  taire()
  const c = son(), mesure = mesurer(); let fini = false, source = null
  const finir = (cause = '') => { if (fini) return; fini = true; if (enCours === finir) enCours = null; if (source) { source.onended = null; source.stop() } mesure.appareil.disconnect(); surFin(cause) }
  enCours = finir
  // (sans un geste juste avant, certains téléphones gardent le son coupé : on s'arrête sans bruit, et on l'écoute en touchant)
  const ouvert = async () => { if (c.state !== 'running') await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 500))]); return c.state === 'running' }
  octets.then(async (o) => [await c.decodeAudioData(o.slice(0)), await ouvert()]).then(([tampon, entendu]) => { if (fini) return; if (!entendu) return finir(); source = c.createBufferSource(); source.buffer = tampon; source.connect(mesure.appareil).connect(c.destination); source.onended = () => finir(); source.start(); surDebut?.(tampon.duration, 0) })
    .catch((erreur) => finir(erreur?.message && !(erreur instanceof DOMException) ? erreur.message : 'Votre voix ne se charge pas. Réessayez dans une minute.'))
  return { dite: mesure.lire, recue: () => null }
}
export function ecouter(adresse, surFin, surDebut) {
  taire()
  const c = son(), e = new Audio(), mesure = mesurer()
  let fini = false
  const finir = (cause = '') => { if (fini) return; fini = true; if (enCours === finir) enCours = null; e.pause(); e.removeAttribute('src'); mesure.appareil.disconnect(); surFin(cause) }
  enCours = finir
  e.crossOrigin = 'anonymous'
  c.createMediaElementSource(e).connect(mesure.appareil).connect(c.destination)
  e.onended = () => finir(); e.onplaying = () => { if (!fini && Number.isFinite(e.duration)) surDebut?.(e.duration, e.currentTime) }          // (et de nouveau si internet l'a fait attendre)
  e.onerror = () => finir('Cette voix ne se charge pas. Vérifiez internet, puis touchez-la encore.')
  e.src = adresse
  e.play().catch(() => finir('Cette voix ne se charge pas. Vérifiez internet, puis touchez-la encore.'))
  return { dite: mesure.lire, recue: () => null }
}
