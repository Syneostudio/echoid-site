// Un carré à viser avec l'appareil photo (un « QR code »), dessiné ici : le lien qu'il contient ne passe par aucun service.
// La norme ISO/IEC 18004, réduite à ce qu'il nous faut : un texte de 134 signes au plus, niveau de correction L, versions 1 à 6.
// Vérifié contre un autre programme, point par point : PATRON/outils/essais_qr.mjs.

// version : [mots de données par bloc, mots de correction par bloc, blocs]
const VERSIONS = [[19, 7, 1], [34, 10, 1], [55, 15, 1], [80, 20, 1], [108, 26, 1], [68, 18, 2]]

// Les calculs de la correction d'erreurs se font sur 256 nombres (le corps de Galois 2^8, avec 285).
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = (x << 1) ^ (x > 127 ? 285 : 0) }
const fois = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0)
function correction(mots, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const s = [...g, 0]; g.forEach((c, k) => { s[k + 1] ^= fois(c, EXP[i]) }); g = s }
  const r = [...mots, ...Array(n).fill(0)]; for (let i = 0; i < mots.length; i++) { const t = r[i]; if (t) g.forEach((c, k) => { r[i + k] ^= fois(c, t) }) }
  return r.slice(mots.length)
}

function enMots(texte, [d, c, blocs]) {
  const o = new TextEncoder().encode(texte), bits = [], mettre = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1) }, total = d * blocs
  mettre(4, 4); mettre(o.length, 8); o.forEach((x) => mettre(x, 8)); mettre(0, Math.min(4, total * 8 - bits.length)); while (bits.length % 8) bits.push(0)
  const mots = []; for (let i = 0; i < bits.length; i += 8) mots.push(parseInt(bits.slice(i, i + 8).join(''), 2))
  for (let i = 0; mots.length < total; i++) mots.push(i % 2 ? 17 : 236)
  // les blocs se mélangent : un mot de chacun à tour de rôle
  const B = Array.from({ length: blocs }, (_, b) => mots.slice(b * d, (b + 1) * d)), C = B.map((x) => correction(x, c)), meler = (L, n) => Array.from({ length: n }, (_, i) => L.map((x) => x[i])).flat()
  return [...meler(B, d), ...meler(C, c)]
}

const MASQUES = [(y, x) => (y + x) % 2, (y) => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + Math.floor(x / 3)) % 2, (y, x) => (y * x) % 2 + (y * x) % 3, (y, x) => ((y * x) % 2 + (y * x) % 3) % 2, (y, x) => ((y * x) % 3 + (y + x) % 2) % 2]

function dessiner(version, mots, masque) {
  const n = 17 + 4 * version, M = Array.from({ length: n }, () => Array(n).fill(null)), poser = (y, x, v) => { if (y >= 0 && x >= 0 && y < n && x < n) M[y][x] = v }
  for (const [Y, X] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) { const d = Math.max(Math.abs(y - 3), Math.abs(x - 3)); poser(Y + y, X + x, d !== 2 && d < 4) }
  if (version > 1) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) M[n - 7 + y][n - 7 + x] = Math.max(Math.abs(y), Math.abs(x)) !== 1
  for (let i = 8; i < n - 8; i++) M[6][i] = M[i][6] = i % 2 === 0
  // le niveau de correction et le masque, écrits deux fois
  let f = (8 | masque) << 10; for (let i = 14; i >= 10; i--) if ((f >> i) & 1) f ^= 1335 << (i - 10); f = (((8 | masque) << 10) | f) ^ 21522
  for (let i = 0; i < 15; i++) { const v = ((f >> i) & 1) === 1; M[i < 6 ? i : i < 8 ? i + 1 : n - 15 + i][8] = v; M[8][i < 8 ? n - 1 - i : i < 9 ? 7 : 14 - i] = v }
  M[n - 8][8] = true
  // les données montent et descendent, deux colonnes à la fois, de droite à gauche
  let k = 0; for (let X = n - 1, haut = true; X > 0; X -= 2, haut = !haut) { if (X === 6) X--; for (let i = 0; i < n; i++) for (const x of [X, X - 1]) { const y = haut ? n - 1 - i : i; if (M[y][x] === null) { const v = k < mots.length * 8 && (mots[k >> 3] >> (7 - (k & 7))) & 1; k++; M[y][x] = !!v !== (MASQUES[masque](y, x) === 0) } } }
  return M
}

// Le masque le plus facile à lire : ni grandes plages d'une seule couleur, ni faux coins, autant de clair que de sombre.
function peine(M) {
  const n = M.length, lignes = [...M, ...M.map((_, x) => M.map((l) => l[x]))].map((l) => l.map(Number).join('')); let p = 0, noirs = 0
  for (const l of lignes) { for (const s of l.match(/0{5,}|1{5,}/g) ?? []) p += s.length - 2; for (let i = 0; i <= n - 11; i++) if (['10111010000', '00001011101'].includes(l.substr(i, 11))) p += 40 }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { noirs += M[y][x]; if (y && x && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) p += 3 }
  return p + 10 * Math.floor(Math.abs(noirs / n / n - .5) * 20)
}

// -> les lignes du carré : vrai pour un point sombre
export function carre(texte, masque = null) {
  const long = new TextEncoder().encode(texte).length, v = VERSIONS.findIndex(([d, , b]) => long <= d * b - 2); if (v < 0) throw new Error('trop long pour un carré')
  const mots = enMots(texte, VERSIONS[v]); if (masque !== null) return dessiner(v + 1, mots, masque)
  return MASQUES.map((_, m) => dessiner(v + 1, mots, m)).map((M) => [peine(M), M]).reduce((a, b) => (b[0] < a[0] ? b : a))[1]
}
