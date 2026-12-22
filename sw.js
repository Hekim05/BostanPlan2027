const VERSION = '2026.12.22-1';
const CACHE = 'app-' + VERSION;
const CORE = ['./','./index.html','./data.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
importScripts('./data.js');
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  if (req.url.includes('api.open-meteo.com')) return;
  const url = new URL(req.url);
  const netFirst = req.mode === 'navigate' || /\.(html|js|ics|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (netFirst) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r; })
      .catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('./index.html'))));
  } else {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(r2 => { const cp = r2.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r2; })));
  }
});
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
async function daily(){
  let who='',custom=[]; try{const r=await (await caches.open('ayar')).match('./ayar.json'); if(r){const j=await r.json(); who=j.who||''; custom=j.custom||[];}}catch(e){}
  const now=new Date(), t=iso(now), tmD=new Date(now); tmD.setDate(tmD.getDate()+1); const tm=iso(tmD);
  const flag='./bildirildi-'+t+'-'+who; const c=await caches.open('ayar'); if(await c.match(flag)) return;
  const mine=e=>e.kind!=='tatil'&&(!who||!e.p.length||e.p.includes(who));
  const EV=PLAN.ev.concat(custom); const a=EV.filter(e=>mine(e)&&e.date===t), b=EV.filter(e=>mine(e)&&e.date===tm);
  if(a.length) await self.registration.showNotification('Bugün '+a.length+' iş',{body:a.map(e=>e.title).join('\n'),tag:'bugun',icon:'./icon-192.png'});
  if(b.length) await self.registration.showNotification('Yarın '+b.length+' iş',{body:b.map(e=>e.title).join('\n'),tag:'yarin',icon:'./icon-192.png'});
  await c.put(flag,new Response('1'));
}
self.addEventListener('periodicsync', e => { if (e.tag === 'gunluk') e.waitUntil(daily()); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({type:'window'}).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./'))); });
