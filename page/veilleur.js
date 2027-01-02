// Le veilleur : il reçoit les alertes d'ECHOID même quand l'application est fermée, et il les montre. Le navigateur le garde dès que le patron a dit
// oui aux notifications (alertes.js). Il ne garde aucune page en mémoire : l'application qu'on ouvre est toujours la dernière.
const EXEMPLE = self.location.search.includes('exemple')
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()))
const fenetres = async () => (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((f) => f.url.startsWith(self.registration.scope))

self.addEventListener('push', (ev) => ev.waitUntil((async () => {
  let a; try { a = ev.data.json() } catch { a = { titre: 'ECHOID', texte: 'Il y a du nouveau.', etiquette: 'echoid' } }
  const ouvertes = await fenetres(); for (const f of ouvertes) f.postMessage({ alerte: true })
  // l'application est sous ses yeux : elle l'annonce elle-même, tout de suite
  if (!a.montrer && ouvertes.some((f) => f.visibilityState === 'visible')) return
  // (le même rendez-vous change : la nouvelle prend la place de l'ancienne, et sonne. La même alerte reçue deux fois : elle ne sonne pas deux fois.)
  const [avant] = await self.registration.getNotifications({ tag: a.etiquette })
  await self.registration.showNotification(a.titre, {
    body: a.texte, tag: a.etiquette, renotify: !!avant && avant.data.id !== a.id, icon: 'images/icone-192.png', badge: 'images/pastille-96.png', lang: 'fr',
    ...(a.le && Math.abs(Date.now() - a.le) < 864e5 && { timestamp: a.le }), data: { id: a.id, rendez_vous: a.rendez_vous, journal: a.journal },
  })
})()))

// On la touche : l'application vient devant, sur ce rendez-vous ou ce message.
self.addEventListener('notificationclick', (ev) => {
  ev.notification.close()
  ev.waitUntil((async () => {
    const d = ev.notification.data ?? {}, [f] = await fenetres()
    if (f) { const la = await f.focus().catch(() => f); return la.postMessage({ ouvrir: d }) }
    const q = new URLSearchParams(Object.entries(d).filter(([, v]) => v != null)); return self.clients.openWindow(`./?${EXEMPLE ? 'exemple&' : ''}alerte&${q}`)
  })())
})

// La page ne vient pas : mieux vaut le dire que montrer une page d'erreur. Sur l'ordinateur d'ECHOID, c'est qu'il est fermé ; ailleurs, qu'il n'y a pas internet.
const ABSENTE = self.location.hostname === 'localhost' ? 'ECHOID est fermé sur cet appareil.<br>Ouvrez-le avec son icône, puis touchez à nouveau l’alerte.' : 'Pas d’internet pour l’instant.<br>Vos rendez-vous sont bien gardés. Réessayez dans un moment.'
self.addEventListener('fetch', (ev) => {
  if (ev.request.mode !== 'navigate') return
  ev.respondWith(fetch(ev.request).catch(() => new Response(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ECHOID</title>
<body style="margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#000;color:#dfe8ff;font:400 19px/1.6 Inter,system-ui,sans-serif"><p>${ABSENTE}</p>`, { headers: { 'content-type': 'text/html; charset=utf-8' } })))
})
