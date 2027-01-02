// Les signes de l'application, dessinés au trait. Toujours avec un mot à côté : on les reconnaît de loin, on les comprend de près.
const TRAITS = {
  jour: '<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M8 3v4M16 3v4M3.5 10.5h17"/>',
  salon: '<path d="M4.500 11.500v7A2 2 0 0 0 6.500 20.500h11a2 2 0 0 0 2-2v-7"/><path d="M5 3.500h14l2 5.200a3 3 0 0 1-6 .1 3 3 0 0 1-6 0 3 3 0 0 1-6-.1z"/><path d="M9.700 20.500v-5.200h4.600v5.200"/>',
  savoir: '<path d="M12 6.700C9.900 5.200 7.100 4.600 3.500 4.700v13.500c3.600-.1 6.400.5 8.500 2 2.100-1.500 4.900-2.100 8.500-2V4.700c-3.600-.1-6.400.5-8.500 2z"/><path d="M12 6.700v13.500"/>',
  voix: '<path d="M4 10.500v3M8 7.500v9M12 4.500v15M16 8v8M20 10.500v3"/>',
  appeler: '<path d="M6.600 3.700h2.500l1.700 4.200-2 1.600a12 12 0 0 0 5.700 5.700l1.600-2 4.200 1.700v2.500a2.300 2.300 0 0 1-2.500 2.300C10.600 19.100 4.900 13.400 4.300 6.200a2.300 2.300 0 0 1 2.300-2.500z"/>',
  plus: '<path d="M12 5.500v13M5.500 12h13"/>', moins: '<path d="M5.500 12h13"/>', fermer: '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>', fait: '<path d="M5 12.700l4.600 4.500L19 7.500"/>',
  deplacer: '<path d="M12 3.500v17M8 7.500l4-4 4 4M8 16.500l4 4 4-4"/>',
  note: '<path d="M4.300 19.700l1-4.300L16.100 4.600a1.900 1.900 0 0 1 2.700 0l.6.600a1.900 1.900 0 0 1 0 2.700L8.600 18.700z"/>',
  annuler: '<circle cx="12" cy="12" r="8.300"/><path d="M6.200 6.200l11.600 11.600"/>',
  relire: '<path d="M4 6.700A2.700 2.700 0 0 1 6.700 4h10.600A2.700 2.700 0 0 1 20 6.700v6.600a2.700 2.700 0 0 1-2.700 2.700H10l-4.300 3.800V16A2.700 2.700 0 0 1 4 13.300z"/>',
  ecouter: '<path d="M8.200 5.300v13.400L18.800 12z" fill="currentColor"/>', arreter: '<rect x="7" y="7" width="10" height="10" rx="1.500" fill="currentColor"/>',
  envoyer: '<path d="M12 19V5.500M6.300 11.200L12 5.500l5.700 5.700"/>', avant: '<path d="M14.500 5.500L8 12l6.500 6.500"/>', apres: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>',
  absent: '<path d="M19.500 14.300A8 8 0 0 1 9.700 4.500a8 8 0 1 0 9.800 9.800z"/>', rouvrir: '<path d="M5 12a7 7 0 1 0 2.300-5.200"/><path d="M4.700 4.500l2.500 2.500-2.500 2.300" />', retirer: '<path d="M5 7h14M9.500 7V4.800h5V7M7 7l.8 12.500h8.400L17 7"/>',
}
export function ico(nom) {
  const e = document.createElement('span')
  e.className = 'ico'; e.ariaHidden = 'true'
  e.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">${TRAITS[nom]}</svg>`
  return e
}
