// Les essais de l'application sur un téléphone Android imité. Chaque étape dit ce qu'elle a vu ; aucune n'arrête les autres.
import { execFile, spawn } from 'node:child_process'
import { appendFileSync, writeFileSync } from 'node:fs'
import { promisify } from 'node:util'
import { envoyer as partir, vu } from './serveur.mjs'

// (ce téléphone n'a pas de carte graphique : la page est immobile, et le trou noir en photo. La vraie lumière vient à la fin, pour les photos.)
const A = 'fr.echoid.app', ICI = 'http://localhost:4180/?exemple&fige', T0 = Date.now(), pause = (ms) => new Promise((r) => setTimeout(r, ms)), programme = promisify(execFile)
const noter = (t) => { const l = t.replace(/^(\n?)/, `$1${String(Math.round((Date.now() - T0) / 1000)).padStart(4)} s  `); console.log(l); appendFileSync('resultats/rapport.txt', l + '\n') }
let souci = '', bons = 0, rates = 0, questions = 0
const adb = (a, o = {}) => programme('adb', a, { encoding: 'utf8', maxBuffer: 1e8, timeout: 45_000, ...o }).then((r) => r.stdout, (x) => { souci = x.killed ? 'trop long' : String(x.stderr || x.message).trim().split('\n').at(-1); return o.encoding ? null : x.stdout ?? '' }), sh = async (c) => (await adb(['shell', c])).trim()
const photo = async (nom) => { const d = await adb(['exec-out', 'screencap', '-p'], { encoding: 'buffer' }); if (d?.length > 1000) writeFileSync(`resultats/${nom}.png`, d); else noter(`      (pas de photo ${nom} : ${souci})`) }
const attendre = async (f, s, pas = 500) => { const fin = Date.now() + s * 1000; for (;;) { const r = await Promise.resolve().then(f).catch(() => null); if (r) return r; if (Date.now() > fin) return null; await pause(pas) } }
const voir = (quoi, oui, x = '') => { if (oui) bons++; else rates++; noter(`${oui ? 'oui  ' : 'RATÉ '} ${quoi}${x === '' ? '' : ` : ${typeof x === 'string' ? x : JSON.stringify(x)}`}`) }
const finir = (mot) => { noter(`\n${mot}${bons} réussis, ${rates} ratés`); process.exit(0) }, choisies = /s/.test(process.env.ESSAI ?? '') ? ['Sans Chrome'] : process.env.ETAPES?.split(',')          // (36sl : le même téléphone, sans Chrome)
async function etape(nom, f) {
  if (choisies && !choisies.some((c) => nom.includes(c))) return
  noter(`\n— ${nom}`); try { await f() } catch (x) { voir(nom, false, x.message); await photo(`rate_${nom.replace(/\W+/g, '_').slice(0, 30)}`) }
  if ((await adb(['get-state'])).trim() !== 'device') { noter(`      le téléphone ne répond plus : ${souci}`); await pause(15_000); if ((await adb(['get-state'])).trim() !== 'device') finir('LE TÉLÉPHONE IMITÉ S’EST ÉTEINT. ') }
}

