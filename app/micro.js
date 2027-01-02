// Le micro, pour enregistrer la voix du patron. Le son reste dans l'appareil tant qu'on ne l'a pas envoyé (ecran_ma_voix.js).
import { MICRO_BLOQUE, appareil } from './appareil.js'
import { CADENCE, enWav, forceDe } from './enregistrement.js'
import { mesurer, son } from './ecouter.js'
import { iphone } from './porte.js'

// (bloqué une fois, le micro ne se redemande plus tout seul. Sur un ordinateur, on dit où le permettre : le chemin est le même que pour les notifications)
const bloque = () => appareil ? MICRO_BLOQUE : `Le micro est bloqué. ${/Android/.test(navigator.userAgent) || iphone ? 'Permettez à ECHOID de l’utiliser, puis recommencez' : `Pour le permettre : ${matchMedia('(display-mode: browser)').matches ? 'tout en haut, le petit signe juste avant l’adresse, puis « Micro »' : 'les trois points, en haut de la fenêtre, puis les autorisations du site'}`}.`
const PANNES = {
  NotFoundError: 'Aucun micro trouvé. Branchez-en un.',
  NotReadableError: 'Une autre application tient le micro. Fermez-la, puis recommencez.',
}

// (à appeler pendant un clic) surForce(force en dB, secondes, pointe de 0 à 1) : vingt fois par seconde ; surCoupure() : le micro s'est arrêté tout seul.
// -> { lire : les mesures pour la lumière, finir() -> tout le son, à la bonne cadence, laisser() }
export async function ouvrirLeMicro(surForce, surCoupure) {
  const c = son(); let flux
  // (tel quel : les corrections du navigateur sont faites pour un appel, et elles abîment une voix qu'on veut copier)
  try { flux = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } }) } catch (erreur) { throw new Error(erreur.name === 'NotAllowedError' ? bloque() : PANNES[erreur.name] ?? 'Le micro ne s’ouvre pas. Réessayez.') }
  const fermer = () => { for (const p of flux.getTracks()) { p.onended = null; p.stop() } }
  try { await c.audioWorklet.addModule(new URL('./micro_piste.js', import.meta.url)) } catch (erreur) { console.error(erreur); fermer(); throw new Error('Ce navigateur ne sait pas enregistrer votre voix. Ouvrez ECHOID dans Chrome ou Safari.') }
  const source = c.createMediaStreamSource(flux), mesure = mesurer(), piste = new AudioWorkletNode(c, 'micro', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' }), morceaux = []
  // (sous 70 Hz, il n'y a pas de voix : seulement la main qui tient le téléphone, et le ronflement des appareils)
  const [bas, net] = [-5.33, 2.32].map((Q) => new BiquadFilterNode(c, { type: 'highpass', frequency: 70, Q }))
  source.connect(mesure.appareil); source.connect(bas).connect(net).connect(piste)
  piste.port.onmessage = ({ data }) => { morceaux.push(data); let pointe = 0; for (const y of data) { const a = Math.abs(y); if (a > pointe) pointe = a } surForce(forceDe(data), data.length / c.sampleRate, pointe) }
  const laisser = () => { piste.port.onmessage = null; source.disconnect(); mesure.appareil.disconnect(); fermer() }
  for (const p of flux.getTracks()) p.onended = () => { laisser(); surCoupure() }
  return {
    lire: mesure.lire, laisser,
    async finir() {
      laisser(); const tout = new Float32Array(morceaux.reduce((s, m) => s + m.length, 0)); let ou = 0
      for (const m of morceaux) { tout.set(m, ou); ou += m.length }
      return tout.length ? ramener(tout, c.sampleRate) : tout
    },
  }
}

// De la cadence de l'appareil à la nôtre. Le navigateur convertit proprement : garder une mesure sur deux ferait siffler les « s », et la copie les apprendrait.
export async function ramener(x, cadence) {
  if (cadence === CADENCE) return x
  const entier = Int16Array.from(x, (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767))))
  return (await new OfflineAudioContext(1, 1, CADENCE).decodeAudioData(enWav(entier, cadence).buffer)).getChannelData(0)
}
