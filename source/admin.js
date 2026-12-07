(()=>{
'use strict';
/* =================== ניהול המתכונים =================== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const h=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){const x=a[k];if(k==='value')e.value=x??'';else if(k==='checked')e.checked=!!x;else if(k.slice(0,2)==='on'&&typeof x==='function')e[k]=x;else if(k==='style'&&typeof x==='object')Object.assign(e.style,x);else if(x===true)e.setAttribute(k,'');else if(x!==false&&x!=null)e.setAttribute(k,x)}c.flat(9).forEach(x=>x!=null&&x!==false&&e.append(x.nodeType?x:String(x)));return e};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}},del(k){try{localStorage.removeItem(k)}catch{}}};
const clone=o=>JSON.parse(JSON.stringify(o));
const uid=()=>Math.random().toString(36).slice(2,8);
const pad=n=>String(n).padStart(2,'0');
const sl=ms=>new Promise(r=>setTimeout(r,ms));
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const genKey=()=>hex(crypto.getRandomValues(new Uint8Array(12)));
const tf=async(u,o={},ms=25000)=>{const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms);try{return await fetch(u,{...o,signal:ac.signal})}finally{clearTimeout(t)}};
const readFile=(f,as='dataURL')=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;as==='text'?r.readAsText(f):as==='buf'?r.readAsArrayBuffer(f):r.readAsDataURL(f)});
function pickFiles(accept,multiple,cb){const i=h('input',{type:'file',accept,multiple:!!multiple,style:'display:none'});i.onchange=()=>{cb([...i.files]);i.remove()};document.body.append(i);i.click()}
const download=(name,data,type='text/plain',isUrl)=>{const a=h('a',{href:isUrl?data:URL.createObjectURL(new Blob([data],{type:type+';charset=utf-8'})),download:name});document.body.append(a);a.click();setTimeout(()=>a.remove(),500)};
const DATA_RX=/(<script id="site-data" type="application\/json">)([\s\S]*?)(<\/script>)/;
const SITE=/^https?:/.test(location.protocol)?new URL('./',location.href).href:'';
let toastT;function toast(m,ms=2800){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms)}

/* ---------- state ---------- */
const DEF0=JSON.parse($('#site-data').textContent);           // ברירות המחדל של הגרסה הזו
let C=clone(DEF0),PUB='',tab='home',authed=false;
const A=Object.assign({key:''},store.get('rcp-admin')||{});A.gh=Object.assign({o:'',r:'',b:'main',p:'index.html',an:'',t:''},A.gh||{});
const saveA=()=>store.set('rcp-admin',A);
const ghOK=()=>!!(A.gh.o&&A.gh.r&&A.gh.t);
let DEVM=/(^|[#&])dev\b/.test(location.hash);const DEV=()=>DEVM;
addEventListener('hashchange',()=>{if(/(^|[#&])dev\b/.test(location.hash)&&!DEVM){DEVM=true;if(authed)panel()}});
let CFP=null;{const m=/[#&]bk=([A-Za-z0-9_-]+)/.exec(location.hash);if(m){try{const s=m[1].replace(/-/g,'+').replace(/_/g,'/');CFP=new TextDecoder().decode(Uint8Array.from(atob(s+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0)))}catch{}const rest=location.hash.replace(/[#&]?bk=[A-Za-z0-9_-]+/,'').replace(/^#?&/,'#');try{history.replaceState(null,'',location.pathname+location.search+(rest&&rest!=='#'?rest:''))}catch{}}}
function mergeDefaults(cur,def){for(const k of Object.keys(def)){if(cur[k]===undefined)cur[k]=clone(def[k]);else if(def[k]&&typeof def[k]==='object'&&!Array.isArray(def[k])&&cur[k]&&typeof cur[k]==='object'&&!Array.isArray(cur[k]))mergeDefaults(cur[k],def[k])}return cur}
function norm(c){mergeDefaults(c,DEF0);c.set=c.set||{pass:''};c._pg=c._pg||{};['recipes','cats','tags'].forEach(k=>{if(!Array.isArray(c[k]))c[k]=[]});return c}
const dirty=()=>JSON.stringify(C)!==PUB;

/* ---------- history (undo / redo) ---------- */
const MEDIA=new Map(),MREV=new Map();
const snap=()=>JSON.stringify(C,(k,v)=>{if(typeof v==='string'&&v.length>3000){let id=MEDIA.get(v);if(!id){id='@@m'+MEDIA.size;MEDIA.set(v,id);MREV.set(id,v)}return id}return v});
const unsnap=j=>JSON.parse(j,(k,v)=>typeof v==='string'&&v.startsWith('@@m')&&MREV.has(v)?MREV.get(v):v);
let HIST=null,HI=0,ht,dt,pt,rev=0;
function histPush(){clearTimeout(ht);ht=null;const j=snap();if(!HIST){HIST=[j];HI=0;return}if(j===HIST[HI])return;HIST=HIST.slice(0,HI+1);HIST.push(j);if(HIST.length>60)HIST.shift();HI=HIST.length-1;updUndo()}
function updUndo(){const u=$('.a-undo'),r=$('.a-redo');if(u)u.disabled=!HIST||HI<=0;if(r)r.disabled=!HIST||HI>=HIST.length-1}
function undo(d){if(ht)histPush();if(!HIST)return;const n=HI+d;if(n<0||n>=HIST.length)return;HI=n;C=norm(unsnap(HIST[HI]));rev++;saveDraft();pvPush();panel();toast(d<0?'↶ בוטל':'↷ שוחזר',1200)}
function saveDraft(){clearTimeout(dt);dt=setTimeout(()=>{if(dirty()){if(!store.set('rcp-draft',{base:C._v||0,d:C}))toast('הטיוטה גדולה מדי לשמירה בדפדפן – כדאי לפרסם',4500)}else store.del('rcp-draft')},400)}
function changed(full){rev++;clearTimeout(ht);ht=setTimeout(histPush,500);saveDraft();clearTimeout(pt);pt=setTimeout(pvPush,220);updDirty();SIDX=null;if(full)panel()}
function updDirty(){const e=$('.a-dirty');if(!e)return;const x=dirty();e.textContent=x?'● יש שינויים שלא פורסמו':'✓ האתר מעודכן';e.classList.toggle('on',x)}
const ghst=t=>{const e=$('.ghst');if(e)e.textContent=t||''};

/* ---------- ui helpers ---------- */
const btn=(l,f,c='')=>h('button',{type:'button',class:'abtn '+c,onclick:f},l);
const row=(...c)=>h('div',{class:'arow'},...c);
const grid=(...c)=>h('div',{class:'agrid'},...c);
const card=(t,...c)=>h('div',{class:'acard'},h('h4',{},t),...c);
const cardD=(t,open,...c)=>{const d=h('details',{class:'acard'},h('summary',{},t),...c);if(open)d.open=true;return d};
const devCard=(t,...c)=>{const e=card(t,...c);e.classList.add('dev');return e};
const hint=t=>h('p',{class:'ah'},t);
function F(label,inp,hintT){return h('div',{class:'af'},h('span',{class:'al'},label),inp,hintT?h('small',{class:'ah'},hintT):null)}
function I(o,k,opt={}){const num=opt.type==='number';let e;
  if(opt.rows)e=h('textarea',{rows:opt.rows,placeholder:opt.ph||'',dir:opt.dir||null});
  else e=h('input',{type:num?'number':opt.type||'text',step:opt.step||(num?'any':null),min:opt.min,max:opt.max,placeholder:opt.ph||'',dir:opt.dir||null,autocomplete:'off'});
  e.value=Array.isArray(o[k])?o[k].join(', '):(o[k]??'');
  e.addEventListener('input',()=>{let v=e.value;if(num)v=v===''?0:+v;if(opt.map)v=opt.map(v);o[k]=v;changed(opt.full);opt.after&&opt.after(v)});return e}
function S(o,k,opts,opt={}){const e=h('select',{},opts.map(([v,l])=>h('option',{value:v},l)));e.value=o[k]??'';if(e.selectedIndex<0&&opts.length)e.value=opts[0][0];
  e.onchange=()=>{let v=e.value;if(opt.num)v=+v;o[k]=v;changed(opt.full!==false);opt.after&&opt.after(v)};return e}
function Ck(o,k,label,def=true,opt={}){const i=h('input',{type:'checkbox',checked:o[k]==null?def:!!o[k]});i.onchange=()=>{o[k]=i.checked;changed(opt.full!==false)};return h('label',{class:'ack'},i,label)}
function Col(o,k){const v=/^#[0-9a-f]{6}$/i.test(o[k]||'')?o[k]:'#000000',t=h('input',{type:'text',value:o[k]||'',dir:'ltr'}),c=h('input',{type:'color',value:v});
  c.oninput=()=>{t.value=c.value;o[k]=c.value;changed()};t.oninput=()=>{if(/^#[0-9a-f]{6}$/i.test(t.value)){c.value=t.value;o[k]=t.value;changed()}};return h('span',{class:'acol'},c,t)}
const tg=(o,k='on',after)=>{const i=h('input',{type:'checkbox',class:'tg',title:'מוצג באתר','aria-label':'מוצג באתר',checked:o[k]!==false});i.onchange=()=>{o[k]=i.checked;changed(true);after&&after()};return i};
async function shrinkImg(file,max,png){const url=await readFile(file);if(/svg/.test(file.type))return url;
  return new Promise(res=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height));if(k===1&&file.size<400000){res(url);return}const c=h('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');if(!png){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(im,0,0,c.width,c.height);res(png?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.85))};im.onerror=()=>res(url);im.src=url})}
function imgF(o,k,label,opt={}){const w=h('div',{class:'af'},h('span',{class:'al'},label));
  const draw=()=>{[...w.children].slice(1).forEach(x=>x.remove());if(o[k])w.append(h('img',{class:'aimg',src:o[k],alt:''}));
    w.append(row(btn(o[k]?'החלפה':'⬆ העלאת תמונה',()=>pickFiles('image/*',false,async([f])=>{if(!f)return;if(f.size>15e6)return toast('הקובץ גדול מדי');o[k]=await shrinkImg(f,opt.max||1400,opt.png);changed();draw()}),'sm ghost'),o[k]?btn('הסרה',()=>{o[k]='';changed();draw()},'sm danger'):null),opt.hint?h('small',{class:'ah'},opt.hint):null)};draw();return w}
/* עורך רשימה: כל פריט בקופסה עם הזזה / מחיקה / הצגה */
function items(arr,render,o={}){const box=h('div');
  const draw=()=>{box.replaceChildren();if(!arr.length&&o.empty)box.append(h('p',{class:'ah',style:{margin:'0 0 10px'}},o.empty));
    arr.forEach((it,i)=>{const mv=d=>{const j=i+d;if(j<0||j>=arr.length)return;arr.splice(j,0,arr.splice(i,1)[0]);changed();draw()};
      const el=h('div',{class:'aitem'+(it&&it.on===false?' off':'')});
      el.append(h('div',{class:'aitem-h'},o.toggle!==false&&it&&typeof it==='object'?tg(it,'on',()=>el.classList.toggle('off',it.on===false)):null,h('span',{class:'t'},(o.title&&o.title(it,i))||''),
        h('span',{class:'amove'},h('button',{type:'button',title:'למעלה','aria-label':'למעלה',disabled:i===0,onclick:()=>mv(-1)},'▲'),h('button',{type:'button',title:'למטה','aria-label':'למטה',disabled:i===arr.length-1,onclick:()=>mv(1)},'▼'),
          h('button',{type:'button',class:'x',title:'מחיקה','aria-label':'מחיקה',onclick:async()=>{if(o.confirm!==false&&!(await ask('למחוק את הפריט?',{title:'מחיקה',icon:'🗑',ok:'מחיקה',danger:true})))return;arr.splice(i,1);changed();draw();o.onChange&&o.onChange()}},'🗑'))),render(it,i,draw));
      box.append(el)});
    if(o.add)box.append(row(btn('＋ '+(o.addLabel||'הוספה'),()=>{arr.push(o.add());changed();draw();o.onChange&&o.onChange()},'sm'),o.extra||null))};
  draw();return box}
/* חלונות קופצים מעוצבים במקום הודעות הדפדפן */
function ask(text,{title='רגע, לוודא',icon='❓',ok='כן, להמשיך',danger=false}={}){return new Promise(res=>{let done=false;const fin=v=>{if(done)return;done=true;res(v)};
  const ov=dialog(icon,title,h('p',{style:{whiteSpace:'pre-line'}},text),[[ok,danger?'danger':'pri',()=>fin(true)],['ביטול','ghost',()=>fin(false)]]);new MutationObserver((m,o)=>{if(!ov.isConnected){o.disconnect();fin(false)}}).observe(document.body,{childList:true})})}
function tell(text,{title='הודעה',icon='💬'}={}){return new Promise(res=>{const ov=dialog(icon,title,h('p',{style:{whiteSpace:'pre-line'}},text),[['הבנתי','pri',res]]);new MutationObserver((m,o)=>{if(!ov.isConnected){o.disconnect();res()}}).observe(document.body,{childList:true})})}
function askText(title,val){return new Promise(res=>{const t=h('textarea',{rows:6,dir:'ltr',class:'acode',style:{textAlign:'left'}});t.value=val||'';let done=false;const fin=v=>{if(done)return;done=true;res(v)};
  const ov=dialog('✏️',title,t,[['שמירה','pri',()=>fin(t.value)],['ביטול','ghost',()=>fin(null)]]);ov.querySelector('.acf-box').classList.add('wide');new MutationObserver((m,o)=>{if(!ov.isConnected){o.disconnect();fin(null)}}).observe(document.body,{childList:true})})}
function dialog(icon,title,body,btns){$('.adlg')?.remove();const ov=h('div',{class:'acf-modal adlg',role:'dialog','aria-modal':'true','aria-label':title}),close=()=>{ov.remove();document.removeEventListener('keydown',k)};
  const k=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',k);
  ov.append(h('div',{class:'acf-box'},h('div',{class:'abig'},icon),h('h3',{},title),typeof body==='string'?h('p',{},body):body,...btns.map(([l,c,f])=>btn(l,()=>{close();f&&f()},c))));
  ov.onclick=e=>{if(e.target===ov)close()};document.body.append(ov);setTimeout(()=>{const b=ov.querySelector('button,input');b&&b.focus()},50);return ov}

/* ---------- site template + preview ---------- */
function bake(d,forPreview){
  const j=JSON.stringify(d||C).replace(/<\//g,'<\\/').replace(/<!\-\-/g,'<\\!--');const s=(d||C).seo||{},ti=s.title||(d||C).brand||'',ds=s.desc||'';
  const at=v=>String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  let t=window.__SITE.replace(DATA_RX,(m,a,c,e)=>a+j+e).replace(/<title>[^<]*<\/title>/,()=>'<title>'+at(ti)+'</title>')
    .replace(/<meta name="description" content="[^"]*">/,()=>'<meta name="description" content="'+at(ds)+'">')
    .replace(/<meta property="og:title" content="[^"]*">/,()=>'<meta property="og:title" content="'+at(ti)+'">')
    .replace(/<meta property="og:description" content="[^"]*">/,()=>'<meta property="og:description" content="'+at(ds)+'">');
  if(forPreview)t=t.replace('<head>','<head>'+(SITE?'<base href="'+at(SITE)+'">':'')+'<script>window.__RCP_PREVIEW=1<\/script>');
  return t}
let pvOn=store.get('rcp-pv')!==false&&innerWidth>1000,PVF=null,PVW=+store.get('rcp-pvw')||480;
function pvBuild(){
  PVF=h('iframe',{title:'תצוגה חיה של האתר'});
  const m=btn('📱 נייד',()=>{const p=$('.a-pv');p.classList.toggle('mob');m.classList.toggle('on',p.classList.contains('mob'))},'xs ghost');
  const drag=h('div',{class:'a-pvdrag',title:'גוררים כדי לשנות רוחב'});
  drag.onpointerdown=e=>{e.preventDefault();drag.setPointerCapture(e.pointerId);$('.adm').classList.add('pv-drag');const x0=e.clientX,w0=$('.a-pv').offsetWidth;
    drag.onpointermove=ev=>{PVW=Math.max(320,Math.min(innerWidth-420,w0+(ev.clientX-x0)));$('.a-pv').style.setProperty('--pvw',PVW+'px')};
    drag.onpointerup=()=>{drag.onpointermove=null;$('.adm').classList.remove('pv-drag');store.set('rcp-pvw',PVW)}};
  const el=h('aside',{class:'a-pv',style:'--pvw:'+PVW+'px'},drag,h('div',{class:'a-pvh'},h('b',{},'👁 תצוגה חיה'),m,btn('↻',pvLoad,'xs ghost'),h('span',{style:{flex:1}}),btn('✕ סגירה',()=>pvSet(false),'xs ghost')),h('div',{class:'a-pvbox'},PVF));
  return el}
function pvLoad(){if(PVF)PVF.srcdoc=bake(C,true)}
function pvPush(){if(!PVF||!pvOn)return;try{PVF.contentWindow.postMessage({rcpCfg:clone(C)},'*')}catch(e){}}
function pvSet(v){pvOn=v;store.set('rcp-pv',v);$('.adm').classList.toggle('pv-on',v);if(v)pvLoad()}
function pvGo(t){if(!PVF||!pvOn)return;const m={recipes:REDIT?'#r='+REDIT:'#all',cats:'#',look:'#',texts:'#about',home:'#'}[t];if(m!=null)pvHash(m)}
addEventListener('message',e=>{const d=e.data;if(PVF&&d&&e.source===PVF.contentWindow&&d.rcp==='ready')pvPush()});

/* ---------- loading the latest content ---------- */
async function ghRaw(path){const r=await tf('https://api.github.com/repos/'+encodeURIComponent(A.gh.o)+'/'+encodeURIComponent(A.gh.r)+'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+encodeURIComponent(A.gh.b||'main')+'&raw=1&_='+Date.now(),{headers:{Authorization:'Bearer '+A.gh.t,Accept:'application/vnd.github.raw'},cache:'no-store'},15000);if(!r.ok)throw r.status;return r.text()}
function parseSite(t){const m=DATA_RX.exec(t||'');if(!m)return null;try{const d=JSON.parse(m[2]);return d&&d.brand?d:null}catch{return null}}
async function loadData(){
  let d=null,src='';
  if(ghOK()){try{d=parseSite(await ghRaw(A.gh.p||'index.html'));if(d)src='gh'}catch(e){}}
  if(!d&&SITE){try{const r=await tf(SITE+'?v='+Date.now(),{cache:'no-store'},12000);if(r.ok){d=parseSite(await r.text());if(d)src='site'}}catch(e){}}
  if(!d){d=clone(DEF0);src='file'}
  C=norm(d);PUB=JSON.stringify(C);
  store.del('rcp-draft');const dr=store.get('rcp-draft');
  if(dr&&dr.d&&(dr.base||0)===(C._v||0)&&JSON.stringify(dr.d)!==PUB){const keep=C.set.pass;C=norm(dr.d);if(keep)C.set.pass=keep;setTimeout(()=>toast('נטענו שינויים שלך שעוד לא פורסמו',3500),600)}
  else if(dr)store.del('rcp-draft');
  return src}
/* ---------- password ---------- */
async function pbk(s,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(s),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:310000,hash:'SHA-256'},k,256))}
async function mkPass(s){const salt=hex(crypto.getRandomValues(new Uint8Array(16)));return 'p2$'+salt+'$'+await pbk(s,salt)}
async function chkPass(s,st){const p=String(st||'').split('$');return p[0]==='p2'&&await pbk(s,p[1])===p[2]}
const PWMIN=8;
function login(){
  try{if(C.set.pass&&sessionStorage.getItem('rcp-auth')===C.set.pass){authed=true;return start()}}catch{}
  const first=!C.set.pass,pw=h('input',{type:'password',placeholder:first?'בחירת סיסמה חדשה (לפחות 8 תווים)':'סיסמה',autocomplete:first?'new-password':'current-password','aria-label':'סיסמה'}),pw2=first?h('input',{type:'password',placeholder:'שוב, לאימות',autocomplete:'new-password','aria-label':'אימות סיסמה'}):null,m=h('p',{class:'awarn',role:'alert'});
  const go=async()=>{m.textContent='';if(!pw.value)return;if(!crypto.subtle){m.textContent='צריך לפתוח את הניהול בכתובת מאובטחת (https)';return}
    if(first){if(pw.value.length<PWMIN)return m.textContent='לפחות '+PWMIN+' תווים';if(pw.value!==pw2.value)return m.textContent='הסיסמאות לא תואמות';C.set.pass=await mkPass(pw.value);changed()}
    else if(!await chkPass(pw.value,C.set.pass)){m.textContent='סיסמה שגויה';pw.select();return}
    authed=true;try{sessionStorage.setItem('rcp-auth',C.set.pass)}catch{}start();if(first)toast('✓ הסיסמה נקבעה. היא תישמר באתר בפרסום הראשון.',4500)};
  [pw,pw2].forEach(x=>x&&(x.onkeydown=e=>{if(e.key==='Enter')go()}));
  document.body.replaceChildren(h('div',{class:'alogin-w'},h('div',{class:'alogin'},h('div',{class:'abig'},'🍳'),h('h3',{},first?'ברוכים הבאים לניהול '+(C.brand||''):'כניסה לניהול '+(C.brand||'')),first?h('p',{},'בוחרים סיסמה לכניסה לניהול.'):null,pw,pw2,btn('כניסה',go,'pri big'),m,
    first?null:btn('שכחתי סיסמה',()=>{if(ghOK())dialog('🔑','שכחתם את הסיסמה?','המכשיר הזה מחובר לאתר, ולכן אפשר לקבוע בו סיסמת ניהול חדשה.',[['קביעת סיסמה חדשה','pri',()=>{C.set.pass='';login()}],['ביטול','ghost']]);
      else dialog('🔑','שכחתם את הסיסמה?','אפשר לקבוע סיסמה חדשה רק מהמכשיר שבו הניהול כבר מחובר לאתר. אם אין לכם גישה אליו – פנו למפתח, והוא יאפס את הסיסמה.'+(DEV()?' (למפתח: מוחקים את הערך set.pass בקובץ האתר ומפרסמים.)':''),[['הבנתי','pri']])},'sm ghost'),
    SITE?h('a',{href:SITE,style:{fontSize:'13.5px'}},'חזרה לאתר'):null)),h('div',{id:'toast',role:'status'}));
  setTimeout(()=>pw.focus(),60)}

/* ---------- connection file (from the developer) ---------- */
const b64d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const b64e=u=>{const a=new Uint8Array(u);let s='';for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s)};
const IT=310000;
async function kdf(pass,salt,usage,it){const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:it||IT,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,[usage])}
async function cfOpen(txt,pass){let j;try{j=JSON.parse(txt)}catch{throw 'זה לא קובץ חיבור תקין'}if(!j||j.bkconf!==1)throw 'זה לא קובץ חיבור תקין';
  const k=await kdf(pass,b64d(j.salt),'decrypt',j.it);let pt;try{pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(j.iv)},k,b64d(j.ct))}catch{throw 'הסיסמה לא נכונה'}
  return JSON.parse(new TextDecoder().decode(pt))}
function cfApply(P){Object.assign(A.gh,{o:P.o||A.gh.o,r:P.r||A.gh.r,b:P.b||'main',p:P.p||'index.html',exp:P.exp||'',label:P.label||P.r||'',made:P.made||'',loaded:new Date().toISOString().slice(0,10)});if(P.t)A.gh.t=P.t;if(P.an)A.gh.an=P.an;if(P.key)A.key=P.key;if(P.api)A.api=P.api;saveA();
  panel();return false}
const cfDays=()=>{if(!A.gh.exp)return null;return Math.ceil((new Date(A.gh.exp+'T23:59:59')-Date.now())/864e5)};
function cfWarn(){const n=cfDays();if(n==null||n>14)return null;const d=A.gh.exp.split('-').reverse().join('.');
  return h('div',{class:'acf-warn'+(n<0?' bad':'')},n<0?'⛔ תוקף החיבור לפרסום פג ב-'+d+'. הפרסום לאתר לא יעבוד עד שתטענו קובץ חיבור חדש – פנו למפתח.':'⏳ תוקף החיבור לפרסום יפוג בעוד '+n+' ימים ('+d+'). כדאי לבקש מהמפתח קובץ חיבור חדש.',btn('טעינת קובץ חדש',()=>cfModal(),'sm'))}
function cfModal(first,pre){$('.acf-modal')?.remove();const fin=h('input',{type:'file',accept:'.bkconf,.json',style:'display:none'}),fb=pre?null:btn('📄 בחירת קובץ החיבור',()=>fin.click(),'ghost'),pw=h('input',{type:'password',placeholder:pre?'הסיסמה שקיבלתם מהמפתח':'הסיסמה של הקובץ',autocomplete:'off','aria-label':'סיסמת הקובץ'}),m=h('p',{class:'awarn',role:'alert'});let txt=pre||'';
  fin.onchange=async()=>{const f=fin.files[0];if(!f)return;txt=await f.text();fb.textContent='📄 '+f.name;pw.focus()};
  const go=async()=>{if(!txt)return m.textContent='בוחרים קודם את הקובץ';if(!pw.value)return m.textContent='מקלידים את הסיסמה';m.textContent='פותח…';
    try{const P=await cfOpen(txt,pw.value);if(pre)CFP=null;const sh=cfApply(P);ov.remove();toast('✓ החיבור נטען'+(P.label?' ('+P.label+')':'')+(sh?'. מפרסמים פעם אחת כדי שההזמנות יגיעו למערכת.':''),5500)}catch(e){m.textContent='✗ '+e}};
  pw.onkeydown=e=>{if(e.key==='Enter')go()};
  const ov=h('div',{class:'acf-modal',role:'dialog','aria-modal':'true'},h('div',{class:'acf-box'},h('div',{class:'abig'},'🔐'),h('h3',{},pre?'חיבור הניהול':first?'טענו את קובץ החיבור':'טעינת קובץ חיבור'),
    h('p',{},pre?'כדי לחבר את הניהול לפרסום באתר, מקלידים את הסיסמה שקיבלתם מהמפתח.':'כדי שהפרסום לאתר יעבוד, טוענים את הקובץ שקיבלתם מהמפתח ומקלידים את הסיסמה שלו.'),
    fb,fin,pw,btn('פתיחה',go,'pri'),m,btn(first||pre?'אחר כך':'ביטול',()=>{if(first&&!pre)try{sessionStorage.setItem('rcp-cfskip','1')}catch{}ov.remove()},'ghost sm')));
  ov.onclick=e=>{if(e.target===ov&&!first&&!pre)ov.remove()};document.body.append(ov);setTimeout(()=>pw.focus(),60)}
function cfCard(){const n=cfDays(),has=!!(A.gh.label||A.gh.loaded);
  return card('🔐 קובץ חיבור',has?h('p',{style:{margin:'0 0 8px'}},'קובץ חיבור: ',h('b',{},A.gh.label||A.gh.r),A.gh.made?' · נוצר '+A.gh.made.split('-').reverse().join('.'):'',n!=null?' · תוקף: '+A.gh.exp.split('-').reverse().join('.')+(n<0?' (פג)':n<=14?' (בעוד '+n+' ימים)':''):''):h('p',{style:{margin:'0 0 8px'}},ghOK()&&A.key?'החיבורים הוגדרו ידנית במכשיר הזה.':'עוד לא נטען קובץ חיבור במכשיר הזה.'),
    hint('הקובץ מגיע מהמפתח, וכולל בצורה מוצפנת את החיבור לפרסום האתר. הפרטים נשמרים רק בדפדפן הזה ולא באתר.'),
    cfWarn(),row(btn('📄 טעינת קובץ חיבור',()=>cfModal(),'sm'+(has?' ghost':' pri')),
      btn('בדיקת חיבור',async()=>{const o=[];if(ghOK()){try{const r=await tf('https://api.github.com/repos/'+encodeURIComponent(A.gh.o)+'/'+encodeURIComponent(A.gh.r),{headers:{Authorization:'Bearer '+A.gh.t}});const j=await r.json();o.push(r.ok&&j.permissions&&j.permissions.push?'✓ פרסום':'✗ פרסום ('+r.status+')')}catch{o.push('✗ פרסום (רשת)')}}else o.push('✗ פרסום (לא מחובר)');
tell(o.join('\n'),{title:'בדיקת חיבור',icon:o.every(x=>x[0]==='✓')?'✅':'⚠️'})},'sm ghost')))}

/* =================== tabs =================== */
const V={};
const TABS=[['home','🏠 ראשי'],['recipes','🍲 מתכונים'],['cats','🗂️ קטגוריות ותגיות'],['look','🎨 עיצוב'],['texts','✏️ תוכן'],['set','⚙️ הגדרות']];
const KOSH=[['','—'],['פרווה','פרווה'],['חלבי','חלבי'],['בשרי','בשרי']],DIFF=[['','—'],['קל','קל'],['בינוני','בינוני'],['מאתגר','מאתגר']];
let REDIT=null,RQ='',RCAT='';
const today=()=>new Date().toISOString().slice(0,10);
const newRecipe=o=>Object.assign({id:uid()+uid().slice(0,2),on:true,featured:false,title:'',desc:'',cats:[],kosher:'',tags:[],prep:0,cook:0,servings:0,yld:'',diff:'',img:'',imgs:[],video:'',ingr:'',steps:'',tips:'',date:today()},o||{});
const recLink=r=>(SITE||'')+(C._pg&&C._pg[r.id]?'r/'+r.id+'.html':'#r='+r.id);
function editRecipe(id){REDIT=id;go('recipes');pvHash('#r='+id)}
function pvHash(hs){if(!PVF||!pvOn)return;setTimeout(()=>{try{PVF.contentWindow.postMessage({rcp:'go',hash:hs},'*')}catch(e){}},250)}

V.home=()=>{const R=C.recipes||[],on=R.filter(r=>r.on!==false).length;
  return h('div',{},card('👋 שלום! ברוכה הבאה לניהול '+(C.brand||''),
      h('div',{class:'astats'},h('div',{},h('b',{},String(R.length)),h('span',{},'מתכונים')),h('div',{},h('b',{},String(on)),h('span',{},'מוצגים באתר')),h('div',{},h('b',{},String((C.cats||[]).length)),h('span',{},'קטגוריות'))),
      row(btn('➕ מתכון חדש',()=>{const r=newRecipe();C.recipes.unshift(r);changed();editRecipe(r.id)},'pri'),btn('📋 הדבקת מתכון מטקסט',pasteRecipe,'ghost'),btn('🍲 לכל המתכונים',()=>{REDIT=null;go('recipes')},'ghost'))),
    cfWarn()||'',
    card('💡 איך זה עובד?',h('ol',{class:'alist'},h('li',{},'מוסיפים או עורכים מתכון בלשונית "מתכונים". אפשר גם להדביק מתכון שלם מטקסט – והמערכת מסדרת לבד מצרכים ושלבים.'),h('li',{},'בצד רואים תצוגה חיה של האתר.'),h('li',{},'כשמסיימים לוחצים "🚀 פרסום לאתר" – ותוך דקה-שתיים זה באוויר.'),h('li',{},'כל מתכון מקבל קישור קבוע לשיתוף, עם תמונה וכותרת שמופיעות יפה בוואטסאפ.'))))};

/* ----- רשימת המתכונים ----- */
V.recipes=()=>{if(REDIT){const r=(C.recipes||[]).find(x=>x.id===REDIT);if(r)return recipeEditor(r);REDIT=null}
  const out=h('div'),list=h('div',{class:'rlist'});
  const q=h('input',{type:'search',placeholder:'🔍 חיפוש מתכון…',value:RQ,'aria-label':'חיפוש מתכון'});q.oninput=()=>{RQ=q.value;draw()};
  const cs=h('select',{'aria-label':'סינון לפי קטגוריה'},h('option',{value:''},'כל הקטגוריות'),(C.cats||[]).map(c=>h('option',{value:c.id},(c.icon||'')+' '+c.name)));cs.value=RCAT;cs.onchange=()=>{RCAT=cs.value;draw()};
  function draw(){const W=RQ.trim().toLowerCase();const L=(C.recipes||[]).filter(r=>(!W||(r.title+' '+r.ingr+' '+(r.tags||[]).join(' ')).toLowerCase().includes(W))&&(!RCAT||(r.cats||[]).includes(RCAT)));
    list.replaceChildren(...(L.length?L.map(r=>{const i=C.recipes.indexOf(r);return h('div',{class:'ritem'+(r.on===false?' off':'')},
      r.img?h('img',{src:mediaSrc(r.img),alt:''}):h('span',{class:'rph'},((C.cats||[]).find(c=>c.id===(r.cats||[])[0])||{}).icon||'🍽️'),
      h('div',{class:'rt'},h('b',{},r.title||'(בלי שם)'),h('small',{},[(r.cats||[]).map(id=>((C.cats||[]).find(c=>c.id===id)||{}).name).filter(Boolean).join(' · '),r.kosher,r.on===false?'מוסתר':''].filter(Boolean).join(' | '))),
      h('div',{class:'ract'},h('button',{type:'button',class:'star'+(r.featured?' on':''),title:r.featured?'מומלץ (מופיע בדף הבית)':'לסמן כמומלץ','aria-label':'מומלץ','aria-pressed':String(!!r.featured),onclick:()=>{r.featured=!r.featured;changed();draw()}},r.featured?'⭐':'☆'),
        tg(r,'on',draw),btn('✏️ עריכה',()=>editRecipe(r.id),'sm'),btn('🔗',()=>navigator.clipboard.writeText(recLink(r)).then(()=>toast('הקישור הועתק ✓')),'sm ghost'),
        btn('⧉',()=>{const c=newRecipe(clone(r));c.id=newRecipe().id;c.title=r.title+' (עותק)';c.date=today();C.recipes.splice(i+1,0,c);changed();draw();toast('שוכפל ✓')},'sm ghost'),
        btn('🗑',async()=>{if(!(await ask('למחוק את "'+(r.title||'המתכון')+'"?',{title:'מחיקת מתכון',icon:'🗑',ok:'מחיקה',danger:true})))return;C.recipes.splice(C.recipes.indexOf(r),1);changed();draw()},'sm ghost danger')))}):[h('p',{class:'ah'},'לא נמצאו מתכונים.')]))}
  draw();
  out.append(card('🍲 המתכונים ('+(C.recipes||[]).length+')',row(btn('➕ מתכון חדש',()=>{const r=newRecipe();C.recipes.unshift(r);changed();editRecipe(r.id)},'pri sm'),btn('📋 הדבקת מתכון מטקסט',pasteRecipe,'sm ghost')),
    h('div',{class:'arow'},q,cs),hint('⭐ = מומלץ (מופיע בדף הבית) · המתג = מוצג באתר · 🔗 = העתקת קישור לשיתוף · ⧉ = שכפול'),list));return out};
const mediaSrc=u=>!u?'':/^(data:|https?:|blob:)/.test(u)?u:(SITE||'')+u;

/* ----- עורך מתכון ----- */
function chips(arr,opts,label){const w=h('div',{class:'achips'});const draw=()=>{w.replaceChildren(...opts.map(([v,l])=>{const on=arr.includes(v);return h('button',{type:'button',class:'achip'+(on?' on':''),'aria-pressed':String(on),onclick:()=>{const i=arr.indexOf(v);if(i>=0)arr.splice(i,1);else arr.push(v);changed();draw()}},l)}))};draw();return F(label,w)}
function recipeEditor(r){const out=h('div');r.cats=r.cats||[];r.tags=r.tags||[];r.imgs=r.imgs||[];
  const back=row(btn('→ לכל המתכונים',()=>{REDIT=null;go('recipes')},'sm ghost'),h('span',{style:{flex:1}}),btn('👁 לראות באתר',()=>{if(!pvOn)pvSet(true);pvHash('#r='+r.id)},'sm ghost'),btn('🔗 העתקת קישור',()=>navigator.clipboard.writeText(recLink(r)).then(()=>toast('הקישור הועתק ✓'+(C._pg&&C._pg[r.id]?'':' (הקישור היפה לשיתוף ייווצר בפרסום)'))),'sm ghost'));
  const gal=h('div');const drawGal=()=>{gal.replaceChildren(h('div',{class:'agal'},r.imgs.map((u,i)=>h('div',{class:'agi'},h('img',{src:mediaSrc(u),alt:''}),h('button',{type:'button','aria-label':'הסרה',onclick:()=>{r.imgs.splice(i,1);changed();drawGal()}},'✕'),i?h('button',{type:'button',class:'l','aria-label':'הזזה',onclick:()=>{r.imgs.splice(i-1,0,r.imgs.splice(i,1)[0]);changed();drawGal()}},'▶'):''))),
    btn('⬆ הוספת תמונות',()=>pickFiles('image/*',true,async fs=>{for(const f of fs){if(f.size>25e6)continue;r.imgs.push(await shrinkImg(f,1400))}changed();drawGal()}),'sm ghost'))};drawGal();
  const vid=h('div');const drawVid=()=>{const isFile=r.video&&!/^https?:/.test(r.video)||/^data:/.test(r.video||'');vid.replaceChildren(
    F('קישור ליוטיוב',(()=>{const i=h('input',{type:'url',dir:'ltr',placeholder:'https://www.youtube.com/watch?v=…',value:isFile?'':(r.video||'')});i.oninput=()=>{r.video=i.value.trim();changed()};return i})(),'הכי מומלץ: מעלים את הסרטון ליוטיוב (אפשר כ"לא רשום") ומדביקים כאן את הקישור. זה נטען מהר ולא מכביד על האתר.'),
    row(isFile?h('span',{class:'ah'},'🎬 הועלה קובץ סרטון'):'',btn(isFile?'החלפת קובץ':'או: ⬆ העלאת קובץ סרטון קצר (MP4, עד 25MB)',()=>pickFiles('video/mp4,video/webm',false,async([f])=>{if(!f)return;if(f.size>25e6)return tell('הסרטון גדול מ-25MB. עדיף להעלות אותו ליוטיוב ולהדביק קישור – כך הוא גם ייטען מהר יותר.',{title:'קובץ גדול',icon:'🎬'});r.video=await readFile(f);changed();drawVid();toast('הסרטון נוסף – הוא יעלה לאתר בפרסום')}),'sm ghost'),r.video?btn('הסרת הסרטון',()=>{r.video='';changed();drawVid()},'sm danger'):''))};drawVid();
  out.append(back,
    card('📝 פרטי המתכון',F('שם המתכון',I(r,'title',{ph:'למשל: עוגת שוקולד בחושה'})),F('תיאור קצר',I(r,'desc',{rows:2,ph:'משפט או שניים שמופיעים בכרטיס ובראש המתכון'})),
      chips(r.cats,(C.cats||[]).map(c=>[c.id,(c.icon?c.icon+' ':'')+c.name]),'קטגוריות (אפשר כמה)'),
      grid(F('כשרות',S(r,'kosher',KOSH,{full:false})),F('רמת קושי',S(r,'diff',DIFF,{full:false})),F('זמן הכנה (דקות)',I(r,'prep',{type:'number',min:0})),F('זמן בישול / אפייה (דקות)',I(r,'cook',{type:'number',min:0})),
        F('מספר מנות',I(r,'servings',{type:'number',min:0}),'משמש להגדלה והקטנה של הכמויות'),F('כמות (טקסט)',I(r,'yld',{ph:'תבנית 26 / 3 חלות / 20 עוגיות'}))),
      chips(r.tags,(C.tags||[]).map(t=>[t,t]),'מתאים ל… (תגיות)'),Ck(r,'featured','⭐ מומלץ – להציג בדף הבית',false),Ck(r,'on','מוצג באתר',true)),
    card('🧺 מצרכים',I(r,'ingr',{rows:12,ph:'מצרך בכל שורה, למשל:\n3 ביצים\n1.5 כוסות סוכר\n1/2 כוס שמן\n\nלציפוי:\n200 גרם שוקולד'}),hint('מצרך בכל שורה. כותבים את הכמות בהתחלה (3, 1.5, 1/2, ½, חצי) – כך האתר יודע להכפיל ולהקטין. כותרת לחלק (כמו "לציפוי:") – שורה שנגמרת בנקודתיים.')),
    card('👩‍🍳 אופן ההכנה',I(r,'steps',{rows:12,ph:'שלב בכל שורה, למשל:\nמחממים תנור ל-180 מעלות.\nמערבבים את כל החומרים.\nאופים 35 דקות.'}),hint('שלב בכל שורה (בלי מספרים – הם נוספים לבד). כשכתוב זמן ("35 דקות", "שעה וחצי") – באתר מופיע כפתור טיימר. כותרת לחלק – שורה קצרה שנגמרת בנקודתיים.'),
      F('💡 טיפים (לא חובה)',I(r,'tips',{rows:3}))),
    card('📸 תמונות',imgF(r,'img','תמונה ראשית',{max:1600}),F('תמונות נוספות',gal)),
    card('🎬 סרטון (לא חובה)',vid),
    card('📅 נוסף בתאריך',I(r,'date',{type:'date'}),hint('המתכונים החדשים מופיעים ראשונים לפי התאריך.')));
  return out}

/* ----- הדבקת מתכון מטקסט ----- */
function parseRecipeText(t){const L=String(t||'').replace(/\r/g,'').split('\n').map(s=>s.trim());const r=newRecipe();let mode='head',head=[];const ing=[],st=[],tips=[];
  const isIngH=s=>/^(מצרכים|רכיבים|חומרים|מרכיבים)(?=[\s:：]|$).*:?$/.test(s),isStH=s=>/^(אופן ה?הכנה|הוראות ה?הכנה|ה?הכנה|דרך ה?הכנה|שלבי ה?הכנה)(?=[\s:：]|$).*:?$/.test(s),isTipH=s=>/^(טיפ|טיפים|הערות|הערה)(?=[\s:：]|$).*:?$/.test(s);
  const qty=s=>/^(\d|[½⅓⅔¼¾]|חצי |רבע |שליש |כוס |כף |כפית |קורט |מעט |קמצוץ )/.test(s);
  for(const s0 of L){const s=s0.replace(/^[-•*●▪]\s*/,'');if(!s){if(mode==='ing'&&ing.length)ing.push('');continue}
    if(isIngH(s)){mode='ing';continue}if(isStH(s)){mode='st';continue}if(isTipH(s)){mode='tip';const rest=s.includes(':')?s.slice(s.indexOf(':')+1).trim():'';if(rest)tips.push(rest);continue}
    if(mode==='head'){if(!r.title)r.title=s;else if(qty(s)){mode='ing';ing.push(s)}else head.push(s);continue}
    if(mode==='ing'){if(!qty(s)&&s.length>60&&!/:$/.test(s)){mode='st';st.push(s.replace(/^\d+[.)]\s*/,''))}else ing.push(s);continue}
    if(mode==='st'){st.push(s.replace(/^\d+[.)]\s*/,''));continue}tips.push(s)}
  r.desc=head.join(' ').slice(0,300);r.ingr=ing.join('\n').replace(/\n{3,}/g,'\n\n').trim();r.steps=st.join('\n');r.tips=tips.join('\n');
  const tm=String(t).match(/(\d+)\s*דקות/g);if(tm&&!r.cook){const m=Math.max(...tm.map(x=>+x.match(/\d+/)[0]));if(m<=240)r.cook=m}return r}
function pasteRecipe(){const ta=h('textarea',{rows:14,placeholder:'מדביקים כאן מתכון שלם – שם, מצרכים ואופן הכנה.\nלמשל:\n\nעוגת גבינה\n\nמצרכים:\n500 גרם גבינה\n…\n\nאופן ההכנה:\nמערבבים…'});
  const ov=dialog('📋','הדבקת מתכון מטקסט',h('div',{},h('p',{class:'ah'},'מעתיקים מתכון מוואטסאפ, ממסמך או מאתר – ומדביקים. המערכת מזהה את השם, המצרכים והשלבים, ואחר כך אפשר לתקן.'),ta),[['✨ סידור המתכון','pri',()=>{const r=parseRecipeText(ta.value);if(!r.title){toast('לא זוהה מתכון');return}C.recipes.unshift(r);changed();editRecipe(r.id);toast('✓ המתכון סודר – בודקים ומתקנים אם צריך',4500)}],['ביטול','ghost']]);
  ov.querySelector('.acf-box').classList.add('wide');setTimeout(()=>ta.focus(),80)}

/* ----- קטגוריות ותגיות ----- */
V.cats=()=>h('div',{},card('🗂️ קטגוריות',hint('הקטגוריות מופיעות בדף הבית ובסינון. אפשר לבחור אימוג׳י או להעלות תמונה קטנה.'),
    items(C.cats,c=>h('div',{},grid(F('שם',I(c,'name',{after:()=>0})),F('אימוג׳י',I(c,'icon',{ph:'🍰'}))),imgF(c,'img','תמונה (לא חובה – במקום האימוג׳י)',{max:400})),{title:c=>(c.icon||'')+' '+(c.name||''),add:()=>({id:uid(),name:'קטגוריה חדשה',icon:'🍽️',img:'',on:true}),addLabel:'קטגוריה חדשה'})),
  card('🏷️ תגיות ("מתאים ל…")',hint('תגיות שאפשר לסמן בכל מתכון ולסנן לפיהן באתר – למשל: לשבת, לפסח, ללא גלוטן. השש הראשונות מופיעות גם בראש דף הבית.'),
    (()=>{const box=h('div');const draw=()=>{box.replaceChildren(h('div',{class:'achips'},(C.tags||[]).map((t,i)=>h('span',{class:'achip on'},t,h('button',{type:'button','aria-label':'מחיקת '+t,onclick:async()=>{if(!(await ask('למחוק את התגית "'+t+'"? היא תוסר גם מהמתכונים.',{title:'מחיקת תגית',icon:'🏷️',ok:'מחיקה',danger:true})))return;C.tags.splice(i,1);(C.recipes||[]).forEach(r=>{r.tags=(r.tags||[]).filter(x=>x!==t)});changed();draw()}},' ✕')))),
      row((()=>{const i=h('input',{type:'text',placeholder:'תגית חדשה'});i.onkeydown=e=>{if(e.key==='Enter')add()};const add=()=>{const v=i.value.trim();if(!v||C.tags.includes(v))return;C.tags.push(v);changed();draw()};return [i,btn('הוספה',add,'sm')]})()))};C.tags=C.tags||[];draw();return box})()));

/* ----- עיצוב ----- */
const FONTS=[['Heebo','Heebo'],['Assistant','Assistant'],['Rubik','Rubik'],['Varela Round','Varela Round'],['Secular One','Secular One'],['Suez One','Suez One'],['Frank Ruhl Libre','Frank Ruhl Libre'],['Amatic SC','Amatic SC'],['Karantina','Karantina'],['Bellefair','Bellefair']];
V.look=()=>{const T=C.theme;return h('div',{},card('🏷️ שם ולוגו',grid(F('שם האתר',I(C,'brand')),F('שם באנגלית (לכותרת הניהול)',I(C,'brandLatin',{dir:'ltr'}))),imgF(C,'logo','לוגו (לא חובה – אחרת מופיע השם)',{max:500,png:true})),
  card('🌈 צבעים',grid(F('צבע ראשי',Col(T,'primary')),F('צבע משני',Col(T,'accent')),F('רקע',Col(T,'bg')),F('טקסט',Col(T,'ink')))),
  card('🔤 גופנים',grid(F('גופן כותרות',S(T,'head',FONTS)),F('גופן טקסט',S(T,'font',FONTS)))),
  card('🏠 ראש דף הבית',F('כותרת גדולה',I(C.hero,'title')),F('משפט מתחת',I(C.hero,'sub')),imgF(C.hero,'img','תמונת רקע (לא חובה)',{max:1800})))};
/* ----- תוכן ----- */
V.texts=()=>h('div',{},card('👩‍🍳 קצת עליי',Ck(C.about,'on','להציג בדף הבית',true),F('כותרת',I(C.about,'title')),F('טקסט',I(C.about,'text',{rows:5})),imgF(C.about,'img','תמונה (לא חובה)',{max:800})),
  card('📞 יצירת קשר',grid(F('וואטסאפ',I(C.contact,'wa',{dir:'ltr',ph:'0501234567'}),'מופיע ככפתור "שלחו לי הודעה"'),F('אימייל',I(C.contact,'email',{dir:'ltr'})),F('טלפון',I(C.contact,'phone',{dir:'ltr'})))),
  card('📤 שיתוף מתכון',F('הטקסט שמתווסף כשמשתפים בוואטסאפ',I(C.share,'text'))),
  card('🦶 תחתית האתר',F('טקסט בתחתית',I(C,'footer'))),
  card('♿ הצהרת נגישות',I(C.a11y,'text',{rows:4})));
/* ----- הגדרות ----- */
V.set=()=>{const out=h('div');
  out.append(card('🔎 גוגל ושיתוף',F('כותרת הלשונית',I(C.seo,'title')),F('תיאור לגוגל ולשיתוף',I(C.seo,'desc',{rows:3}))),cfCard());
  const np=h('input',{type:'password',placeholder:'סיסמה חדשה',autocomplete:'new-password'});
  out.append(card('🔒 סיסמת הניהול',row(np,btn('שמירה',async()=>{if(np.value.length<PWMIN)return toast('לפחות '+PWMIN+' תווים');C.set.pass=await mkPass(np.value);try{sessionStorage.setItem('rcp-auth',C.set.pass)}catch{}np.value='';changed();toast('✓ הסיסמה תיכנס לתוקף אחרי פרסום',4000)},'sm'))),
    card('💾 גיבוי',hint('מומלץ להוריד גיבוי מדי פעם – הוא כולל את כל המתכונים.'),row(btn('⬇ גיבוי כל התוכן',()=>download('recipes-backup-'+today()+'.json',JSON.stringify(C,null,1),'application/json'),'sm ghost'),
      btn('⬆ שחזור מגיבוי',()=>pickFiles('.json',false,async([f])=>{if(!f)return;try{const j=JSON.parse(await readFile(f,'text'));if(!j.brand||!Array.isArray(j.recipes))throw 0;if(!(await ask('להחליף את כל התוכן באתר בתוכן מהגיבוי?',{title:'שחזור מגיבוי',icon:'💾',ok:'כן, לשחזר',danger:true})))return;const pw=C.set.pass;C=norm(j);C.set.pass=pw;changed(true);pvLoad();toast('שוחזר ✓ – לא לשכוח לפרסם')}catch{toast('קובץ גיבוי לא תקין')}}),'sm ghost'),
      btn('⬇ index.html (העלאה ידנית)',()=>{download('index.html',bake(C),'text/html');toast('הורד ✓')},'sm ghost'),
      dirty()?btn('ביטול כל השינויים שלא פורסמו',async()=>{if(!(await ask('לבטל את כל השינויים שלא פורסמו?',{title:'ביטול שינויים',icon:'↩️',ok:'כן, לבטל',danger:true})))return;store.del('rcp-draft');C=norm(JSON.parse(PUB));HIST=null;changed(true);pvLoad()},'sm danger'):null)));
  if(DEV())out.append(...devCards());else out.append(h('p',{class:'ah',style:{textAlign:'center',marginTop:'20px'}},'גרסת ניהול v'+(window.__VER||'')));
  return out};

/* ----- דפי שיתוף (תמונה וכותרת יפות בוואטסאפ) ----- */
function sharePage(r,site){const at=v=>String(v||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  const img=r.img&&!/^data:/.test(r.img)?(/^https?:/.test(r.img)?r.img:site+r.img):site+'icons/icon-512.png',to='../#r='+encodeURIComponent(r.id),ti=r.title+' | '+(C.brand||'');
  return '<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+at(ti)+'</title>'+
    '<meta name="description" content="'+at(r.desc)+'"><meta property="og:type" content="article"><meta property="og:title" content="'+at(ti)+'"><meta property="og:description" content="'+at(r.desc||C.seo.desc)+'">'+
    '<meta property="og:image" content="'+at(img)+'"><meta property="og:url" content="'+at(site+'r/'+r.id+'.html')+'"><meta name="twitter:card" content="summary_large_image">'+
    '<link rel="canonical" href="'+at(site+'#r='+r.id)+'"><meta http-equiv="refresh" content="0;url='+at(to)+'"><scr'+'ipt>location.replace('+JSON.stringify(to)+')<\/scr'+'ipt></head>'+
    '<body style="font-family:sans-serif;text-align:center;padding:40px"><a href="'+at(to)+'">למתכון: '+at(r.title)+'</a></body></html>'}

/* ---------- developer area (#dev) ---------- */
const GHH=()=>({Authorization:'Bearer '+A.gh.t,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'});
const ghUrl=p=>'https://api.github.com/repos/'+encodeURIComponent(A.gh.o)+'/'+encodeURIComponent(A.gh.r)+'/contents/'+p.split('/').map(encodeURIComponent).join('/');
const adminFileName=()=>{let n=A.gh.an||(SITE?decodeURIComponent(location.pathname.split('/').pop()):'')||'';n=n.replace(/[?#].*$/,'');if(n&&!/\.html?$/i.test(n))n+='.html';return n};   // תמיד עם .html
const siteDir=()=>{const p=A.gh.p||'index.html';return p.includes('/')?p.slice(0,p.lastIndexOf('/')+1):''};
function devCards(){
  const g=(k,l,o={})=>{const i=h('input',{type:o.pw?'password':'text',dir:'ltr',value:A.gh[k]||'',placeholder:o.ph||'',autocomplete:'off',spellcheck:'false'});i.oninput=()=>{A.gh[k]=i.value.trim();saveA()};return F(l,i,o.hint)};
  const res=h('p',{class:'ah'}),sres=h('p',{class:'ah'});
  
  const ghC=devCard('🐙 פרסום ישיר לאתר (GitHub)',hint('הקוד שמור במאגר GitHub, ו-Cloudflare Pages / GitHub Pages מעלה אותו לאוויר. הפרטים נשמרים רק בדפדפן הזה.'),
    grid(g('o','owner',{ph:'my-user'}),g('r','repo',{ph:'chani-recipes'}),g('b','branch',{ph:'main'}),g('p','קובץ האתר',{ph:'index.html'}),g('an','שם קובץ הניהול',{ph:adminFileName()||'manage-xxxx.html',hint:'ריק = כמו הדף הזה'}),g('exp','תוקף הטוקן (YYYY-MM-DD)',{ph:'2027-12-01'})),g('t','טוקן (Fine-grained · Contents: Read and write)',{pw:1}),
    h('details',{},h('summary',{style:{cursor:'pointer',fontWeight:600,margin:'4px 0 8px'}},'איך יוצרים טוקן?'),h('ol',{class:'alist'},h('li',{},h('a',{href:'https://github.com/settings/personal-access-tokens/new',target:'_blank',rel:'noopener'},'github.com/settings/personal-access-tokens/new')),h('li',{},'Repository access ← Only select repositories ← מאגר האתר.'),h('li',{},'Permissions ← Repository permissions ← Contents: Read and write.'),h('li',{},'Generate token, מעתיקים ומדביקים כאן.'))),
    row(btn('בדיקת חיבור',async()=>{res.textContent='בודק…';try{const r=await tf('https://api.github.com/repos/'+encodeURIComponent(A.gh.o)+'/'+encodeURIComponent(A.gh.r),{headers:GHH()});const j=await r.json();
      if(r.ok){res.textContent=j.permissions&&j.permissions.push?'✓ מחובר עם הרשאת כתיבה ('+j.full_name+')':'✗ אין הרשאת כתיבה';const e=r.headers.get('github-authentication-token-expiration');if(e&&!A.gh.exp){A.gh.exp=e.slice(0,10);saveA()}}else res.textContent='✗ '+(r.status===401?'הטוקן לא תקין':r.status===404?'המאגר לא נמצא':'שגיאה '+r.status)}catch{res.textContent='✗ אין תקשורת'}tell(res.textContent,{title:'בדיקת חיבור ל-GitHub',icon:res.textContent[0]==='✓'?'✅':'⚠️'})},'sm'),btn('🚀 פרסום עכשיו',publish,'sm pri')));
  return[ghC,genCard(),zipCard()]}
function genCard(){
  const v={label:C.brand||'',admin:SITE?location.href.replace(/#.*$/,''):'',pw:'',pw2:''},st=h('p',{class:'ah'}),out=h('div');
  const f=(k,l,o={})=>{const i=h('input',{type:o.pw?'password':'text',dir:o.rtl?null:'ltr',value:v[k],autocomplete:'off'});i.oninput=()=>v[k]=i.value;return F(l,i,o.hint)};
  return devCard('🔐 יצירת קובץ חיבור ללקוח',hint('יוצר קובץ / קישור מוצפן עם החיבורים שמוגדרים כאן עכשיו (GitHub). הלקוח טוען אותו בניהול עם סיסמה – והכול מתחבר.'),
    grid(f('label','שם לזיהוי',{rtl:1}),f('admin','כתובת הניהול',{hint:'הקישור יפתח ישר את הניהול עם החיבור'}),f('pw','סיסמה לקובץ (8+ תווים)',{pw:1}),f('pw2','שוב, לאימות',{pw:1})),
    row(btn('🔐 יצירה',async()=>{const miss=[[ghOK(),'פרטי GitHub']].filter(x=>!x[0]).map(x=>x[1]);
      if(miss.length&&!(await ask('חסר: '+miss.join(', ')+'. ליצור בכל זאת?',{title:'חסרים פרטים',icon:'⚠️'})))return;if(v.pw.length<8)return st.textContent='✗ סיסמה של 8 תווים לפחות';if(v.pw!==v.pw2)return st.textContent='✗ הסיסמאות לא תואמות';
      st.textContent='מצפין…';try{const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await kdf(v.pw,salt,'encrypt');
        const P={label:v.label,admin:v.admin,o:A.gh.o,r:A.gh.r,b:A.gh.b||'main',p:A.gh.p||'index.html',an:A.gh.an||'',t:A.gh.t,exp:A.gh.exp||'',made:new Date().toISOString().slice(0,10)};
        const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(P)));
        const file=JSON.stringify({bkconf:1,label:v.label||A.gh.r,it:IT,salt:b64e(salt),iv:b64e(iv),ct:b64e(ct)}),nm=(v.label||A.gh.r||'recipes').replace(/[\\/:*?"<>|]+/g,'').trim();
        const bu=btoa(unescape(encodeURIComponent(file))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),ad=v.admin.replace(/#.*$/,''),link=ad?ad+'#bk='+bu:'';
        const lk=h('input',{type:'text',dir:'ltr',readonly:true,value:link||'(בלי כתובת ניהול אין קישור)'});
        out.replaceChildren(lk,row(link?btn('🔗 העתקת הקישור',()=>navigator.clipboard.writeText(link).then(()=>toast('הועתק ✓')),'sm'):null,
          link?btn('⬇ קובץ פתיחה (לחיצה כפולה)',()=>{const L=JSON.stringify(link).replace(/</g,'\\u003c'),t=nm.replace(/[<&>"]/g,'');download('פתיחת-ניהול-'+nm+'.html','<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>פתיחת הניהול – '+t+'</title><style>body{font:18px system-ui,Arial,sans-serif;background:#eef6f9;color:#1d2a33;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center}a{display:inline-block;margin-top:14px;background:#e41b3b;color:#fff;padding:12px 22px;border-radius:12px;text-decoration:none}</style></head><body><div><div style="font-size:44px">🔐</div><p>פותח את הניהול של '+t+'…</p><a id="go" href="#">אם לא נפתח – לחצו כאן</a></div><script>var L='+L+';document.getElementById("go").href=L;location.replace(L);<\/script></body></html>','text/html')},'sm ghost'):null,
          btn('⬇ קובץ ‎.bkconf‎',()=>download('חיבור-'+nm+'.bkconf',file,'application/json'),'sm ghost')));
        st.textContent='✓ מוכן. שולחים ללקוח את הקישור (או את הקובץ), ואת הסיסמה אומרים בטלפון.'}catch(e){st.textContent='✗ '+e.message}},'sm pri'),
      btn('📂 פתיחת קובץ קיים',()=>cfModal(),'sm ghost')),st,out)}
/* code update from a zip (new version of the site) */
async function readZip(buf){
  const dv=new DataView(buf),u8=new Uint8Array(buf);let e=-1;
  for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-70000);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break}}
  if(e<0)throw new Error('זה לא קובץ zip תקין');
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const out=[];
  for(let k=0;k<n;k++){if(dv.getUint32(p,true)!==0x02014b50)throw new Error('zip פגום');
    const meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el_=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);
    const name=new TextDecoder().decode(u8.subarray(p+46,p+46+nl));p+=46+nl+el_+cl;if(name.endsWith('/'))continue;
    const ln=dv.getUint16(lo+26,true),le=dv.getUint16(lo+28,true),st=lo+30+ln+le,raw=u8.subarray(st,st+csz);let data;
    if(meth===0)data=raw;else if(meth===8){if(typeof DecompressionStream==='undefined')throw new Error('הדפדפן לא תומך בפתיחת zip');data=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}else continue;
    out.push({name,data})}return out}
function zipCard(){const st=h('p',{class:'ah'});
  return devCard('📦 עדכון קוד האתר מקובץ zip',hint('בוחרים את ה-zip של הגרסה החדשה. האתר ודף הניהול מתעדכנים ב-GitHub, וכל התוכן נשמר (שדות חדשים מקבלים ערכי ברירת מחדל).'),
    row(btn('📦 בחירת קובץ zip',()=>pickFiles('.zip',false,async([f])=>{if(!f)return;if(!ghOK())return toast('קודם ממלאים פרטי GitHub');
      let files;try{files=await readZip(await readFile(f,'buf'))}catch(e){return toast(e.message||'הקריאה נכשלה')}
      const base=n=>n.split('/').pop(),top=files.filter(x=>!/(^|\/)source\//.test(x.name));
      const dec=u=>new TextDecoder().decode(u),idx=top.find(x=>base(x.name)==='index.html'),adm=top.find(x=>/^manage-.*\.html$/.test(base(x.name))),hdr=top.find(x=>base(x.name)==='_headers');
      if(!idx)return toast('לא נמצא index.html בתוך ה-zip');const it=dec(idx.data);if(!DATA_RX.test(it)||!it.includes('id="main"'))return toast('index.html בקובץ לא נראה כמו האתר');
      const at=adm?dec(adm.data):'';if(adm&&!at.includes('window.__SITE'))return toast('קובץ הניהול ב-zip לא תקין');const aname=adminFileName()||(adm?base(adm.name):'');
      if(!(await ask('לעדכן את קוד האתר?\nקבצים: '+['index.html',adm?aname:null,hdr?'_headers':null].filter(Boolean).join(', ')+'\nכל התוכן נשמר.',{title:'עדכון קוד האתר',icon:'📦',ok:'כן, לעדכן'})))return;
      ghst('📦 מעדכן את קוד האתר…');
      try{let def={};try{def=JSON.parse(DATA_RX.exec(it)[2])}catch{}mergeDefaults(C,def);
        window.__SITE=it.replace(DATA_RX,(m,a,c,e)=>a+e);const d=clone(C);d._v=Date.now();const files2=await extractMedia(d);await uploadMedia(files2,ghst);
        await ghPut(A.gh.p||'index.html',bake(d),'עדכון קוד האתר מקובץ zip');
        if(adm){const cj=JSON.stringify(d).replace(/<\//g,'<\\/');await ghPut(siteDir()+aname,at.replace(DATA_RX,(m,a,c,e)=>a+cj+e),'עדכון דף הניהול מקובץ zip')}
        if(hdr)await ghPut(siteDir()+'_headers',dec(hdr.data),'עדכון כותרות אבטחה');
        const u8b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
        const pre=idx.name.slice(0,idx.name.length-'index.html'.length),rel=n=>n.startsWith(pre)?n.slice(pre.length):n;
        for(const f of top.filter(x=>/^(sw\.js|manifest\.webmanifest|icons\/[^/]+\.png|vendor\/[^/]+\.js)$/.test(rel(x.name)))){const r=rel(f.name);ghst('📦 מעלה '+r+'…');await ghPut(siteDir()+r,u8b64(f.data),'קובץ אפליקציה',true)}
        C=d;PUB=JSON.stringify(C);store.del('rcp-draft');updDirty();
        let extra='';
        ghst('');tell('האתר ודף הניהול עודכנו. תוך דקה-שתיים האתר יתעדכן – ואז מרעננים את הניהול (F5).'+(extra?'\n\n'+extra:''),{title:'העדכון הצליח',icon:'🎉'})}catch(e){ghst('');tell(String(e.message||e),{title:'העדכון נכשל',icon:'⚠️'})}}),'sm pri')))}

/* ---------- publish ---------- */
async function ghJson(r,step){const t=await r.text();try{return JSON.parse(t)}catch(e){
  throw new Error('תשובה לא צפויה מ-GitHub ('+step+', קוד '+r.status+'). '+(/^\s*</.test(t)?'התקבל דף אינטרנט במקום נתונים – כנראה סינון האינטרנט או פרוקסי חסמו את הבקשה. נסו שוב, או בקשו מספק הסינון לאשר את api.github.com.':''))}}
async function ghPut(path,text,msg,isB64){
  const br=A.gh.b||'main';let sha;
  const g=await tf(ghUrl(path)+'?ref='+encodeURIComponent(br)+'&_='+Date.now(),{headers:GHH(),cache:'no-store'});
  if(g.ok)sha=(await ghJson(g,'קריאת '+path)).sha;else if(g.status===401||g.status===403)throw new Error('אין הרשאה (בודקים את החיבור)');else if(g.status!==404)throw new Error('שגיאה '+g.status);
  const by=isB64?null:new TextEncoder().encode(text);let content=text;if(!isB64){let s='';for(let i=0;i<by.length;i+=0x8000)s+=String.fromCharCode.apply(null,by.subarray(i,i+0x8000));content=btoa(s)}
  for(let k=0;k<3;k++){const r=await tf(ghUrl(path),{method:'PUT',headers:{...GHH(),'Content-Type':'application/json'},body:JSON.stringify({message:msg,content,branch:br,...(sha?{sha}:{})})},90000);
    if(r.ok)return;if(r.status===409&&k<2){await sl(1500);const g2=await tf(ghUrl(path)+'?ref='+encodeURIComponent(br)+'&_='+Date.now(),{headers:GHH(),cache:'no-store'});if(g2.ok)sha=(await ghJson(g2,'קריאת '+path)).sha;continue}
    const j=await r.json().catch(()=>({}));throw new Error(r.status===404?'המאגר או ה-branch לא נמצאו':r.status+' '+(j.message||''))}}
async function sha1(s){return hex(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(s))).slice(0,16)}
const EXT={'video/mp4':'mp4','video/webm':'webm','model/gltf-binary':'glb','image/png':'png','image/jpeg':'jpg','image/svg+xml':'svg','image/webp':'webp','image/gif':'gif','font/woff2':'woff2','font/woff':'woff','font/ttf':'ttf','font/otf':'otf','application/font-woff':'woff','application/x-font-ttf':'ttf','application/x-font-otf':'otf','application/vnd.ms-opentype':'otf'};
async function extractMedia(d){const files=new Map(),jobs=[];
  const walk=o=>{for(const k in o){const v=o[k];if(typeof v==='string'&&v.startsWith('data:')&&v.length>4000&&k!=='svg'){jobs.push((async()=>{const m=/^data:([^;,]*)(;base64)?,/.exec(v);if(!m||!m[2])return;
      const name='media/'+await sha1(v)+'.'+(EXT[m[1]]||(k==='data'?'font':'bin'));files.set(siteDir()+name,v.slice(v.indexOf(',')+1));o[k]=name})())}else if(v&&typeof v==='object')walk(v)}};
  walk(d);await Promise.all(jobs);return files}
async function uploadMedia(files,say){if(!files.size)return;const have=new Set();
  try{const r=await tf(ghUrl(siteDir()+'media')+'?ref='+encodeURIComponent(A.gh.b||'main')+'&_='+Date.now(),{headers:GHH(),cache:'no-store'});if(r.ok)(await r.json()).forEach(x=>have.add(siteDir()+'media/'+x.name))}catch{}
  const todo=[...files].filter(f=>!have.has(f[0]));let n=0;for(const [nm,b] of todo){say('מעלה קובץ '+(++n)+' מתוך '+todo.length+'…');await ghPut(nm,b,'קובץ מדיה',true)}}
let publishing=false;
async function publish(){
  if(!ghOK()){dialog('🚀','איך מפרסמים?',DEV()?'ממלאים פרטי GitHub בהגדרות (אזור המפתח), או מורידים index.html ומעלים ידנית.':'כדי לפרסם בלחיצה – טוענים פעם אחת את קובץ החיבור שקיבלתם מהמפתח. אפשר גם להוריד את הקובץ index.html ולהעלות אותו ידנית.',
    [[DEV()?'להגדרות':'📄 טעינת קובץ חיבור','pri',()=>{if(DEV())go('set');else cfModal()}],['⬇ הורדת index.html','ghost',()=>download('index.html',bake(C),'text/html')],['ביטול','ghost']]);return}
  const n=cfDays();if(n!=null&&n<0)return toast('תוקף החיבור פג – טוענים קובץ חיבור חדש',5000);
  if(!dirty()&&!(await ask('אין שינויים חדשים. לפרסם בכל זאת?',{title:'פרסום',icon:'🚀',ok:'לפרסם'})))return;
  if(publishing)return;publishing=true;$$('.a-pub').forEach(b=>b.disabled=true);
  try{
    const d=clone(C);d._v=Date.now();d._s=d._v.toString(36);
    ghst('מכין…');const files=await extractMedia(d);await uploadMedia(files,ghst);
    if(SITE){const pg={},todo=[];for(const r of d.recipes||[]){if(r.on===false||!r.title)continue;const html=sharePage(r,SITE),hs=await sha1(html);pg[r.id]=hs;if((C._pg||{})[r.id]!==hs)todo.push([r,html])}
      let n=0;for(const [r,html] of todo){ghst('יוצר קישורי שיתוף '+(++n)+'/'+todo.length+'…');await ghPut(siteDir()+'r/'+r.id+'.html',html,'דף שיתוף: '+r.title)}d._pg=pg}
    const t=bake(d);if(!t.includes(d._s)||!/<\/html>\s*$/.test(t)||!t.includes('id="main"'))throw new Error('הקובץ שנוצר נראה שגוי – לא נשלח');
    ghst('שומר גיבוי…');const pth=A.gh.p||'index.html';
    try{const r=await tf(ghUrl(pth)+'?ref='+encodeURIComponent(A.gh.b||'main')+'&_='+Date.now(),{headers:GHH(),cache:'no-store'});if(r.ok){const j=await ghJson(r,'גיבוי');if(j.content&&j.encoding==='base64'){const z=new Date();await ghPut('backup/'+pth.replace(/\.html?$/,'')+'-'+z.getFullYear()+pad(z.getMonth()+1)+pad(z.getDate())+'-'+pad(z.getHours())+pad(z.getMinutes())+'.html',j.content.replace(/\s/g,''),'גיבוי לפני עדכון',true)}}}catch{}
    ghst('מעדכן את האתר…');await ghPut(pth,t,'עדכון מהניהול');
    C=d;PUB=JSON.stringify(C);store.del('rcp-draft');updDirty();rev++;
    if(!SITE){ghst('');toast('✓ נשמר. האתר יתעדכן תוך דקה-שתיים',5000);return}
    let live=false;for(let k=0;k<15&&!live;k++){ghst('✓ נשמר · בודק שהאתר התעדכן ('+(k+1)+')…');await sl(k?8000:4000);try{const x=await tf(SITE+'?v='+Date.now(),{cache:'no-store'},10000);if(x.ok&&(await x.text()).includes(d._s))live=true}catch{}}
    ghst(live?'🎉 האתר התעדכן!':'נשמר. האתר יתעדכן בדקות הקרובות.');setTimeout(()=>ghst(''),8000);
  }catch(e){ghst('');dialog('⚠️','הפרסום נכשל',String(e.message||e)+(/הרשאה|401|403/.test(String(e.message))?' – כנראה שתוקף החיבור פג. טוענים קובץ חיבור חדש.':' נסו שוב בעוד רגע.'),[['הבנתי','pri']])}
  finally{publishing=false;$$('.a-pub').forEach(b=>b.disabled=false)}}

/* ---------- search ---------- */
let SIDX=null;
const SYN=[['וואטסאפ','ווטסאפ','whatsapp','טלפון','נייד'],['לוגו','סמל העסק'],['פונט','גופן','פונטים','גופנים','כתב'],['צבע','צבעים','גוון'],['מחיר','מחירים','תמחור','עלות','הנחה'],['משלוח','אספקה','איסוף','כתובת'],['תמונה','תמונות','גלריה','עבודות'],['סיסמה','כניסה','סיסמא'],['נגישות','תקנון','פרטיות','משפטי'],['סמל','סמלים','אייקון','קישוט','לב','כוכב'],['כותרת','פתיח','ראש','קשת'],['מייל','אימייל','דואר'],['חיבור','קובץ חיבור','פרסום']];
const snorm=s=>String(s||'').toLowerCase().replace(/[^\u0590-\u05FFa-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const stem=w=>w.length>=4?w.replace(/(ים|ות|ה|ת|י)$/,''):w;
function sExpand(w){const r=[w],sw=stem(w);if(sw!==w)r.push(sw);SYN.forEach(g=>{if(g.some(x=>x===w||stem(x)===sw||(w.length>=3&&x.startsWith(w))))g.forEach(x=>r.includes(x)||r.push(x))});return r}
const cardTitle=c=>{const t=c.querySelector(':scope > h4, :scope > summary');return t?t.textContent.trim():''};
const sItems=c=>[...c.querySelectorAll('.af, .ack, .abtn')].filter(e=>!e.closest('.aitem'));
function sBuild(){const out=[];TABS.filter(t=>!['home','recipes'].includes(t[0])).forEach(([t,tl])=>{let el;try{el=V[t]()}catch{return}
  [...el.children].forEach((c,ci)=>{const ct=cardTitle(c);if(!ct)return;const tln=tl.replace(/^\S+\s/,'');out.push({t,ci,ei:-1,label:ct,path:tln,k:snorm(ct+' '+tln)});
    sItems(c).forEach((e,ei)=>{let label='',hn='';if(e.classList.contains('af')){label=(e.querySelector('.al')||{}).textContent||'';hn=[...e.querySelectorAll(':scope > small.ah')].map(x=>x.textContent).join(' ')}else label=e.textContent;
      label=label.trim();if(!label||label.length<3)return;out.push({t,ci,ei,label:label.slice(0,90),path:tln+' › '+ct.slice(0,40),hint:hn.slice(0,140),k:snorm(label+' '+ct+' '+hn)})})})});return out}
function sFind(q){q=snorm(q);if(q.length<2)return[];if(!SIDX)SIDX=sBuild();const W=q.split(' ').filter(Boolean).map(w=>[w,sExpand(w)]);
  return SIDX.map(it=>{let sc=0;const lab=snorm(it.label);for(const [w,ex] of W){let best=0;for(const x of ex){const own=x===w||x===stem(w);if(lab.startsWith(x))best=Math.max(best,own?12:8);else if(lab.includes(x))best=Math.max(best,own?9:6);else if(it.k.includes(x))best=Math.max(best,own?4:2)}if(!best)return null;sc+=best}return[sc+(it.ei<0?1:0),it]}).filter(Boolean).sort((a,b)=>b[0]-a[0]).slice(0,12).map(x=>x[1])}
function sJump(it){go(it.t);requestAnimationFrame(()=>{const body=$('.abody'),inner=body&&body.querySelector(':scope > .ainner > div');if(!inner)return;const cards=[...inner.children].filter(c=>cardTitle(c));
  const lab=(SIDX.find(z=>z.t===it.t&&z.ci===it.ci&&z.ei<0)||{}).label;const c=cards.find(x=>cardTitle(x)===lab)||cards[0];if(!c)return;if(c.tagName==='DETAILS')c.open=true;
  const tgt=it.ei>=0?sItems(c)[it.ei]:c,x=tgt||c;x.scrollIntoView({block:x===c?'start':'center'});x.classList.remove('a-hl');void x.offsetWidth;x.classList.add('a-hl');
  const f=x.matches('input,textarea,select,button')?x:x.querySelector('input:not([type=file]),textarea,select');if(f)try{f.focus({preventScroll:true})}catch{}})}
function sBox(){const inp=h('input',{type:'search',class:'asrch-in',placeholder:'🔍 חיפוש הגדרה… (למשל: לוגו, צבע, וואטסאפ, סיסמה)','aria-label':'חיפוש הגדרות',autocomplete:'off'}),res=h('div',{class:'asrch-res',role:'listbox'}),w=h('div',{class:'asrch'},inp,res);let L=[],k=0;
  const draw=()=>{res.replaceChildren(...(L.length?L.map((it,i)=>h('button',{type:'button',class:'asrch-it'+(i===k?' on':''),role:'option',onmousedown:e=>{e.preventDefault();goIt(it)}},h('b',{},it.label),h('small',{},it.path),it.hint?h('span',{},it.hint):null)):inp.value.trim().length>=2?[h('div',{class:'asrch-no'},'לא נמצאה הגדרה כזו. נסו מילה אחרת.')]:[]));w.classList.toggle('open',!!res.children.length)};
  const goIt=it=>{inp.value='';L=[];draw();inp.blur();sJump(it)};
  inp.oninput=()=>{L=sFind(inp.value);k=0;draw()};inp.onfocus=()=>{if(inp.value)inp.oninput()};inp.onblur=()=>setTimeout(()=>w.classList.remove('open'),150);
  inp.onkeydown=e=>{if(e.key==='ArrowDown'){k=Math.min(L.length-1,k+1);draw();e.preventDefault()}else if(e.key==='ArrowUp'){k=Math.max(0,k-1);draw();e.preventDefault()}else if(e.key==='Enter'&&L[k]){goIt(L[k]);e.preventDefault()}else if(e.key==='Escape'){inp.value='';L=[];draw();inp.blur()}};
  return w}

/* ---------- shell ---------- */
let MAIN=null;
function go(t){tab=t;try{history.replaceState(null,'','#'+t+(DEV()?'&dev':''))}catch{}panel();const b=$('.abody');if(b)b.scrollTop=0;pvGo(t)}
function tabsBadge(){}
function panel(){
  if(!authed)return;const body0=$('.abody'),y=body0?body0.scrollTop:0,same=panel._t===tab;
  if(!MAIN){MAIN=h('div',{class:'a-main'});document.body.replaceChildren(h('div',{class:'adm'+(pvOn?' pv-on':'')},MAIN,pvBuild()),h('div',{id:'toast',role:'status'}));if(pvOn)pvLoad()}
  const content=V[tab](),body=h('div',{class:'abody'},h('div',{class:'ainner'},content));
  const cards=[...content.children].filter(c=>c.matches('.acard')&&cardTitle(c));
  if(cards.length>=3){const nav=h('div',{class:'ajump'},h('div',{class:'ainner'},cards.map(cd=>{const t=cardTitle(cd);return h('button',{type:'button',onclick:()=>{if(cd.tagName==='DETAILS')cd.open=true;cd.scrollIntoView({behavior:'smooth',block:'start'});cd.classList.remove('aflash');void cd.offsetWidth;cd.classList.add('aflash')}},t.length>26?t.slice(0,25)+'…':t)})));
    body.prepend(nav);body.addEventListener('scroll',()=>{const bt=nav.querySelectorAll('button'),top=body.getBoundingClientRect().top+nav.offsetHeight+90;let k=0;cards.forEach((cd,i)=>{if(cd.getBoundingClientRect().top<=top)k=i});bt.forEach((x,i)=>x.classList.toggle('on',i===k))},{passive:true});setTimeout(()=>body.dispatchEvent(new Event('scroll')))}
  const lg=String(C.brandLatin||'CHANI'),kk=lg.length>3?lg.length-3:Math.ceil(lg.length/2);
  MAIN.replaceChildren(h('div',{class:'ahead'},h('div',{class:'ainner'},
    h('div',{class:'arow sp'},h('span',{class:'atitle'},h('span',{class:'lg'},h('b',{},lg.slice(0,kk)),h('i',{},lg.slice(kk))),h('span',{class:'ahide-m'},'ניהול האתר'),h('code',{title:'גרסת הניהול'},'v'+(window.__VER||'')),DEV()?h('code',{},'dev'):null),
      h('div',{class:'arow'},btn('↶',()=>undo(-1),'sm ghost a-undo'),btn('↷',()=>undo(1),'sm ghost a-redo'),btn('👁',()=>pvSet(!pvOn),'sm ghost'),btn('🚀 פרסום לאתר',publish,'pri sm a-pub'),SITE?h('a',{class:'abtn sm ghost ahide-m',href:SITE,title:'לאתר'},'↗'):null,btn('יציאה',()=>{try{sessionStorage.removeItem('rcp-auth')}catch{}location.reload()},'sm ghost ahide-m'))),
    sBox(),h('div',{class:'arow sp'},h('span',{class:'a-dirty'}),h('span',{class:'ghst'})),
    h('div',{class:'atabs',role:'tablist'},TABS.map(([k,l])=>h('button',{type:'button',role:'tab','aria-selected':tab===k,'data-t':k,class:tab===k?'on':'',onclick:()=>{if(k==='recipes')REDIT=null;go(k)}},l))))),body);
  body.scrollTop=same?y:0;panel._t=tab;updDirty();updUndo();tabsBadge();if(!HIST)histPush()}
function start(){
  tab=(location.hash.match(/^#(\w+)/)||[])[1]||'home';if(!TABS.some(t=>t[0]===tab))tab='home';
  authed=true;panel();
  let skip=false;try{skip=sessionStorage.getItem('rcp-cfskip')==='1'}catch{}
  if(CFP)setTimeout(()=>cfModal(false,CFP),400);else if(!ghOK()&&!skip&&!DEV())setTimeout(()=>cfModal(true),700);
}
addEventListener('keydown',e=>{if(!authed)return;const m=e.ctrlKey||e.metaKey;if(!m)return;const k=e.key.toLowerCase();
  if(k==='k'||k==='ל'||e.code==='KeyK'){const i=$('.asrch-in');if(i){e.preventDefault();i.focus();i.select()}}
  else if((k==='z'||e.code==='KeyZ')&&!/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||'')){e.preventDefault();undo(e.shiftKey?1:-1)}
  else if(k==='s'||e.code==='KeyS'){e.preventDefault();publish()}});
addEventListener('beforeunload',e=>{if(authed&&dirty()&&!store.get('rcp-draft')){e.preventDefault();e.returnValue=''}});

(async()=>{document.body.replaceChildren(h('div',{class:'alogin-w'},h('div',{class:'alogin'},h('div',{class:'abig'},'🍳'),h('h3',{},'טוען את הניהול…'))),h('div',{id:'toast',role:'status'}));
  await loadData();login()})();
})();
