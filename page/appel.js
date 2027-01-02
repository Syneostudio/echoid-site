// L'appel : la phrase secrète (porte.js), le micro, le module d'ElevenLabs, puis la conversation. Les clés restent chez Supabase.
import { MICRO_BLOQUE, appareil } from './appareil.js'
import { son, mesurer } from './ecouter.js'
import { joli } from './elements.js'
import { demander, Souci } from './porte.js'

// le module d'ElevenLabs pour les pages. Version fixée, contrôlée par le navigateur (integrity)
const MODULE = { src: 'https://cdn.jsdelivr.net/npm/@elevenlabs/client@1.44.1/dist/lib.iife.js', integrity: 'sha384-AUl/tAQmuVUoco9GkTXXh+GHROBZn/JRbMoomSQMh4rywV66LRAuHOm3BdWKqvsS', crossOrigin: 'anonymous' }
let chargement = null
export const preparer = () => chargement ??= window.ElevenLabsClient ? Promise.resolve(window.ElevenLabsClient) : new Promise((pret, rate) => {
  const e = Object.assign(document.createElement('script'), MODULE)
  e.onload = () => pret(window.ElevenLabsClient)
  e.onerror = () => { chargement = null; e.remove(); rate(new Souci('L’appel ne se charge pas. Vérifiez internet, puis rappelez.')) }
  document.head.append(e)
})

async function verifierLeMicro() {
  try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((piste) => piste.stop()) } catch (erreur) {
    throw new Souci({ NotAllowedError: appareil ? MICRO_BLOQUE : 'Le micro est bloqué pour cette page. Autorisez-le dans le navigateur, puis rappelez.', NotFoundError: 'Aucun micro trouvé. Branchez-en un, puis rappelez.', NotReadableError: 'Un autre programme occupe le micro. Fermez-le, puis rappelez.' }[erreur.name] ?? `Le micro ne répond pas (${erreur.name}).`)
  }
}
// ce qu'ElevenLabs reproche, quand il coupe : ses mots sont en anglais
const traduireLaCoupure = (cause) => /quota|credit/i.test(cause) ? 'Il n’y a plus assez de crédits pour appeler.' : /override/i.test(cause) ? 'La voix ou les mots que vous avez réglés ne sont pas encore permis : il reste une autorisation à donner.' : ''
// Les réglages du patron viennent de l'agenda, écrits comme pour le téléphone ; pour une page, le module attend d'autres noms.
const traduire = ({ tts, asr }) => ({ ...(tts && { tts: { voiceId: tts.voice_id } }), ...(asr && { asr }) })

// -> { raccrocher(), dite(), recue() }. ici() : on n'a pas changé d'avis entre-temps.
// Le micro d'abord : le temps de l'essai ne se compte pas pendant qu'on l'autorise. surEssai : ce temps, dès qu'il est mis de côté.
export async function appeler({ ici, surEssai, surDecroche, surParole, surGeste, surCoupure, surCorrection, surFin }) {
  await verifierLeMicro()
  const { Conversation } = await preparer()
  if (!ici()) return null
  const r = await demander(null)
  if (!r.ok) throw new Souci(r.explication)
  surEssai(r.essai)
  if (!ici()) return null
  const { dynamic_variables: informations, conversation_config_override: reglages } = r.ouverture
  let parle = false
  const appel = await Conversation.startSession({
    conversationToken: r.jeton, connectionType: 'webrtc', dynamicVariables: informations, ...(reglages && { overrides: traduire(reglages) }),
    onConnect: () => surDecroche(joli(informations.nom_du_salon)),
    onMessage: ({ message, source }) => surParole(source === 'user' ? 'personne' : 'echoid', message),
    onModeChange: ({ mode }) => { parle = mode === 'speaking' },
    // (on n'écoute que la demande, jamais « agent_tool_response » : avec ce signal, le module raccroche dès qu'ECHOID décide de raccrocher,
    // peut-être avant la fin de son « au revoir »)
    onAgentToolRequest: ({ tool_name: geste }) => surGeste(geste),
    onInterruption: surCoupure,
    onAgentResponseCorrection: ({ corrected_agent_response: dit }) => surCorrection(dit),
    onDisconnect(detail) {
      if (detail.reason === 'agent' && !detail.closeReason) return setTimeout(surFin, 1800, '')      // il a raccroché : ses derniers mots restent un instant
      const cause = `${detail.message ?? ''} ${detail.closeReason ?? ''}`.trim()
      if (cause) console.warn('Fin de l’appel :', cause)
      surFin(cause && (traduireLaCoupure(cause) || 'L’appel a été coupé. Vérifiez internet, puis rappelez.'))
    },
    onError: (message, detail) => console.warn('ElevenLabs :', message, detail),
  }).catch((erreur) => { throw new Souci(traduireLaCoupure(erreur.message) || 'ECHOID n’a pas décroché. Rappelez dans une minute.') })
  if (!ici()) { appel.endSession(); return null }
  // (sa propre voix, revenue par le micro, ne doit pas compter pour celle du client)
  return { raccrocher: () => appel.endSession(), dite: () => appel.getOutputByteFrequencyData(), recue: () => (parle ? null : appel.getInputByteFrequencyData()) }
}

// L'exemple : une conversation de la démonstration du salon. Ni micro, ni internet, ni crédit.
const E = 'echoid', P = 'personne', TOURS = [
  [0.06, 4.2, E, 'L’Atelier Coiffure, bonjour ! Ici l’assistant vocal du salon. Je vous écoute.'], [4.57, 7.11, P, 'Bonjour, il vous reste une place aujourd’hui pour une coupe ?'],
  [7.47, 12.08, E, 'Oui, nous avons encore une disponibilité à dix-sept heures trente. Est-ce que cet horaire vous conviendrait ?'], [12.37, 13.14, P, 'Oui, très bien.'], [13.4, 14.76, E, 'Parfait ! C’est à quel nom ?'],
]
let conversation = null
export async function jouerExemple({ surParole, surFin }) {
  const c = son()
  conversation ??= fetch(new URL('sons/exemple.mp3', import.meta.url)).then((r) => r.arrayBuffer()).then((t) => c.decodeAudioData(t)).catch((erreur) => { conversation = null; throw erreur })
  const lecture = c.createBufferSource()
  lecture.buffer = await conversation
  lecture.connect(c.destination)
  const debut = c.currentTime + 1.1                    // le temps que la lumière s'éveille
  const voix = Object.fromEntries([E, P].map((qui) => {
    const porte = c.createGain(), mesure = mesurer()
    porte.gain.value = 0
    for (const [de, a, q] of TOURS) if (q === qui) { porte.gain.setValueAtTime(1, debut + de - 0.05); porte.gain.setValueAtTime(0, debut + a + 0.12) }
    lecture.connect(porte).connect(mesure.appareil)
    return [qui, mesure]
  }))
  const rappels = TOURS.map(([de, a, qui, texte]) => setTimeout(() => surParole(qui, texte, texte.length / (a - de)), (debut + de - c.currentTime) * 1000))
  let fini = false
  const finir = () => { if (fini) return; fini = true; rappels.forEach(clearTimeout); lecture.onended = null; try { lecture.stop() } catch {} ; lecture.disconnect(); surFin('') }
  lecture.onended = () => setTimeout(finir, 1600)      // les dernières lumières traversent encore le disque
  lecture.start(debut)
  return { raccrocher: finir, dite: voix[E].lire, recue: voix[P].lire }
}
