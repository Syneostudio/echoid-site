// La façon d'écrire : les heures, les durées, les noms, les petits signes. (Un nom vient de quelqu'un d'autre : il est toujours rendu inoffensif avant d'être affiché.)
export const net = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/['`]/g, '’')
const AIR = { 1: .215, 7: .13 }, h_ = (a, b) => `<s style="margin:0 ${b ? (String(b)[0] === '1' ? .2 : .155) : 0}em 0 ${AIR[a.at(-1)] ?? .16}em">h</s>`
export const mots = (t) => t.replace(/(\d+)[ \u00a0]h[ \u00a0](\d\d)/g, (_, a, b) => a + h_(a, b) + b).replace(/(\d+)[ \u00a0]h(?![a-zé])/g, (_, a) => a + h_(a, '')).replace(/«[ \u00a0]?/g, '«<s></s>').replace(/[ \u00a0]?»/g, '<s></s>»')
const deux = (n) => String(n).padStart(2, '0'), decoupe = (m) => { const [a, b] = m.slice(-5).split(':'); return [String(Number(a)), Number(b) ? b : ''] }
// « 2026-12-23T16:45 » -> 16.75
export const enHeures = (m) => Number(m.slice(11, 13)) + Number(m.slice(14, 16)) / 60
export const heure = (m) => { const [a, b] = decoupe(m); return a + h_(a, b) + b }
// dans une colonne : les chiffres de gauche s'arrêtent sur le « h », ceux de droite en partent
export const aligne = (m) => { const [a, b] = decoupe(m); return `<span class="hr"><span class="hh">${a}</span><i>h</i>${b}</span>` }
export const geante = (m) => { const [a, b] = decoupe(m); return `${a}<i>h</i>${b}` }
export const ronde = (n) => `2000-01-01T${deux(Math.floor(n))}:${deux(Math.round(n % 1 * 60))}`
// « de Marie », « d’Emma », « d’Hugo »
export const deNom = (n) => (/^(?:[aàâeéèêëiîïoôöuûü]|h(?!a[mk])|y[^aeiou])/i.test(n) ? `d’${n}` : `de ${n}`)
export const majuscule = (t) => t[0].toUpperCase() + t.slice(1)
export const pluriel = (n, mot, plus = `${mot}s`) => `${n} ${n > 1 ? plus : mot}`
export const icone = (d, t = 18, v = 20, e = 1.45) => `<svg width="${t}" height="${t}" viewBox="0 0 ${v} ${v}" class="trait" style="width:calc(${t} * var(--p));height:calc(${t} * var(--p));stroke-width:${(e * v / t).toFixed(3)}">${d}</svg>`
export const SIGNES = {
  appeler: '<path d="M6.9 3.2 8.5 6.5 6.9 8.1c.9 2 2.900 4 5 5l1.600-1.600 3.300 1.600v2.700c0 .7-.6 1.200-1.300 1.100C9.200 16.300 3.700 10.800 3.100 4.500 3 3.800 3.500 3.200 4.200 3.200z"/>', bouger: '<path d="M3 10h14M13 6l4 4-4 4M7 6l-4 4 4 4"/>', croix: '<path d="M5.200 5.200l9.600 9.600M14.800 5.200l-9.600 9.600"/>', corriger: '<path d="M3.600 16.400l.85-3.600 8.950-8.950a1.580 1.580 0 0 1 2.250 0l.5.500a1.580 1.580 0 0 1 0 2.250L7.200 15.550z"/>',
  micro: '<rect x="7.2" y="2.500" width="5.600" height="9.500" rx="2.800"/><path d="M4.300 9.800a5.700 5.700 0 0 0 11.400 0M10 15.500v2.300"/>', plus: '<path d="M10 3.500v13M3.500 10h13"/>', moins: '<path d="M3.500 10h13"/>', menu: '<path d="M2.500 7h15M2.500 13h15"/>', suivant: '<path d="M4 1.500 8.500 6 4 10.500"/>', precedent: '<path d="M8 1.500 3.500 6 8 10.500"/>',
  fait: '<path d="M4 10.600l4 4L16 5.800"/>', envoyer: '<path d="M10 16V4.500M5 9.200l5-5 5 5"/>', relire: '<path d="M4 5.500h12M4 10h12M4 14.500h7"/>', ecouter: '<path d="M6.500 4.200v11.600L15.800 10z" fill="currentColor"/>', arreter: '<rect x="5.500" y="5.500" width="9" height="9" rx="1.500" fill="currentColor"/>',
  raccrocher: '<path d="M2.600 12.200c0-1.500 3.200-3.900 7.400-3.900s7.400 2.400 7.400 3.900c0 .9-.3 1.600-.9 1.800l-2.700.6c-.6.1-1.100-.3-1.200-.9l-.3-1.800a9.600 9.600 0 0 0-4.600 0l-.3 1.800c-.1.6-.6 1-1.200.9L3.500 14c-.6-.2-.9-.9-.9-1.800z"/>', retour: '<path d="M4.500 8.500h7.500a3.800 3.800 0 0 1 0 7.600H8M7.800 5 4.300 8.500 7.800 12"/>',
}
// un geste : son signe et son mot, côte à côte
export const geste = (signe, mot, t = 16.5, air = 9) => `<span class="geste" style="gap:calc(${air} * var(--p))">${icone(SIGNES[signe], t)}${mot}</span>`
// une phrase trop longue pour sa place : à peine plus petite d'abord, puis arrêtée entre deux mots (jamais « mariag… »)
const PETITS_MOTS = /^(le|la|les|l’|un|une|de|du|des|à|au|aux|et|ou|pour|sa|son|ses|en|sur|dans|qui|que|avec|par|chez|:|«|»|–|\d+)$/i
export function phraseQuiTient(texte, place, t, large, mini = .91) { const l = large(texte, t); if (l <= place) return [texte, t]; if (l * mini <= place) return [texte, t * place / l * .998]; const m = texte.split(' '); while (m.length > 1 && large(`${m.join(' ')}…`, t) > place) { m.pop(); while (m.length > 1 && PETITS_MOTS.test(m.at(-1))) m.pop() } return [`${m.join(' ').replace(/[,;:]$/, '')}…`, t] }
// un nom trop long pour sa place : d'abord « Camille R. », puis « Camille » (jamais « Cam… »)
export function nomCourt(nom, place, large) { if (large(nom) <= place) return nom; const m = nom.replace(/^Monsieur /, 'M. ').replace(/^Madame /, 'Mme '), p = m.split(' '); for (const x of [m, p.length > 1 && !/^(M\.|Mme)$/.test(p[0]) ? `${p[0]} ${p.at(-1)[0]}.` : m, /^(M\.|Mme)$/.test(p[0]) ? m : p[0]]) if (large(x) <= place) return x; return /^(M\.|Mme)$/.test(p[0]) ? m : p[0] }
