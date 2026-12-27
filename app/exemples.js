// Ce qu'on entend dans « Sa voix » : des exemples enregistrés une fois pour toutes avec la voix d'ECHOID au téléphone (dossier « voix »). Les écouter
// ne coûte rien, autant de fois qu'on veut. Pour en ajouter : outils/ranger_les_voix.mjs.
export const QUESTION = 'Bonjour, je voudrais prendre rendez-vous pour une coupe.'
export const PHRASES = {
  accueil: "Bonjour ! Ici l'assistant IA du salon. Je vous écoute.",
  // ses vraies réponses à cette question, une par façon de parler (24 décembre 2026)
  chaleureux: 'Bonjour ! Très bien, pour quel jour souhaitez-vous cette coupe ?',
  direct: 'Bonjour ! Quel jour souhaitez-vous ?',
  élégant: 'Bonjour ! Avec grand plaisir. Quel jour souhaiteriez-vous venir ?',
  complice: 'Bonjour ! Ça marche, tu veux venir quand ?',
}
export const ALLURES = ['posée', 'naturelle', 'vivante']
export const adresse = (voix, allure, phrase) => `voix/${`${voix}-${allure}-${phrase}`.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')}.mp3`
