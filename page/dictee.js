// Lui parler au lieu de lui écrire. C'est la dictée du navigateur qui écrit les mots : elle est gratuite et n'utilise aucun crédit.
// (le son part vers le service de dictée du navigateur, comme quand on dicte un message sur un téléphone. Dans la vraie application, c'est celui du téléphone : appareil.js)
import { MICRO_BLOQUE, appareil } from './appareil.js'
import { mesurer, son } from './ecouter.js'
import { oreille } from './espace/oreille.js'

const Dictee = () => globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition
export const possible = () => !!Dictee(), impossible = `La dictée ne marche pas ${appareil ? 'sur ce téléphone' : 'dans ce navigateur'} : écrivez-lui.`
const PANNES = {
  'not-allowed': appareil ? MICRO_BLOQUE : 'Le micro est bloqué pour cette page. Autorisez-le dans le navigateur.', 'service-not-allowed': 'La dictée est coupée dans ce navigateur. Écrivez-lui.', 'audio-capture': 'Aucun micro trouvé. Branchez-en un.',
  network: 'La dictée ne répond pas. Écrivez-lui.', 'language-not-supported': 'La dictée ne connaît pas le français ici. Écrivez-lui.', 'no-speech': 'Je n’ai rien entendu.', aborted: '',
}

// surMots(texte) : à chaque mot ; surFin(texte, souci, bloquee) : bloquee, il vaut mieux lui écrire ; surForce(0 à 1) : la voix, image par image, pour l'anneau
export function dicter({ surMots, surFin, surForce, auDoigt = false }) {
  const d = new (Dictee())(); let dit = '', souci = '', bloquee = false, fini = false, flux = null, elan = 0, avant = performance.now(), mesure = null, boucle = 0
  Object.assign(d, { lang: 'fr-FR', interimResults: true, continuous: false, maxAlternatives: 1 })
  const finir = () => { if (fini) return; fini = true; cancelAnimationFrame(boucle); flux?.getTracks().forEach((p) => p.stop()); surForce(0); surFin(dit, souci, bloquee) }
  d.onresult = (ev) => { const t = [...ev.results].map((r) => r[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); if (t !== dit) { dit = t; elan = 1; surMots(t) } }
  d.onspeechstart = () => { elan = Math.max(elan, .7) }
  d.onerror = (ev) => { souci = PANNES[ev.error] ?? 'La dictée s’est arrêtée. Réessayez.'; bloquee = !['no-speech', 'aborted'].includes(ev.error); if (dit && ev.error === 'no-speech') souci = '' }
  d.onend = finir
  // l'anneau suit la voix. Au téléphone, un seul programme à la fois tient le micro : là, il suit les mots qui arrivent
  if (!auDoigt) { son(); navigator.mediaDevices?.getUserMedia({ audio: true }).then((f) => { if (fini) return f.getTracks().forEach((p) => p.stop()); flux = f; mesure = mesurer(); son().createMediaStreamSource(f).connect(mesure.appareil) }).catch(() => {}) }
  const parle = oreille(), image = (t) => { boucle = requestAnimationFrame(image); const dt = Math.min(.05, Math.max(0, (t - avant) / 1000)); avant = t; elan *= Math.exp(-dt / .3); surForce(mesure ? parle(mesure.lire(), dt).force : .75 * elan) }
  boucle = requestAnimationFrame(image)
  try { d.start() } catch (erreur) { console.error(erreur); souci = 'La dictée ne démarre pas. Écrivez-lui.'; bloquee = true; finir() }
  return { arreter() { try { d.stop() } catch { finir() } setTimeout(finir, 1500) }, laisser() { dit = ''; souci = ''; try { d.abort() } catch { /* déjà arrêtée */ } finir() } }
}
