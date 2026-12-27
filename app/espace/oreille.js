// Des mesures du navigateur (de 100 à 8 000 Hz, de 0 à 255) à la force d'une voix, de 0 à 1.
// Le micro et la voix d'ECHOID n'ont pas le même niveau, et un salon n'est jamais silencieux : on se règle sur le bruit de fond et
// sur le plus fort entendu récemment. Chaque début de syllabe pousse un peu plus : on voit des mots, pas une nappe.
const SONS = 8

export function oreille() {
  const bornes = Array.from({ length: SONS + 1 }, (_, i) => Math.round((100 * 80 ** (i / SONS) - 100) / 7900 * 1023))
  const lent = new Float32Array(SONS)
  let fond = 0.3, pic = 0.62, fort = 0.08, sortie = 0
  return (mesures, dt) => {
    let tout = 0, elan = 0, ensemble = 0
    const bruts = []
    for (let b = 0; b < SONS; b++) {
      const de = bornes[b], a = Math.max(de + 1, bornes[b + 1])
      let somme = 0
      for (let i = de; i < a; i++) somme += mesures?.[i] ?? 0
      const x = somme / (a - de) / 255 + 0.12 * b / SONS             // (les aigus d'une voix sont toujours plus faibles)
      bruts.push(x); tout += x / SONS
    }
    fond = Math.max(0.12, Math.min(tout, fond + dt * 0.04))
    pic = Math.max(fond + 0.22, tout, pic - dt * 0.015)
    for (let b = 0; b < SONS; b++) {
      const x = Math.min(1, Math.max(0, (bruts[b] - fond - 0.06) / (pic - fond + 0.06)))
      elan += Math.max(0, x - lent[b]) / SONS
      lent[b] += (x - lent[b]) * (1 - Math.exp(-dt / 0.12))
      ensemble += x * x / SONS
    }
    fort = Math.max(0.08, elan, fort * Math.exp(-dt / 4))
    const force = Math.min(1, 0.72 * (elan / fort) ** 0.9 + 0.75 * ensemble)
    // (une syllabe monte en trois images, et redescend doucement : l'onde a un bord net, puis une traîne)
    sortie += (force - sortie) * (1 - Math.exp(-dt / (force > sortie ? 0.032 : 0.13)))
    return { force: sortie, sonne: tout > fond + 0.3 * (pic - fond) }
  }
}
