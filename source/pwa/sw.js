/* המטבח של חני – טעינה מהירה ועבודה גם בלי רשת (מתכונים שנפתחו נשמרים). דף הניהול לא נשמר. */
const V='rcp-%%VER%%',CORE=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('rcp-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(/manage-|\.bkconf|backup\/|\/r\//.test(u.pathname))return;              // הניהול ודפי השיתוף – תמיד מהרשת
  const same=u.origin===location.origin,font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!same&&!font)return;
  if(same&&/\/(index\.html)?$/.test(u.pathname)){                            // הדף – קודם מהרשת (כדי לקבל מתכונים חדשים)
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put('./index.html',c));return res}).catch(()=>caches.match('./index.html')));return}
  if(/\.(mp4|webm)$/.test(u.pathname))return;                               // סרטונים – ישר מהרשת
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res})));
});
