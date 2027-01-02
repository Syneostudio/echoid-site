export function porte(laCle) {
                                                        
const octets = (...morceaux                                                  ) => {
  const l = morceaux.map((m) => typeof m === 'string' ? new TextEncoder().encode(m) : new Uint8Array(m               )), tout = new Uint8Array(l.reduce((s, m) => s + m.length, 0))
  l.reduce((ou, m) => (tout.set(m, ou), ou + m.length), 0)
  return tout
}
const enTexte = (o                          ) => btoa(String.fromCharCode(...octets(o))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
const enOctets = (t        ) => Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
async function signer(cle     , contenu         )                  {
  const corps = `${enTexte(octets('{"typ":"JWT","alg":"ES256"}'))}.${enTexte(octets(JSON.stringify(contenu)))}`
  const { kty, crv, x, y, d } = cle.privee
  const privee = await crypto.subtle.importKey('jwk', { kty, crv, x, y, d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  return `${corps}.${enTexte(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privee, octets(corps)))}`
}
async function chiffrer(texte        , appareil                                 )                      {
  const courbe = { name: 'ECDH', namedCurve: 'P-256' }, lui = enOctets(appareil.cle), sel = crypto.getRandomValues(new Uint8Array(16))
  const paire = await crypto.subtle.generateKey(courbe, true, ['deriveBits'])                 , moi = octets(await crypto.subtle.exportKey('raw', paire.publicKey))
  const commun = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', lui, courbe, false, []) }, paire.privateKey, 256)
  const tirer = async (de             , salt            , info            , n        ) =>
    await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }              , await crypto.subtle.importKey('raw', de, 'HKDF', false, ['deriveBits']), n * 8)
  const depart = await tirer(commun, enOctets(appareil.secret), octets('WebPush: info\0', lui, moi), 32)
  const cle = await crypto.subtle.importKey('raw', await tirer(depart, sel, octets('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt'])
  const cache = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: await tirer(depart, sel, octets('Content-Encoding: nonce\0'), 12) }, cle, octets(texte, [2]))
  return octets(sel, [0, 0, 16, 0, 65], moi, cache)
}
async function notifier(appareil         , message         )                    {
  const cle = await laCle('notifications')
  const jeton = await signer(cle, { aud: new URL(appareil.adresse).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://syneostudio.github.io/echoid-site/' })
  const reponse = await fetch(appareil.adresse, {
    method: 'POST',
    // (l'appareil est éteint : elle l'attend douze heures. Une plus récente sur le même rendez-vous prend sa place.)
    headers: { authorization: `vapid t=${jeton}, k=${cle.publique}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '43200', urgency: 'high', topic: String(message.etiquette) },
    body: await chiffrer(JSON.stringify(message), appareil                                   ),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null)
  await reponse?.body?.cancel()
  if (reponse?.ok) return { ok: true }
  if (reponse?.status === 404 || reponse?.status === 410) return { ok: false, perdu: true, raison: 'appareil_perdu', souci: "Cet appareil ne reçoit plus : son navigateur a oublié ECHOID. Rallumer les notifications dans l'application." }
  return { ok: false, raison: 'notification', statut: reponse?.status, souci: reponse ? `Le service de notification a répondu ${reponse.status}.` : 'Le service de notification ne répond pas.' }
}

return { notifier }
}
