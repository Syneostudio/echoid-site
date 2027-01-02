// la matière validée du film : 3 nappes et des voiles fins, à 5 niveaux de netteté
export async function matiere(gl, ici) {
  const lire = async (f) => createImageBitmap(await (await fetch(ici(f))).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), [a, b] = await Promise.all([lire('matiere-0.webp'), lire('matiere-1.webp')])
  const gris = (img, x, y, w, h, W, H) => { const c = new OffscreenCanvas(W, H), k = c.getContext('2d', { willReadFrequently: true }); k.imageSmoothingQuality = 'high'; k.drawImage(img, x, y, w, h, 0, 0, W, H); return k.getImageData(0, 0, W, H).data }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 5, gl.RGBA8, 3072, 768)
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  for (let n = 0, y = 0; n < 5; n++) { const w = 3072 >> n, h = 768 >> n, d = new Uint8Array(w * h * 4), l = n ? [0, 1, 2, 3].map((i) => gris(b, i * w, y, w, h, w, h)) : [0, 1, 2].map((i) => gris(a, 0, i * 768, 3072, 768, w, h)).concat([gris(b, 3 * 1536, 0, 1536, 384, w, h)]); for (let c = 0; c < 4; c++) for (let i = 0, s = l[c]; i < w * h; i++) d[i * 4 + c] = s[i * 4]; gl.texSubImage2D(gl.TEXTURE_2D, n, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); if (n) y += h }
  return t
}
