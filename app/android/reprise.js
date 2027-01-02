// Passer du navigateur à la vraie application (dossier ANDROID), sans rien retaper. Le lien personnel est gardé par ce navigateur : il le remet au
// téléphone, qui ne le donne qu'à ECHOID (« package »). Rien ne passe par internet. Son choix de notifications le suit, et ce navigateur ne sonnera plus en double.
const lire = (nom) => { try { return localStorage.getItem(nom) } catch { return null } }, parti = (oui) => { try { if (oui) localStorage.setItem('echoid-parti', '1'); else localStorage.removeItem('echoid-parti') } catch {} }, montrer = (nom) => { document.getElementById(nom).hidden = false }
const lien = lire('echoid-lien')
// (on revient ici quand l'application n'est pas installée : rien n'est parti)
if (!new URLSearchParams(location.search).has('reprendre')) { parti(false); montrer('installer') }
else if (!/^[A-Za-z0-9_-]{43}$/.test(lien ?? '')) { montrer('sans'); addEventListener('storage', (x) => { if (x.key === 'echoid-lien') location.reload() }) }          // (il vient d'arriver dans un autre onglet)
else {
  const a = await (await navigator.serviceWorker?.getRegistration('../').catch(() => null))?.pushManager.getSubscription().catch(() => null)
  const ancien = a && [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(a.endpoint)))].slice(0, 8).map((o) => o.toString(16).padStart(2, '0')).join('')          // (la même empreinte que dans alertes.js)
  const donner = Object.entries({ lien, alertes: a && lire('echoid-alertes'), ancien }).filter(([, v]) => v).map(([n, v]) => `S.${n}=${v};`).join('')
  document.getElementById('vers').href = `intent://ouvrir#Intent;scheme=echoid;package=fr.echoid.app;${donner}S.browser_fallback_url=${encodeURIComponent(new URL('./', location.href))};end`
  document.getElementById('vers').onclick = () => parti(true)          // (l'ancienne icône saura qu'elle est l'ancienne)
  montrer('ouvrir')
}