// parler à la page : la même prise que les outils des développeurs
let prise = null, n = 0; const attente = new Map()
async function brancher(port = 9333, ou = async () => { const p = await sh(`pidof ${A}`); return p && `webview_devtools_remote_${p}` }, quelle = (x) => x.type === 'page') {
  prise?.close(); prise = null; decale = 0
  const l = await attendre(async () => { const o = await ou(); if (!o) return null; await adb(['forward', `tcp:${port}`, `localabstract:${o}`]); return (await (await fetch(`http://localhost:${port}/json/list`, { signal: AbortSignal.timeout(8000) })).json()).find(quelle) }, 90); if (!l) throw new Error('la page ne répond pas')
  prise = new WebSocket(l.webSocketDebuggerUrl); await new Promise((r, j) => { prise.onopen = r; prise.onerror = () => j(new Error('prise fermée')); setTimeout(() => j(new Error('prise muette')), 15_000) })
  prise.onmessage = ({ data }) => { const d = JSON.parse(data); attente.get(d.id)?.(d); attente.delete(d.id) }
}
const dire = (method, params = {}) => Promise.race([new Promise((r) => { attente.set(++n, r); prise.send(JSON.stringify({ id: n, method, params })) }), pause(45_000).then(() => ({ error: { message: 'la page ne répond plus' } }))])
// (E : comme si le patron venait de toucher l'écran ; E0 : sans y toucher, pour seulement regarder)
const E = async (expression, userGesture = true) => { const r = await dire('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture }); if (r.error || r.result.exceptionDetails) throw new Error(r.error?.message ?? r.result.exceptionDetails.exception?.description ?? 'erreur'); return r.result.result.value }
const E0 = (expression) => E(expression, false)
const prete = (s = 150) => attendre(() => E0('!!globalThis.pret'), s, 1000), mots = async () => (await E(`document.getElementById('mots').innerText`)).replace(/\s+/g, ' '), ecrit = async () => (await E(`document.getElementById('page').innerText`)).replace(/\s+/g, ' ')
// toucher pour de vrai, au milieu de ce qu'on voit
const existe = (choix, s = 12) => attendre(() => E0(`!!document.querySelector(${JSON.stringify(choix)})`), s)
let decale = 0                                                               // (dans Chrome, la page commence sous la barre de l'heure)
async function toucher(choix) { await existe(choix); const b = JSON.parse(await E0(`(() => { const e = document.querySelector(${JSON.stringify(choix)}); if (!e) return 'null'; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return JSON.stringify([(r.left + r.width / 2) * devicePixelRatio, (r.top + r.height / 2) * devicePixelRatio]) })()`)); if (!b) throw new Error(`introuvable : ${choix}`); await sh(`input tap ${Math.round(b[0])} ${Math.round(b[1]) + decale}`) }
// (ce téléphone est lent : un premier toucher peut se perdre pendant que l'écran se dessine)
const vosAlertes = async () => { for (let i = 0; i < 4; i++) { await E(`echoid.agir.ecran('salon'); 1`); await pause(1500); await toucher('#page [data-cle="alertes"]'); if (await existe('#page [data-cle="Une notification sur cet appareil-tout"]', 8)) return } }
// ce que montre le téléphone autour de la page : ses questions, ses notifications
const lisible = async () => { await sh('uiautomator dump /sdcard/u.xml'); return sh('cat /sdcard/u.xml') }, milieu = (m) => `input tap ${Math.round((+m[1] + +m[3]) / 2)} ${Math.round((+m[2] + +m[4]) / 2)}`, BORDS = 'bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"'
const repondre = (touche, s = 25) => attendre(async () => { const m = (await lisible()).match(new RegExp(`resource-id="[^"]*${touche}"[^>]*${BORDS}`)); if (!m) return null; await photo(`question_${++questions}`); await sh(milieu(m)); return true }, s), autoriser = (s) => repondre('permission_allow(?:_foreground_only)?_button', s)
const arrivee = async (titre, s = 60) => { const t0 = Date.now(), ok = await attendre(async () => (await sh('dumpsys notification --noredact')).includes(titre), s, 250); if (!ok) appendFileSync('resultats/google.txt', `\n===== ${titre}\n${await sh('dumpsys activity service com.google.android.gms/.gcm.GcmService')}`); return ok ? Date.now() - t0 : null }
const lancer = (plus = '', adresse = ICI) => sh(`am start -W -n ${A}/.Secours ${adresse ? `--es adresse '${adresse}'` : ''} ${plus}`), moi = () => [...vu.appareils.values()].filter((x) => /application/.test(x.nom)).at(-1), devant = async () => /fr\.echoid\.app/.test(await sh('dumpsys activity activities | grep -i ResumedActivity'))
const dormir = async () => { await sh('input keyevent 3'); await sh('dumpsys battery unplug'); await sh('input keyevent 223'); await sh('dumpsys deviceidle enable'); await sh('dumpsys deviceidle force-idle deep'); return sh('dumpsys deviceidle get deep') }, reveiller = async () => { await sh('dumpsys deviceidle unforce'); await sh('dumpsys battery reset'); await sh('input keyevent 224'); await sh('wm dismiss-keyguard') }
const google = async () => (await sh('dumpsys activity service com.google.android.gms/.gcm.GcmService')).split('\n').filter((l) => /connect/i.test(l)).slice(0, 4).map((l) => l.trim().slice(0, 110)).join(' | ')
// (ce téléphone vient de naître : Google met une minute ou deux à le connaître, et refuse son adresse en attendant)
// … et, pendant les autres essais, on regarde quand elle est acceptée
const suivre = async (qui, a) => { const t0 = Date.now(); let avant = null; for (let i = 0; i < 60; i++) { const r = await partir(a), dit = r.ok ? 'acceptée' : `refusée, ${r.refus}`; if (dit !== avant) noter(`      (${qui}, ${Math.round((Date.now() - t0) / 1000)} s après l'inscription : ${dit})`); avant = dit; if (r.ok) return noter(`      (${qui} : ${await arrivee(r.titre, 40) === null ? 'acceptée, mais pas montrée en 40 s' : `« ${r.titre} » montrée`})`); await pause(6000) } }
const envoyer = async (a) => { const t0 = Date.now(); for (let i = 1; ; i++) { const r = await partir(a); if (r.ok || i > 14) { noter(`      (${r.titre} : ${r.ok ? 'acceptée par Google' : `refusée, ${r.refus}`}, essai ${i}, ${Math.round((Date.now() - t0) / 1000)} s)`); return r } if (i === 1) noter(`      (${r.titre} : refusée, ${r.refus})`); await pause(12_000) } }
const lumiere = async (oui) => { await sh(oui ? 'rm -f /data/local/tmp/webview-command-line' : `echo '_ --disable-3d-apis' > /data/local/tmp/webview-command-line`); await sh(`am force-stop ${A}`) }

process.on('uncaughtException', (x) => { noter(`ERREUR ${x.stack}`); process.exit(1) })
if (!await attendre(async () => await sh('getprop sys.boot_completed') === '1', 240, 2000)) { noter(`le téléphone ne démarre pas : ${souci}`); process.exit(0) }
// (il redémarre à moitié pour passer en français : on attend qu'il réponde cinq fois de suite)
let calme = 0; await attendre(async () => { calme = await sh('getprop sys.boot_completed') === '1' && /package:/.test(await sh('pm path com.google.android.gms')) && /mResumedActivity|ResumedActivity/.test(await sh('dumpsys activity activities | grep -i ResumedActivity')) ? calme + 1 : 0; return calme >= 5 }, 200, 3000)
spawn('sh', ['-c', `adb logcat -v time '*:I' | grep --line-buffered -i -E 'gcm|c2dm|echoid|AndroidRuntime|fcm|Killing .*chrome|chrome.* has died|APP_NOTIFICATION_SETTINGS' | grep --line-buffered -v chromium > resultats/journal.txt`], { stdio: 'ignore' })
for (const r of ['global window_animation_scale 0', 'global transition_animation_scale 0', 'secure show_ime_with_hard_keyboard 1', 'global package_verifier_enable 0']) await sh(`settings put ${r}`)
await sh('wm size 540x1200'); await sh('wm density 210'); await pause(20_000); await sh('wm dismiss-keyguard'); await adb(['reverse', 'tcp:4180', 'tcp:4180'])
const SDK = +await sh('getprop ro.build.version.sdk'), version = async (p) => (await sh(`dumpsys package ${p} | grep versionName | head -1`)).split('=')[1]
noter(`Android ${await sh('getprop ro.build.version.release')} (${SDK}), WebView ${await version('com.google.android.webview')}, Google ${await version('com.google.android.gms')}, Chrome ${await version('com.android.chrome')}, dictée ${await version('com.google.android.tts')}`)
let pose = ''; for (let i = 0; i < 6 && !/Success/.test(pose); i++) { if (i) await pause(12_000); pose = await adb(['install', '-r', 'ECHOID-essai.apk'], { timeout: 120_000 }) } await adb(['reverse', 'tcp:4180', 'tcp:4180']); voir('elle s’installe', /Success/.test(pose), pose.trim().split('\n').at(-1) || souci); await lumiere(false)

// ——— Chrome montre la page, et l'application prévient (Accueil.java, Navigateur.java) ———
// (le faux téléphone ne peut pas vérifier que le site connaît l'application : on le dit à Chrome)
const drapeaux = (lumiere) => sh(`echo 'chrome --disable-fre --no-first-run --no-default-browser-check ${lumiere ? '' : '--disable-3d-apis '}--disable-digital-asset-link-verification-for-url="http://localhost:4180"' > /data/local/tmp/chrome-command-line`)
let derniere = ICI; const parChrome = async (adresse = ICI, lumiere = false) => { if (adresse !== derniere) await sh(`am force-stop ${A}`); derniere = adresse; await drapeaux(lumiere);          // (l'application d'essai ne lit son adresse qu'en s'ouvrant)
  await sh('am set-debug-app --persistent com.android.chrome'); await sh('am force-stop com.android.chrome'); return sh(`am start -W -n ${A}/.Ecran --es adresse '${adresse}' --es cle '${vu.cle}'`) }
const icone = () => sh(`am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -f 0x10200000 -n ${A}/.Ecran`), dansChrome = async () => { await brancher(9334, async () => 'chrome_devtools_remote', (x) => x.type === 'page' && /4180/.test(x.url)); decale = +((await sh('dumpsys window')).match(/(?:type=statusBars|ITYPE_STATUS_BAR)\b[^\n]*?frame=\[0,0\]\[\d+,(\d+)\]/)?.[1] ?? 0); if (!decale) noter('      (hauteur de la barre de l’heure inconnue)') }
const premier = async () => (await sh('dumpsys activity activities | grep -i ResumedActivity')).match(/u0 (\S+)/)?.[1] ?? 'rien', pile = async () => noter(`      pile : ${(await sh('dumpsys activity activities')).split('\n').filter((l) => /\* Hist|\* Task\{/.test(l) && /echoid|customtabs|Hist/i.test(l)).slice(0, 7).map((l) => l.trim().replace(/ActivityRecord\{\S+ |\* /g, '').slice(0, 110)).join(' < ')}`), ici = (x) => /customtabs/i.test(x), film = (nom, s = 20) => { const f = sh(`screenrecord --time-limit ${s} /sdcard/${nom}.mp4`); return async () => { await attendre(async () => await sh('pidof screenrecord') === '', s + 15); await f; await adb(['pull', `/sdcard/${nom}.mp4`, `resultats/${nom}.mp4`]) } }

// Android 10, 11 et 12 : le programme seul, avec une page toute simple
if (SDK < 33) {
  const P = 'http://localhost:4180/simple.html', etat = async () => JSON.parse(await E('EchoidAppareil.etat()')); let ancien = null
  await etape('ouvrir la page simple', async () => { await lancer('', P); await brancher(); voir('la page s’ouvre', !!await prete(60)); const x = await etat(); await photo('1_simple'); voir('il connaît ses marges, et les alertes sont permises', x.marges[0] > 10 && x.accord === 'granted', x) })
  await etape('recevoir', async () => {
    await E(`EchoidAppareil.demander(JSON.stringify({ geste: 'abonner', numero: 1, cle: '${vu.cle}' })); 1`); const r = JSON.parse(await attendre(() => E(`JSON.stringify(recu.filter(function (x) { return x.reponse })[0] || null)`).then((x) => x !== 'null' && x), 40) || '{}').reponse
    voir('Google donne une adresse à ce téléphone', !!r?.adresse, r?.adresse?.slice(0, 44) ?? r ?? 'rien'); if (r?.adresse) ancien = { ...r, nom: 'Un téléphone, avec l’application' }; noter(`      ${await google()}`)
  })
  await etape('une alerte, l’application derrière', async () => { await sh('input keyevent 3'); await pause(2500); const r = await envoyer(ancien), ms = await arrivee(r.titre); voir('elle sonne', ms !== null, `${ms} ms`); await sh('cmd statusbar expand-notifications'); await pause(2500); await photo('4_notification'); const m = (await lisible()).match(new RegExp(`text="${r.titre}"[^>]*${BORDS}`)); if (m) await sh(milieu(m)); await pause(4000); voir('touchée, elle ouvre l’application', await devant()); voir('… sur ce message', await E(`recu.some(function (x) { return x.ouvrir && x.ouvrir.journal === 4 })`)) })
  await etape('le téléphone dort', async () => { const x = await dormir(); await pause(20_000); const r = await envoyer(ancien), ms = await arrivee(r.titre, 90); voir(`endormi (${x}), elle sonne`, ms !== null, `${ms} ms`); await reveiller() })
  await etape('le téléphone dort, et l’application est fermée', async () => { await sh('input keyevent 3'); await pause(3000); await sh(`am kill ${A}`); await pause(1500); const ferme = await sh(`pidof ${A}`) === ''; await sh(`am set-standby-bucket ${A} rare`); const x = await dormir(); await pause(20_000); const r = await envoyer(ancien), ms = await arrivee(r.titre, 90); voir(`fermée (${ferme}), peu utilisée (${await sh(`am get-standby-bucket ${A}`)}), endormi (${x}), elle sonne`, ms !== null, `${ms} ms`); await reveiller() })
  await etape('le clavier et la touche retour', async () => { await lancer('', P); await attendre(devant, 15); await brancher(); await prete(60); const avant = await etat(); voir('sans clavier, il connaît la barre du bas', avant.clavier === 0 && avant.marges[1] > 10, avant.marges); await toucher('#phrase'); await pause(3000); await photo('7_clavier'); const x = await etat(); voir('il connaît la hauteur du clavier, et la barre garde la sienne', x.clavier > 100 && x.marges[1] === avant.marges[1], [x.clavier, x.marges]); await sh('input keyevent 4'); await pause(1500); voir('« retour » le referme', (await etat()).clavier === 0); await sh('input keyevent 4'); await pause(1500); voir('… puis sort de l’application, sans la fermer', !await devant() && await sh(`pidof ${A}`) !== '') })
  await etape('la dictée', async () => { await lancer('', P); await brancher(); await prete(60); await E(`recu = []; EchoidAppareil.demander(JSON.stringify({ geste: 'dicter', langue: 'fr-FR' })); 1`); await autoriser(12); await attendre(() => E('recu.some(function (x) { return x.dictee && x.dictee.fin })'), 30); noter(`      ${await E('JSON.stringify(recu)')}`) })
  await etape('un afficheur trop vieux', async () => { await sh(`am force-stop ${A}`); await lancer('', ''); await brancher(); await pause(3000); await photo('18_trop_vieux'); const x = await E('document.body.innerText'); voir('elle le dit, avec la touche', /mise à jour/.test(x) && /Google Play/.test(x), x.replace(/\s+/g, ' ')) })
  await etape('Chrome montre la page simple', async () => {
    const voici = `JSON.stringify({ venu: document.referrer, marque: window.marque, ...JSON.parse(atob(location.hash.slice(10).replace(/-/g, '+').replace(/_/g, '/'))) })`, lu = async () => { const x = JSON.parse(await E(voici)); return { ...x, adresse: x.adresse?.slice(0, 40), cle: x.cle?.length, secret: x.secret?.length, pour: x.pour?.length } }
    await sh(`pm clear ${A}`); await parChrome(P, true); await dansChrome(); await prete(60); await pause(2500); await photo('50_ouverte'); let x = await lu(); for (let i = 0; i < 6 && !x.adresse; i++) { noter('      (Google ne connaît pas encore ce téléphone tout neuf)'); await pause(15_000); await parChrome(P, true); await dansChrome(); await prete(60); await pause(1500); x = await lu() } voir('elle vient de l’application, avec l’adresse de Google', x.venu.startsWith('android-app://fr.echoid.app') && x.accord === 'granted' && !!x.adresse, x); const d = JSON.parse(await E(`JSON.stringify(JSON.parse(atob(location.hash.slice(10).replace(/-/g, '+').replace(/_/g, '/'))))`)), a = { ...d, nom: 'Un téléphone, avec l’application' }; await E('window.marque = 1')
    await sh('input keyevent 3'); await pause(2500); const r = await envoyer(a), ms = await arrivee(r.titre); voir('ECHOID derrière, elle sonne', ms !== null, `${ms} ms`); await sh('cmd statusbar expand-notifications'); await pause(2500); await photo('54_volet'); const m = (await lisible()).match(new RegExp(`text="${r.titre}"[^>]*${BORDS}`)); if (m) await sh(milieu(m)); await pause(5000); await photo('55_touchee'); x = await lu(); voir('touchée, la même page revient, avec l’alerte, sans se recharger', x.marque === 1 && x.alerte?.journal === 4, x); noter(`      ${await sh('dumpsys activity activities | grep -i ResumedActivity')}`)
    await sh('input keyevent 4'); await pause(1500); await sh('input keyevent 4'); await pause(2500); voir('« retour » quitte ECHOID', !/echoid|customtabs/i.test(await sh('dumpsys activity activities | grep -i ResumedActivity')))
  })
  if (choisies?.includes('vrai chemin')) await etape('le vrai chemin, depuis le site', vraiChemin)
  finir('')
}

const DIT = `import('./appareil.js').then(({ relais: r, appareil }) => JSON.stringify({ venu: document.referrer, adresse: location.href, plein: matchMedia('(display-mode: standalone)').matches, ecran: [innerWidth, innerHeight, devicePixelRatio, screen.height], pont: !!appareil, accord: r?.accord, ou: r?.adresse?.slice(0, 40), longueurs: [r?.cle?.length, r?.secret?.length, r?.pour?.length], tablette: r?.tablette, lien: r?.lien?.length }))`
// (« En cours d'exécution dans Chrome » : une règle de Google. Il revient tant qu'on n'a pas touché « OK ».)
const motDeChrome = async (fermer) => { const x = await lisible(); if (!/En cours d.ex/.test(x)) return false; if (fermer) { const m = x.match(new RegExp(`text="OK"[^>]*${BORDS}`)); if (m) await sh(milieu(m)); await pause(1500); await photo('50_ok') } return true }
const toucherLAlerte = async (titre) => { await sh('cmd statusbar expand-notifications'); await pause(2500); await photo(`volet_${titre.replace(/\W/g, '')}`); const m = (await lisible()).match(new RegExp(`text="${titre}"[^>]*${BORDS}`)); if (m) await sh(milieu(m)); else noter('      (pas trouvée dans le volet)'); return !!m }
if (SDK >= 33) {
  await etape('Chrome montre : la 1.0 devient la 1.1', async () => {
    await sh(`pm uninstall ${A}`); noter(`      ${(await adb(['install', 'ECHOID-essai-1.0.apk'], { timeout: 120_000 })).trim().split('\n').at(-1)}`); await sh(`am start -W -n ${A}/.Ecran --es adresse '${ICI}'`); await brancher(); await prete(); await E(`localStorage.setItem('echoid-lien', 'B'.repeat(43)); 1`); await vosAlertes()
    const choisir = () => toucher('#page [data-cle="Une notification sur cet appareil-essentiel"]'); await choisir(); await autoriser(); let a = await attendre(moi, 25); for (let i = 0; i < 6 && !a; i++) { await pause(12_000); await choisir(); a = await attendre(moi, 14) } voir('la 1.0 reçoit les alertes', !!a); await pause(2000)
    const r = await adb(['install', '-r', 'ECHOID-essai.apk'], { timeout: 120_000 }); voir('la 1.1 prend sa place', /Success/.test(r), r.trim().split('\n').at(-1)); const icones = await sh('cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER'); voir('… et l’icône posée sur l’écran d’accueil reste bonne', new RegExp(`${A}/\\S*Ecran`).test(icones), icones.split('\n').filter((l) => l.includes('echoid')).join()); await parChrome(); await dansChrome(); voir('Chrome montre la page', !!await prete()); const x = JSON.parse(await E(DIT)); noter(`      ${JSON.stringify(x)}`); await pile()
    voir('même adresse chez Google, accord gardé, lien rendu', !!a && await E(`import('./appareil.js').then((m) => m.relais.adresse)`) === a.adresse && x.accord === 'granted' && x.lien === 43)
  })
  await etape('Chrome montre : la première fois', async () => {
    await sh(`pm clear ${A}`); await sh('pm clear com.android.chrome'); vu.appareils.clear(); const fini = film('ouverture', 30); await parChrome(); voir('le téléphone demande l’accord', !!await autoriser()); await dansChrome(); voir('la page s’ouvre', !!await prete()); await pause(3500); await photo('50_ouverte')
    const mot = await motDeChrome(true); if (!mot) noter('      (un Chrome plus ancien ne l’écrit pas en bas)'); voir('le mot de Chrome, en bas, se ferme avec « OK »', !mot || !await motDeChrome()); const x = JSON.parse(await E(DIT)); noter(`      ${JSON.stringify(x)}`); voir('elle vient de l’application, et l’adresse est propre', x.venu.startsWith('android-app://fr.echoid.app') && !x.adresse.includes('#')); voir('elle sait que les alertes sont permises', x.accord === 'granted' && !x.pont); noter(`      ${await premier()}`); await pile(); await fini()
  })
  await etape('Chrome montre : vos alertes', async () => {
    await dansChrome(); await vosAlertes(); await photo('51_vos_alertes'); const choisir = () => toucher('#page [data-cle="Une notification sur cet appareil-tout"]'); await choisir(); let a = await attendre(moi, 25); for (let i = 0; i < 6 && !a; i++) { noter(`      (pas encore : ${(await E(`echoid.e.avis?.texte ?? ''`)).slice(0, 90)})`); await pause(12_000); await dansChrome(); await vosAlertes(); await choisir(); a = await attendre(moi, 14) }
    voir('ce téléphone est noté', a?.quoi === 'tout', a && [a.nom, a.quoi, a.adresse.slice(0, 40), a.cle.length, a.secret.length]); await pause(1500); await photo('52_choisi'); await E(`echoid.agir.ecran('agenda'); globalThis.marque = 1`)
  })
  await etape('Chrome montre : une alerte sous ses yeux', async () => {
    const r = await envoyer(moi()), ms = await arrivee(r.titre); voir('elle sonne', ms !== null, `${ms} ms`); await pause(800); await photo('53_sous_ses_yeux'); const t0 = Date.now(), rangee = await attendre(async () => !(await sh('dumpsys notification --noredact')).includes(r.titre), 30); voir('… puis se range toute seule', !!rangee, `${Date.now() - t0} ms`)
  })
  await etape('Chrome montre : une alerte, ECHOID derrière', async () => {
    await sh('input keyevent 3'); await pause(2500); const r = await envoyer(moi()), ms = await arrivee(r.titre); voir('elle sonne', ms !== null, `${ms} ms`); await toucherLAlerte(r.titre); await pause(5000); await photo('54_touchee'); const la = await premier(); voir('touchée, ECHOID revient', ici(la), la); await pile(); await dansChrome(); voir('… sans se recharger', await E('globalThis.marque') === 1); voir('… sur ce message', /Client|message/i.test(await mots()), (await mots()).slice(0, 120))
  })
  await etape('Chrome montre : le téléphone dort', async () => { const x = await dormir(); await pause(20_000); const r = await envoyer(moi()), ms = await arrivee(r.titre, 90); voir(`endormi (${x}), elle sonne`, ms !== null, `${ms} ms`); await reveiller(); await pause(1500) })
  await etape('Chrome montre : tout est fermé', async () => {
    await sh('input keyevent 3'); await pause(1500); await sh('am force-stop com.android.chrome'); await sh(`am kill ${A}`); await pause(1500); const r = await envoyer(moi()), ms = await arrivee(r.titre); voir('elle sonne', ms !== null, `${ms} ms`); const fini = film('alerte', 16); await toucherLAlerte(r.titre); await pause(6000); await dansChrome(); await prete(60); await pause(3000); await photo('55_touchee_fermee'); voir('touchée, elle ouvre ECHOID sur ce message', ici(await premier()) && /Client|message/i.test(await mots()), (await mots()).slice(0, 120)); await pile(); await fini()
    if (await motDeChrome(true)) { noter('      (l’appui sur « OK » était arrivé trop tard : on le retouche)'); await sh('input keyevent 3'); await sh('am force-stop com.android.chrome'); await icone(); await pause(6000); await dansChrome(); await prete(60); await pause(2500) } voir('… et, « OK » touché, le mot de Chrome ne revient pas', !await motDeChrome());
  })
  await etape('Chrome montre : la touche retour', async () => {
    // (la page vivante, touchée du doigt et jamais par un geste inventé : Chrome compte les vrais. Sans les petits mouvements, parce que ce téléphone n'a pas de carte graphique)
    const estSur = (ecran) => attendre(() => E0(`echoid.e.ici === '${ecran}'`), 12), retour = async () => { await sh('input keyevent 4'); await pause(1500) }
    await sh('settings put global animator_duration_scale 0'); await sh('input keyevent 3'); await parChrome(ICI.replace('&fige', '')); await dansChrome(); await prete(); await pause(3000)
    await toucher('button[data-cle="menu"]'); await pause(1500); await toucher('button[data-cle="menu-salon"]'); voir('le doigt ouvre « Mon salon »', !!await estSur('salon')); await pause(2000); await toucher('#page [data-cle="alertes"]'); await pause(2500); voir('… puis un réglage', !!await E0('!!history.state?.fiche'))
    await retour(); voir('« retour » ferme le réglage', !!await estSur('salon') && !await E0('!!history.state?.fiche') && ici(await premier()), await premier()); await retour(); voir('… puis ramène à l’agenda', !!await estSur('agenda') && ici(await premier()), await premier())
    await retour(); await pause(2000); const la = await premier(); voir('… puis quitte ECHOID', !/echoid|customtabs/i.test(la), la); await icone(); await pause(6000); await dansChrome(); voir('l’icône le rouvre', !!await prete(60) && ici(await premier())); await pile()
  })
  await etape('Chrome montre : Chrome se met à jour, puis notre programme s’arrête', async () => {
    await sh('input keyevent 3'); await pause(1000); await sh('am force-stop com.android.chrome'); await pause(1500); await pile(); await icone(); await pause(6000); await dansChrome(); voir('l’icône rouvre ECHOID du premier coup', !!await prete(60) && ici(await premier()), await premier())
    await sh(`su 0 kill -9 ${await sh(`pidof ${A}`)}`); await pause(2000); voir('notre programme arrêté, la page reste', ici(await premier()), await premier()); const r = await envoyer(moi()), ms = await arrivee(r.titre); voir('… et une alerte sonne quand même', ms !== null, `${ms} ms`); await sh('input keyevent 4'); await pause(3500); const la = await premier(); voir('« retour » quitte ECHOID, sans le rouvrir', !/echoid|customtabs/i.test(la), la)
  })
  await etape('Chrome montre : il refuse d’abord, puis il choisit', async () => {
    await sh('settings put global animator_duration_scale 1'); await sh(`pm clear ${A}`); vu.appareils.clear(); await parChrome(); voir('il refuse', !!await repondre('permission_deny_button')); await dansChrome(); await prete(); await vosAlertes(); await photo('56_refuse'); voir('les choix restent là', !/bloquées/.test(await ecrit())); await E0('window.marque = 7'); await toucher('#page [data-cle="Une notification sur cet appareil-tout"]'); const redemande = !!await autoriser(20); voir('il choisit : le téléphone redemande', redemande); if (!redemande) { noter(`      la page dit : ${(await ecrit()).slice(0, 260)}`); noter(`      ${(await sh('logcat -d -t 400 | grep -E "START u0|ExternalNav|cr_Url"')).split('\n').slice(-5).map((l) => l.slice(0, 230)).join(' || ')}`); await photo('56_rate') } let a = await attendre(moi, 25); for (let i = 0; i < 5 && !a; i++) { noter(`      (pas encore : ${(await E(`echoid.e.avis?.texte ?? ''`)).slice(0, 90)})`); await pause(10_000); await toucher('#page [data-cle="Une notification sur cet appareil-tout"]'); a = await attendre(moi, 14) } voir('… et il sera prévenu', a?.quoi === 'tout' && ici(await premier()), await premier()); voir('… et la page n’a pas bougé', await E0(`window.marque === 7 && echoid.e.ici === 'salon' && !!history.state?.fiche`), await E0(`[window.marque, echoid.e.ici, JSON.stringify(history.state)].join()`))
  })
  await etape('Chrome montre : bloquées dans les réglages', async () => {
    await sh(`pm revoke ${A} android.permission.POST_NOTIFICATIONS`); await sh(`pm set-permission-flags ${A} android.permission.POST_NOTIFICATIONS user-set user-fixed`); await pause(1500); await parChrome(); await dansChrome(); await prete(); await E(`echoid.agir.ecran('salon'); 1`); await pause(2000); await toucher('#page [data-cle="alertes"]'); await pause(2500); await photo('57_bloquees'); const b = await ecrit(); voir('la page le sait, et propose la touche', /bloquées/.test(b) && /Les permettre/.test(b), b.slice(0, 200)); await toucher('#page [data-cle="installer"]'); await pause(4000); await photo('58_reglages'); const la = await premier(); voir('la touche ouvre le réglage d’ECHOID', /settings/i.test(la), la)
    await sh(`pm grant ${A} android.permission.POST_NOTIFICATIONS`); await pause(1000); await sh('input keyevent 4'); await pause(5000); await dansChrome(); const x = JSON.parse(await E(DIT)); voir('permises, la page le sait au retour', x.accord === 'granted' && ici(await premier()), x.accord); await photo('59_permises')
  })
  await etape('Chrome montre : arriver d’un autre navigateur', async () => {
    await sh(`pm clear ${A}`); await drapeaux(false); await sh('am force-stop com.android.chrome'); vu.appareils.clear(); vu.appareils.set('0123456789abcdef', { nom: 'Un téléphone, avec Samsung Internet', quoi: 'tout', empreinte: '0123456789abcdef' })
    await sh(`am start -W -a android.intent.action.VIEW -d echoid://ouvrir -p ${A} --es adresse '${ICI}' --es cle '${vu.cle}' --es lien ${'A'.repeat(43)} --es alertes tout --es ancien 0123456789abcdef`); await autoriser(40); await dansChrome(); await prete(); const x = JSON.parse(await E(DIT)); voir('il passe son lien', x.lien === 43, x.adresse); await attendre(() => vu.appareils.size === 1 && moi()?.quoi === 'tout', 40); await photo('59_venu'); voir('l’application prévient, et l’ancien navigateur ne sonne plus', vu.appareils.size === 1 && moi()?.quoi === 'tout', [...vu.appareils.values()].map((d) => [d.nom, d.quoi]))
  })
  await etape('Chrome montre : sans internet', async () => {
    await sh(`am force-stop ${A}`); await sh('am force-stop com.android.chrome'); await sh('svc wifi disable'); await sh('svc data disable'); await pause(4000); await icone(); await pause(4000); await photo('60_sans_internet'); voir('elle le dit', /Pas d’internet/.test(await lisible())); await sh('svc wifi enable'); await sh('svc data enable'); voir('ECHOID s’ouvre dès qu’il revient', !!await attendre(async () => ici(await premier()), 60)); await dansChrome(); await prete(60); await pause(2000); await photo('61_revenu')
  })
  // (chaque ouverture est filmée : aucune image ne doit être blanche. Les films se mesurent ensuite avec blanc.mjs)
  await etape('Chrome montre : six ouvertures, sans une image blanche', async () => {
    if (SDK >= 33) await sh(`pm grant ${A} android.permission.POST_NOTIFICATIONS`); await sh('settings put global animator_duration_scale 1'); await sh('settings put global window_animation_scale 0'); await sh('settings put global transition_animation_scale 0')
    await parChrome(); await pause(6000); await dansChrome(); await prete()
    for (let k = 1; k <= 6; k++) { await sh('input keyevent 3'); await sh('am force-stop com.android.chrome'); if (k % 2) await sh(`am kill ${A}`); await pause(1500); const fini = film(`blanc${k}`, 14); await pause(900); await icone(); await pause(9000); await dansChrome(); const d = JSON.parse(await E0(`JSON.stringify({ prete: !!globalThis.pret, noir: performance.getEntriesByType('paint').map((x) => Math.round(x.startTime)), chargee: Math.round(performance.getEntriesByType('navigation')[0].loadEventStart), cadre: document.querySelectorAll('iframe').length, lumiere: document.querySelector('#lumiere')?.width })`)); noter(`      ${k} : ${JSON.stringify(d)}`); await fini() }
  })
  await etape('Chrome montre : la vraie lumière', async () => {
    await sh('wm size reset'); await sh('wm density reset'); await pause(3000); await parChrome(ICI, true); await dansChrome(); voir('la page s’ouvre', !!await prete(240)); await pause(25_000); await photo('62_lumiere'); noter(`      ${await E(`JSON.stringify({ ecran: [innerWidth, innerHeight, devicePixelRatio], lumiere: [...document.querySelectorAll('canvas')].map((c) => [c.width, c.height]) })`)}`); await sh('wm size 540x1200'); await sh('wm density 210')
  })
}

// ——— Sans Chrome : l'application tient la page elle-même (Secours.java) ———
if (!choisies || choisies.some((c) => 'Sans Chrome'.includes(c) || c.includes('Sans Chrome'))) { await sh(`pm clear ${A}`); vu.appareils.clear(); await sh('pm disable-user --user 0 com.android.chrome') }
await etape('Sans Chrome : l’icône', async () => { await sh(`am start -W -n ${A}/.Ecran --es adresse '${ICI}' --es cle '${vu.cle}'`); await brancher(); voir('l’application affiche la page elle-même', !!await prete() && /Secours/.test(await premier()), await premier()); await pile() })
await etape('Sans Chrome : ouvrir', async () => {
  await lancer(); await brancher(); voir('la page s’ouvre', !!await prete()); await pause(3000); await photo('1_agenda')
  noter(`      ${await E(`JSON.stringify({ navigateur: navigator.userAgent, ecran: [innerWidth, innerHeight, devicePixelRatio], carteGraphique: !!document.createElement('canvas').getContext('webgl2'), ecranAllume: 'wakeLock' in navigator, notifications: 'Notification' in window, appareil: JSON.parse(EchoidAppareil.etat()) })`)}`)
})
await etape('Sans Chrome : recevoir les alertes', async () => {
  await vosAlertes(); await photo('2_vos_alertes')
  const choisir = () => toucher('#page [data-cle="Une notification sur cet appareil-essentiel"]'); await choisir(); if (SDK >= 33) voir('le téléphone demande l’accord', !!await autoriser())
  let a = await attendre(moi, 25)
  // (un téléphone tout neuf met une minute à se présenter chez Google : on réessaie, comme le ferait le patron)
  for (let i = 0; i < 6 && !a; i++) { noter(`      (pas encore : ${(await E(`echoid.e.avis?.texte ?? ''`)).slice(0, 90)})`); await pause(12_000); await choisir(); a = await attendre(moi, 14) }
  voir('Google donne une adresse à ce téléphone', !!a, a && { debut: a.adresse.slice(0, 40), nom: a.nom, quoi: a.quoi, longueurs: [a.cle.length, a.secret.length] }); await pause(1500); await photo('3_choisi'); noter(`      ${await google()}`); if (!a) return
  const encore = await E(`import('./appareil.js').then((m) => m.appareil.demander('abonner', { cle: '${vu.cle}' })).then((r) => r.adresse ?? r.souci)`); voir('redemandée, la même adresse', encore === a.adresse, `${encore.slice(36, 50)}… et ${a.adresse.slice(36, 50)}…`); suivre('l’application', a)
})
await etape('Sans Chrome : une alerte illisible', async () => {
  await sh('input keyevent 3'); await pause(1500); await sh(`am kill ${A}`); await sh('su 0 am broadcast -a com.google.android.c2dm.intent.RECEIVE -p fr.echoid.app --es google.message_id essai'); const ms = await arrivee('Il y a du nouveau.', 15); voir('même illisible, elle sonne, et l’application était fermée', ms !== null, `${ms} ms`)
})
await etape('Sans Chrome : le clavier et la touche retour', async () => {
  // (la page vivante : immobile, elle ne retient pas le chemin du retour)
  await sh(`am force-stop ${A}`); await lancer('', ICI.replace('&fige', '')); await brancher(); await prete(); await pause(3000); await E('echoid.agir.ecrire(); 1'); await pause(800); await toucher('#phrase'); await pause(3000); await photo('7_clavier'); const c = JSON.parse(await E(`JSON.stringify([JSON.parse(EchoidAppareil.etat()).clavier, document.getElementById('phrase').getBoundingClientRect().bottom, innerHeight])`)); voir('le champ reste au-dessus du clavier', c[0] > 100 && c[1] <= c[2] - c[0], c)
  await sh('input keyevent 4'); await pause(1500); await E(`echoid.agir.ecran('salon'); 1`); await pause(1500); await sh('input keyevent 4'); await pause(1500); voir('« retour » ramène à l’agenda', await E('echoid.e.ici') === 'agenda', await E('echoid.e.ici')); await sh('input keyevent 4'); await pause(1500); voir('… puis sort de l’application, sans la fermer', !await devant() && await sh(`pidof ${A}`) !== ''); await sh(`am force-stop ${A}`)
})
await etape('Sans Chrome : le micro', async () => {
  await lancer(); await brancher(); await prete(); const p = E(`navigator.mediaDevices.getUserMedia({ audio: true }).then((f) => { f.getTracks().forEach((x) => x.stop()); return f.getAudioTracks().length }, (x) => x.name)`); await autoriser(); const r = await p; voir('le téléphone demande, puis le micro s’ouvre', r === 1, String(r))
})
await etape('Sans Chrome : lui parler', async () => {
  await lancer(); await brancher(); await prete(); await E(`{ globalThis.dits = []; const f = echoidAppareil; echoidAppareil = (x) => { if (x.dictee) dits.push(x.dictee); f(x) } } 1`)
  // (la phrase est dite trois fois, et commence un peu avant : le micro s'ouvre au milieu)
  const son = programme('python3', ['parler.py', 'phrase.wav'], { timeout: 45_000 }).then((r) => noter(`      ${r.stdout.trim()}`), (x) => noter(`      (le son : ${String(x.stderr || x.message).trim().split('\n').at(-1).slice(0, 200)})`)); await pause(2500); await E('echoid.agir.parler(); 1'); await pause(2500)
  await photo('8_ecoute'); await attendre(() => E('dits.some((d) => d.fin)'), 25); const d = await E('JSON.stringify(dits)'); voir('elle écrit ce qu’on lui dit', /"mots":/.test(d), d.slice(-300)); await pause(1500); await photo('9_compris'); await son
})
await etape('Sans Chrome : une alerte, l’application ouverte', async () => {
  await sh('input keyevent 3'); await lancer(); await brancher(); await prete(); await E(`{ globalThis.recu = []; const f = echoidAppareil; echoidAppareil = (x) => { recu.push(x); f(x) } } 1`); const r = await envoyer(moi()), t0 = Date.now(), ok = r.ok && await attendre(() => E('recu.some((x) => x.alerte)'), 60); voir('elle arrive dans la page', !!ok, `${Date.now() - t0} ms`); if (!ok) appendFileSync('resultats/google.txt', `\n===== ${r.titre}\n${await sh('dumpsys activity service com.google.android.gms/.gcm.GcmService')}`)
  voir('… sans notification en plus', !(await sh('dumpsys notification --noredact')).includes(r.titre)); noter(`      ${await google()}`)
})
await etape('Sans Chrome : une alerte, l’application derrière', async () => {
  // (arrêtée de force, une application ne reçoit plus rien : c'est la règle d'Android. On la rouvre.)
  if (!await sh(`pidof ${A}`)) { await lancer(); await brancher(); await prete(); await pause(1500) }
  await sh('input keyevent 3'); await pause(2000); const r = await envoyer(moi()), ms = await arrivee(r.titre); voir('elle sonne', ms !== null, `${ms} ms`); await sh('cmd statusbar expand-notifications'); await pause(2500); await photo('4_notification')
  const m = (await lisible()).match(new RegExp(`text="${r.titre}"[^>]*${BORDS}`)); if (m) await sh(milieu(m)); else noter('      (pas trouvée dans le volet)'); await pause(4000); await photo('5_touchee'); voir('touchée, elle ouvre l’application', await devant()); voir('… sur ce message', /Client|message/i.test(await mots()), (await mots()).slice(0, 160))
})
await etape('Sans Chrome : deux alertes, touchées ensemble, l’application derrière', async () => {
  await E(`echoid.agir.ecran('salon'); 1`); await sh('input keyevent 3'); await pause(1500); const [x, y] = [await envoyer(moi()), await envoyer(moi())]; voir('les deux sonnent', await arrivee(x.titre) !== null && await arrivee(y.titre) !== null); await sh('cmd statusbar expand-notifications'); await pause(3000); await photo('16_ensemble')
  const m = (await lisible()).match(new RegExp(`text="${y.titre}[^"]*"[^>]*${BORDS}`)); if (m) await sh(milieu(m)); else noter('      (pas trouvées dans le volet)'); await pause(5000); await photo('17_ensemble_touche'); const ici = await E('echoid.e.ici'); voir('touchées ensemble, elles ouvrent l’agenda', await devant() && ici === 'agenda', `${ici}, ${(await mots()).slice(0, 120)}`); await sh('cmd statusbar collapse'); noter(`      restent : ${(await sh('dumpsys notification --noredact')).match(/NotificationRecord\([^)]*pkg=fr\.echoid\.app[^)]*\)/g)?.length ?? 0}`)
})
await etape('Sans Chrome : le téléphone dort', async () => { const etat = await dormir(); await pause(20_000); const r = await envoyer(moi()), ms = await arrivee(r.titre, 90); voir(`endormi (${etat}), elle sonne`, ms !== null, `${ms} ms`); await reveiller(); await pause(1500); await photo('6_reveil') })
await etape('Sans Chrome : le téléphone dort, et l’application est fermée', async () => {
  await sh('input keyevent 3'); await pause(3000); await sh(`am kill ${A}`); await pause(1500); const ferme = await sh(`pidof ${A}`) === ''; await sh(`am set-standby-bucket ${A} rare`); const etat = await dormir(); await pause(20_000)
  const r = await envoyer(moi()), ms = await arrivee(r.titre, 90); voir(`fermée (${ferme}), peu utilisée (${await sh(`am get-standby-bucket ${A}`)}), endormi (${etat}), elle sonne`, ms !== null, `${ms} ms`); await reveiller()
})
await etape('Sans Chrome : arriver du navigateur, avec son lien', async () => {
  await sh(`pm clear ${A}`); vu.appareils.clear(); vu.demandes.length = 0; vu.appareils.set('0123456789abcdef', { nom: 'Un téléphone, avec Chrome', quoi: 'tout', empreinte: '0123456789abcdef' })
  await sh(`am start -W -a android.intent.action.VIEW -d echoid://ouvrir -p ${A} --es adresse '${ICI}' --es lien ${'A'.repeat(43)} --es alertes tout --es ancien 0123456789abcdef`); await brancher(); await prete(); noter(`      adresse : ${await E('location.href')}`)
  if (SDK >= 33) voir('elle demande l’accord toute seule', !!await autoriser(40)); await attendre(() => vu.appareils.size === 1 && moi().quoi === 'tout' && moi().adresse, 30); await pause(2000); await photo('10_arrivee'); voir('l’application prévient, et l’ancien navigateur ne sonne plus', vu.appareils.size === 1 && moi().quoi === 'tout' && !!moi().adresse, [...vu.appareils.values()].map((x) => [x.nom, x.quoi]))
})
await etape('Sans Chrome : la vraie adresse, sans puis avec internet', async () => {
  await sh(`am force-stop ${A}`); await sh('svc wifi disable'); await sh('svc data disable'); await pause(4000); await lancer('', ''); await pause(6000); await photo('11_sans_internet'); await brancher(); voir('elle le dit', /Pas d’internet/.test(await E('document.body.innerText')))
  await sh('svc wifi enable'); await sh('svc data enable'); const ok = await attendre(async () => { await brancher(); return /syneostudio/.test(await E('location.href')) }, 60, 2000); await pause(12_000); await photo('12_vraie_adresse'); voir('elle s’ouvre dès qu’il revient', !!ok, await E('location.href'))
})
await etape('Sans Chrome : la vraie lumière, calculée sans carte graphique', async () => {
  await lumiere(true); await sh('wm size reset'); await sh('wm density reset'); await pause(3000); await lancer(); await brancher(); voir('la page s’ouvre', !!await prete(240)); await pause(8000); await photo('14_application_lumiere'); noter(`      ${await E(`JSON.stringify({ ecran: [innerWidth, innerHeight, devicePixelRatio], lumiere: [...document.querySelectorAll('canvas')].map((c) => [c.width, c.height]) })`)}`)
})
// le chemin du patron, avec la vraie application, prise sur le site, touche par touche (ETAPES=vrai chemin : après une mise en ligne)
async function vraiChemin() {
  const SITE = 'https://syneostudio.github.io/echoid-site/app/android/'
  const lire = async () => [...new Set([...(await lisible()).matchAll(/(?:text|content-desc)="([^"]+)"/g)].map((m) => m[1]))].join(' | ')
  const touche = async (mots, s = 30) => attendre(async () => { let x = await lisible(); const lent = /ne répond pas/.test(x) && x.match(new RegExp(`text="Attendre"[^>]*${BORDS}`)); if (lent) { await sh(milieu(lent)); await pause(8000); x = await lisible() } for (const mot of mots) { const m = x.match(new RegExp(`(?:text|content-desc)="${mot}"[^>]*${BORDS}`)); if (m) { await sh(milieu(m)); return mot } } return null }, s)
  const montrer = async (nom) => { await photo(nom); noter(`      [${nom}] ${(await lire()).slice(0, 420)}`) }
  await sh(`pm uninstall ${A}`); await sh('wm size reset'); await sh('wm density reset'); await sh('settings put global package_verifier_enable 1'); await sh(`echo '_ --disable-3d-apis' > /data/local/tmp/webview-command-line`)
  await sh(`echo 'chrome --disable-fre --no-first-run --no-default-browser-check --disable-3d-apis' > /data/local/tmp/chrome-command-line`); await sh('am set-debug-app --persistent com.android.chrome'); await sh('pm grant com.android.chrome android.permission.POST_NOTIFICATIONS'); await sh('am force-stop com.android.chrome'); await pause(3000)
  // (Android 12, comme le téléphone du patron : Chrome a déjà le droit d'installer, depuis la 1.0. Les autres passent par la question)
  if (SDK === 31) noter(`      Chrome a déjà le droit d’installer : ${(await sh('appops set com.android.chrome REQUEST_INSTALL_PACKAGES allow; appops get com.android.chrome REQUEST_INSTALL_PACKAGES')).trim()}`)
  // (comme sur le téléphone du patron : la vraie 1.0 est déjà là, ouverte une fois)
  writeFileSync('ECHOID-1.0.apk', Buffer.from(await (await fetch('https://raw.githubusercontent.com/Syneostudio/echoid-site/2cc5a62/app/android/ECHOID.apk')).arrayBuffer())); const r0 = await adb(['install', 'ECHOID-1.0.apk'], { timeout: 120_000 }); voir('la vraie 1.0 est là, comme sur son téléphone', /Success/.test(r0), r0.trim().split('\n').at(-1) || souci)
  await sh(`am start -W -a android.intent.action.VIEW -d echoid://ouvrir -p ${A} --es lien ${'A'.repeat(43)}`); if (SDK >= 33) await autoriser(20); await pause(9000); await montrer('19_la_1_0'); const version = async () => (await sh(`dumpsys package ${A}`)).match(/versionName=(\S+)/)?.[1]
  await sh(`am start -a android.intent.action.VIEW -d '${SITE}' -p com.android.chrome`); await pause(12_000)
  // (un faux lien, gardé par Chrome comme l'aurait fait ECHOID)
  const chez = (x) => x.type === 'page' && /app\/android/.test(x.url); await brancher(9334, async () => 'chrome_devtools_remote', chez); await E(`localStorage.setItem('echoid-lien', 'A'.repeat(43)); localStorage.setItem('echoid-alertes', 'tout'); 1`)
  await montrer('20_la_page'); if (await touche(['Non, merci', 'Non merci', 'No thanks'], 2)) { await pause(2000); await montrer('20_la_page_b') } voir('« Installer »', !!await touche(['Installer'])); let installee = false, faits = []
  for (let k = 1; k < 14 && !installee; k++) {
    await pause(4000); await montrer(`21_${String(k).padStart(2, '0')}`); installee = await version() === '1.1'; if (installee) break
    const x = await lire(), ordre = /^Téléchargements \||Rechercher \| Fermer/.test(x) && /ECHOID\.apk/.test(x) ? ['ECHOID.apk'] : /Fichier téléchargé|File downloaded/i.test(x) ? ['Ouvrir', 'OUVRIR', 'Open'] : /n.est (actuellement )?pas autoris/i.test(x) ? ['Paramètres', 'PARAMÈTRES', 'Settings'] : /Voulez-vous (installer|mettre à jour)/.test(x) ? ['Mettre à jour', 'METTRE À JOUR', 'Installer', 'INSTALLER'] : /applis inconnues|Autoriser (depuis )?cette source|Allow from this source/i.test(x) && !/La même application, et votre/.test(x) && !faits.includes('source') ? ['Autoriser cette source', 'Autoriser depuis cette source', 'Allow from this source'] : ['Télécharger quand même', 'Télécharger', 'Download anyway', 'Installer sans analyser', 'Plus de détails', 'Installer quand même', 'Install anyway', 'Mettre à jour', 'Installer', 'INSTALLER', 'Install', 'Ouvrir', 'OUVRIR', 'Open', 'Autoriser', 'Allow']
    const m = await touche(ordre, 12); noter(`      touché : ${m}`); faits.push(/source/.test(m ?? '') ? 'source' : m); if (/source/.test(m ?? '')) { await pause(2500); await montrer(`21_${String(k).padStart(2, '0')}b`); if (/Voulez-vous (installer|mettre à jour)/.test(await lire())) noter('      (il revient tout seul)'); else { noter('      (il faut toucher « retour »)'); await sh('input keyevent 4') } } else if (!m && k > 2) await sh('cmd statusbar expand-notifications')
  }
  voir('la 1.1 prend la place de la 1.0, comme le ferait le patron', installee, faits.join(' > ')); noter(`      touchés : ${faits.join(' > ')}`); if (!installee) { writeFileSync('ECHOID.apk', Buffer.from(await (await fetch(`${SITE}ECHOID.apk?${Date.now()}`)).arrayBuffer())); const r = await adb(['install', 'ECHOID.apk'], { timeout: 120_000 }); voir('la vraie application, prise sur le site, s’installe', /Success/.test(r), r.trim().split('\n').at(-1) || souci) }
  await pause(5000); await montrer('22_installee'); const fini = film('vraie', 25); if (!await touche(['Ouvrir', 'OUVRIR', 'Open'], 10)) await icone(); if (SDK >= 33) await autoriser(20); await pause(12_000); await montrer('23_ouverte'); await fini()
  // (ici, rien n'est dit à Chrome : c'est le petit fichier, à la racine du site, qui doit le convaincre)
  const barre = (await lisible()).match(/com\.android\.chrome:id\/(?:url_bar|close_button|custom_tabs_\w+|title_bar)/)?.[0]; voir('Chrome montre ECHOID en plein écran, sans sa barre', ici(await premier()) && !barre, [await premier(), barre ?? 'pas de barre']); voir('… avec le lien gardé par Chrome (un faux, ici : ECHOID le refuse)', /lien/i.test(await lire()))
}
if (choisies?.includes('vrai chemin')) await etape('le vrai chemin, depuis le site', vraiChemin)
finir('')
