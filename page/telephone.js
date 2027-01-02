// « ECHOID sur votre téléphone » : un carré à viser avec l'appareil photo. Dedans, un lien personnel tout neuf, que la porte vient de fabriquer.
// Il ne se montre qu'ici : il n'est ni écrit dans la page, ni gardé sur cet ordinateur.
import { demander } from './porte.js'
import { carre } from './qr.js'

const COTE = 6                                                // (px) un point du carré : un nombre entier, pour qu'il reste net
const dessin = (M) => { const n = M.length + 8; return `<svg viewBox="0 0 ${n} ${n}" width="${n * COTE}" height="${n * COTE}" shape-rendering="crispEdges" role="img" aria-label="Le carré à viser"><path d="${M.map((l, y) => l.map((v, x) => (v ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('')).join('')}"/></svg>` }

export async function montrer(dire) {
  const r = await demander('lien').catch((x) => ({ explication: x.message }))
  if (!r.ok) return r.explication && dire(r.explication, null, true)
  const d = Object.assign(document.createElement('dialog'), { id: 'telephone', innerHTML: `<h2 id="telephone-titre">ECHOID sur votre téléphone</h2>${dessin(carre(r.adresse))}
<p>Ouvrez l’appareil photo du téléphone, visez ce carré, puis touchez le lien qui apparaît.</p><p class="second" aria-live="polite">Il ouvre votre agenda : ne le montrez à personne d’autre.</p>
<div><button type="button" data-copier>Copier le lien</button><button type="button" data-fermer>Fermer</button></div>` })
  d.setAttribute('aria-labelledby', 'telephone-titre')
  const note = (texte) => { d.querySelector('.second').textContent = texte }
  d.querySelector('[data-copier]').onclick = () => navigator.clipboard.writeText(r.adresse).then(() => note('Le lien est copié. Envoyez-le à vous-même, puis ouvrez-le sur le téléphone.'), () => note('Ce navigateur ne veut pas copier. Visez le carré.'))
  d.querySelector('[data-fermer]').onclick = () => d.close()
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); document.activeElement.blur()
}
