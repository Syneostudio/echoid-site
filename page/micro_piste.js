// Le micro, morceau par morceau (vingt fois par seconde), tel qu'il est. Ce petit programme tourne à côté de la page : rien ne se perd quand l'écran bouge.
registerProcessor('micro', class extends AudioWorkletProcessor {
  bloc = new Float32Array(2400)
  n = 0
  process([entree]) {
    if (entree[0]) for (const x of entree[0]) { this.bloc[this.n++] = x; if (this.n === this.bloc.length) { this.port.postMessage(this.bloc); this.n = 0 } }
    return true
  }
})
