// Les petits outils de la carte graphique : un programme, une image à remplir, un dessin.
export function outils(gl) {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('pas de calcul en virgule flottante')
  gl.getExtension('EXT_float_blend'); gl.getExtension('OES_texture_float_linear')
  const HAUT = '#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }'
  // Tous les programmes se préparent en même temps, sans bloquer la page ; on ne vérifie qu'à la fin.
  const vite = gl.getExtension('KHR_parallel_shader_compile'), comp = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o }
  const lancer = (bas) => { const p = gl.createProgram(), o = [comp(gl.VERTEX_SHADER, HAUT), comp(gl.FRAGMENT_SHADER, bas)]; for (const x of o) gl.attachShader(p, x); gl.linkProgram(p); return { p, o, bas } }
  const finir = ({ p, o, bas }) => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const m = gl.getShaderInfoLog(o[1]) || gl.getProgramInfoLog(p) || '', l = +(m.match(/0:(\d+)/) ?? [0, 1])[1]; throw new Error(m + '\n' + bas.split('\n').slice(Math.max(0, l - 2), l + 1).join('\n').slice(0, 900)) }
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = [gl.getUniformLocation(p, a.name), a.type, a.size] } return { p, u }
  }
  const programmes = async (sources) => { const l = Object.entries(sources).map(([n, x]) => [n, lancer(x)]); if (vite) for (let i = 0; i < 1500 && l.some(([, x]) => !gl.getProgramParameter(x.p, vite.COMPLETION_STATUS_KHR)); i++) await new Promise((r) => setTimeout(r, 10)); return Object.fromEntries(l.map(([n, x]) => [n, finir(x)])) }
  // fin : 32 bits, pour additionner beaucoup d'essais ; niveaux : l'image et toutes ses versions de plus en plus floues
  const cible = (w, h, { fin = true, niveaux = false } = {}) => { const t = gl.createTexture(), n = niveaux ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, n, fin ? gl.RGBA32F : gl.RGBA16F, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, niveaux ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h } }
  const affiner = (c) => { gl.bindTexture(gl.TEXTURE_2D, c.t); gl.generateMipmap(gl.TEXTURE_2D) }
  const jeter = (c) => { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.f) }
  const vide = gl.createVertexArray()
  // pose : devant ce qui est là, selon sa transparence ; ajoute : on additionne à ce qui est déjà là ; bandes : en combien de morceaux ; zone : [bas, haut] en parts de l'image
  function dessine(P, c, valeurs, { ajoute = false, pose = false, bandes = 1, zone = [0, 1], cadre } = {}) {
    gl.useProgram(P.p); gl.bindVertexArray(vide); gl.bindFramebuffer(gl.FRAMEBUFFER, c?.f ?? null); const w = c?.w ?? gl.drawingBufferWidth, h = c?.h ?? gl.drawingBufferHeight; gl.viewport(0, 0, w, h)
    let n = 0
    for (const [nom, v] of Object.entries(valeurs)) { const e = P.u[nom]; if (!e) continue; const [l, t] = e
      if (t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, v.t ?? v); gl.uniform1i(l, n++) } else if (t === gl.FLOAT) gl.uniform1fv(l, [v].flat()); else if (t === gl.UNSIGNED_INT) gl.uniform1ui(l, v); else if (t === gl.INT) gl.uniform1i(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v.flat()); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v.flat()); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v.flat()) }
    if (ajoute || pose) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, pose ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE) } else gl.disable(gl.BLEND)
    const a = Math.floor(h * zone[0]), b = Math.ceil(h * zone[1]); gl.enable(gl.SCISSOR_TEST); if (cadre) { gl.scissor(...cadre); gl.drawArrays(gl.TRIANGLES, 0, 3) } else for (let i = 0; i < bandes; i++) { const y0 = a + Math.floor((b - a) * i / bandes), y1 = a + Math.floor((b - a) * (i + 1) / bandes); gl.scissor(0, y0, w, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3); if (bandes > 1) gl.flush() }
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND)
  }
  const effacer = (c) => { gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) }
  return { programmes, cible, affiner, jeter, dessine, effacer }
}
