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
export function ecouter(adresse, surFin) {
  taire()
  const c = son(), e = new Audio(), mesure = mesurer()
  let fini = false
  const finir = (cause = '') => { if (fini) return; fini = true; if (enCours === finir) enCours = null; e.pause(); e.removeAttribute('src'); mesure.appareil.disconnect(); surFin(cause) }
  enCours = finir
  e.crossOrigin = 'anonymous'
  c.createMediaElementSource(e).connect(mesure.appareil).connect(c.destination)
  e.onended = () => finir()
  e.onerror = () => finir('Cette voix ne se charge pas. Vérifiez internet, puis touchez-la encore.')
  e.src = adresse
  e.play().catch(() => finir('Cette voix ne se charge pas. Vérifiez internet, puis touchez-la encore.'))
  return { dite: mesure.lire, recue: () => null }
}
