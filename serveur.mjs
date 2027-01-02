// Le salon d'essai du téléphone imité : la page, des réponses toutes prêtes, et de vraies alertes envoyées par Google, comme la porte les envoie.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { porte } from './porte.js'

const paire = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), publique = Buffer.from(await crypto.subtle.exportKey('raw', paire.publicKey)).toString('base64url')
const cle = { publique, privee: await crypto.subtle.exportKey('jwk', paire.privateKey) }, { notifier } = porte(async () => cle)
const tout = JSON.parse(await readFile('exemple.json', 'utf8')), GENRES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg' }
export const vu = { demandes: [], appareils: new Map(), cle: publique }
const empreinte = async (a) => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(a))).subarray(0, 8).toString('hex')
// (quand Google refuse, ses mots à lui : la porte, elle, ne garde que l'essentiel)
let refus = ''; const appeler = globalThis.fetch; globalThis.fetch = async (...a) => { const r = await appeler(...a); refus = r.ok ? '' : `${r.status} ${(await r.clone().text()).replace(/\s+/g, ' ').slice(0, 240)}`; return r }
let numero = 100
// (un vieux téléphone imité garde un navigateur de 2019, trop vieux pour la page ; un vrai l'a mis à jour. Cette page-ci suffit pour essayer le programme.)
const SIMPLE = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><meta name=theme-color content="#000000"><body style="margin:60px 24px;background:#000;color:#fff;font:20px sans-serif"><p>La page simple</p><input id=phrase style="font-size:20px;position:fixed;bottom:60px"><script>window.recu=[];window.echoidAppareil=function(x){recu.push(x)};window.pret=1;window.EchoidAppareil&&EchoidAppareil.demander(JSON.stringify({geste:'prete'}))</script>`
export async function envoyer(appareil, plus = {}) { const id = ++numero, r = await notifier(appareil, { titre: `Essai ${id}`, texte: 'Une alerte d’essai.', etiquette: `message-${id}`, id, le: Date.now(), journal: 4, ...plus }); return { id, titre: `Essai ${id}`, ...r, refus } }
createServer(async (q, r) => {
  const json = (d) => r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(d)), chemin = new URL(q.url, 'http://x').pathname
  try {
    if (q.method === 'POST') {
      let t = ''; for await (const m of q) t += m; const { geste, donnees: d = {} } = chemin === '/exemple' ? JSON.parse(t) : {}; vu.demandes.push({ geste, d, quand: Date.now() })
      const reponse = (plus = {}) => ({ ...tout, appareils: [...vu.appareils.values()].map(({ nom, quoi, empreinte: e }) => ({ nom, quoi, empreinte: e })), ...plus })
      if (geste === 'cle_des_alertes') return json({ ok: true, cle: publique })
      if (geste === 'conversations') return json({ ok: true, conversations: [] })
      if (geste === 'en_ligne') return json({ ok: true, en_ligne: null })
      if (geste === 'appareil') { if (d.adresse) vu.appareils.set(await empreinte(d.adresse), { ...d, empreinte: await empreinte(d.adresse) }); else if (d.quoi) Object.assign(vu.appareils.get(d.empreinte) ?? {}, d); else vu.appareils.delete(d.empreinte); return json({ ok: true, tout: reponse(), neuf: !!d.adresse }) }
      return json(geste === 'tout' ? reponse() : { ok: true, tout: reponse() })
    }
    if (chemin === '/simple.html') return r.writeHead(200, { 'content-type': 'text/html' }).end(SIMPLE)
    const f = join('page', normalize(chemin.endsWith('/') ? `${chemin}index.html` : chemin)), contenu = await readFile(f); r.writeHead(200, { 'content-type': GENRES[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(contenu)
  } catch { r.writeHead(404).end() }
}).listen(Number(process.env.PORT ?? 4180))
