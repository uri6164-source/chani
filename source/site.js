(()=>{
'use strict';
/* =================== המטבח של חני – האתר =================== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const el=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){const v=a[k];if(v==null||v===false)continue;if(k==='text')e.textContent=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on')&&typeof v==='function')e.addEventListener(k.slice(2),v);else if(k==='style'&&typeof v==='object')Object.assign(e.style,v);else e.setAttribute(k,v===true?'':v)}
  c.flat(9).forEach(x=>{if(x==null||x===false||x==='')return;e.append(x.nodeType?x:document.createTextNode(String(x)))});return e};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const PREVIEW=!!window.__RCP_PREVIEW;
let D=JSON.parse($('#site-data').textContent);
let toastT;function toast(m,ms=2600){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms)}
const media=u=>u||'';
const base=()=>location.href.split('#')[0].split('?')[0];

/* ---------- עזרי חיפוש בעברית ---------- */
const FIN={'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'};
const norm=s=>String(s||'').replace(/[֑-ׇ]/g,'').replace(/[ךםןףץ]/g,c=>FIN[c]).toLowerCase().replace(/[״"׳'`]/g,'').replace(/[^א-תa-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const PFX=/^[והבלמשכ]{1,2}(?=[א-ת]{3})/;
const SYN=[['עוגה','עוגות','עוגת'],['עוגיה','עוגיות','עוגיית'],['חלה','חלות','חלת'],['מרק','מרקים','מרקי'],['סלט','סלטים','סלטי'],['עוף','עופות','פרגית','חזה'],['בשר','בשרי','בקר'],['שוקולד','קקאו'],['פרווה','פרוה'],['חלבי','גבינה','גבינות'],['ללא גלוטן','בלי גלוטן'],['קל','פשוט','מהיר','קלה']];
function wordsOf(q){return norm(q).split(' ').filter(Boolean).map(w=>{const set=new Set([w]);const s=w.replace(PFX,'');if(s!==w)set.add(s);SYN.forEach(g=>{const n=g.map(norm);if(n.some(x=>x===w||x===s))n.forEach(x=>set.add(x))});return[...set]})}
function idxOf(r){if(r._k&&r._kv===r.title+r.ingr+r.desc+(r.tags||[]).join())return r._k;
  const cats=(r.cats||[]).map(id=>(D.cats.find(c=>c.id===id)||{}).name||'').join(' ');
  r._k={t:norm(r.title),g:norm(cats+' '+(r.tags||[]).join(' ')+' '+(r.kosher||'')),i:norm(r.ingr),d:norm(r.desc+' '+r.steps+' '+(r.tips||''))};r._kv=r.title+r.ingr+r.desc+(r.tags||[]).join();return r._k}
function score(r,W){if(!W.length)return 1;const k=idxOf(r);let s=0;for(const alts of W){let b=0;for(const w of alts){const re=new RegExp('(^| )'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  if(re.test(k.t))b=Math.max(b,10);else if(k.t.includes(w))b=Math.max(b,6);else if(re.test(k.g))b=Math.max(b,5);else if(re.test(k.i))b=Math.max(b,4);else if(k.i.includes(w)&&w.length>2)b=Math.max(b,2);else if(re.test(k.d))b=Math.max(b,1)}
  if(!b)return 0;s+=b}return s}

/* ---------- נתונים ---------- */
const recs=()=>(D.recipes||[]).filter(r=>r.on!==false&&r.title);
const recById=id=>(D.recipes||[]).find(r=>r.id===id);
const catById=id=>(D.cats||[]).find(c=>c.id===id);
const cats=()=>(D.cats||[]).filter(c=>c.on!==false&&c.name);
const KOS={'בשרי':'meat','חלבי':'dairy','פרווה':'parve'};
const mins=m=>{m=+m||0;if(!m)return'';if(m<60)return m+' דק׳';const h=Math.floor(m/60),r=m%60;return (h===1?'שעה':h===2?'שעתיים':h+' שעות')+(r?' ו-'+r+' דק׳':'')};
const total=r=>(+r.prep||0)+(+r.cook||0);
let FAV=new Set(store.get('rcp-fav')||[]),LIST=store.get('rcp-list')||[],SEEN=store.get('rcp-seen')||[];
const saveFav=()=>{store.set('rcp-fav',[...FAV]);cnts()},saveList=()=>{store.set('rcp-list',LIST);cnts()};
function cnts(){const f=$('#favCnt'),l=$('#listCnt'),nl=LIST.filter(x=>!x.done).length;f.hidden=!FAV.size;f.textContent=FAV.size;l.hidden=!nl;l.textContent=nl}
function toggleFav(r,btn){if(FAV.has(r.id)){FAV.delete(r.id);toast('הוסר מהמועדפים')}else{FAV.add(r.id);toast('❤️ נשמר במועדפים')}saveFav();if(btn)btn.replaceWith(favBtn(r,btn.classList.contains('big')))}
const favBtn=(r,big)=>{const on=FAV.has(r.id);const b=el('button',{type:'button',class:'fav'+(on?' on':'')+(big?' big':''),'aria-pressed':String(on),'aria-label':on?'הסרה מהמועדפים':'שמירה במועדפים',title:on?'במועדפים':'שמירה במועדפים',onclick:e=>{e.preventDefault();e.stopPropagation();toggleFav(r,b)}},on?'❤️':'🤍',big?(on?' במועדפים':' למועדפים'):'');return b};

/* ---------- כמויות: הגדלה והקטנה של מתכון ---------- */
const UF={'½':.5,'⅓':1/3,'⅔':2/3,'¼':.25,'¾':.75,'⅛':.125};
function parseQ(line){let m=/^\s*(\d+(?:[.,]\d+)?)\s+(\d+)\/(\d+)(?=\s)/.exec(line);if(m)return{q:+m[1].replace(',','.')+m[2]/m[3],len:m[0].length};
  m=/^\s*(\d+)\/(\d+)(?=\s|$)/.exec(line);if(m)return{q:m[1]/m[2],len:m[0].length};
  m=/^\s*(\d+(?:[.,]\d+)?)\s*([½⅓⅔¼¾⅛])?/.exec(line);if(m&&m[1])return{q:+m[1].replace(',','.')+(m[2]?UF[m[2]]:0),len:m[0].length};
  m=/^\s*([½⅓⅔¼¾⅛])/.exec(line);if(m)return{q:UF[m[1]],len:m[0].length};
  m=/^\s*(חצי|רבע|שליש)(?=\s)/.exec(line);if(m)return{q:{'חצי':.5,'רבע':.25,'שליש':1/3}[m[1]],len:m[0].length};return null}
function fmtQ(q){if(q>=10)return String(Math.round(q));const w=Math.floor(q),f=q-w;const F=[[0,''],[.125,'⅛'],[.25,'¼'],[1/3,'⅓'],[.5,'½'],[2/3,'⅔'],[.75,'¾'],[1,'']];
  let best=F[0];F.forEach(x=>{if(Math.abs(f-x[0])<Math.abs(f-best[0]))best=x});const W=w+(best[0]===1?1:0);
  if(Math.abs(f-best[0])>.06)return String(Math.round(q*10)/10);return (W?String(W):'')+(best[1]?(W?' ':'')+best[1]:'')||'0'}
function scaleLine(line,k){if(k===1)return line;const p=parseQ(line);if(!p)return line;return fmtQ(p.q*k)+' '+line.slice(p.len).replace(/^\s*/,'')}
function ingrSections(r){const out=[];let cur={t:'',items:[]};out.push(cur);
  String(r.ingr||'').split('\n').map(s=>s.trim()).forEach(s=>{if(!s)return;if(/[:：]$/.test(s)&&!parseQ(s)){cur={t:s.replace(/[:：]$/,''),items:[]};out.push(cur)}else cur.items.push(s)});return out.filter(x=>x.items.length||x.t)}
function stepList(r){const out=[];let sec='';String(r.steps||'').split('\n').map(s=>s.trim()).forEach(s=>{if(!s)return;if(/[:：]$/.test(s)&&s.length<40){sec=s.replace(/[:：]$/,'');out.push({h:sec});return}out.push({t:s.replace(/^\d+[.)]\s*/,'')})});return out}

/* ---------- טיימרים מתוך שלבי ההכנה ---------- */
function timesIn(t){const o=[],seen=new Set(),add=(m,l)=>{if(m>0&&m<=600&&!seen.has(m)){seen.add(m);o.push({m,l})}};
  t.replace(/(\d+(?:[.,]\d+)?)\s*(?:עד\s*\d+\s*)?(דקות|דק׳|דק'|דקה)/g,(x,n)=>{add(Math.round(+n.replace(',','.')),n+' דק׳')});
  t.replace(/(\d+(?:[.,]\d+)?)\s*(שעות|שעה)/g,(x,n)=>{add(Math.round(+n.replace(',','.')*60),n+' שעות')});
  if(/שעה וחצי/.test(t))add(90,'שעה וחצי');else if(/חצי שעה/.test(t))add(30,'חצי שעה');else if(/רבע שעה/.test(t))add(15,'רבע שעה');else if(/(^|\s)שעתיים/.test(t))add(120,'שעתיים');else if(/(^|[\sכ])שעה(?!\s*וחצי)/.test(t)&&!o.length)add(60,'שעה');return o}
let TM=[],tmI=null,AC=null;
function beep(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();[0,.35,.7].forEach(d=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=880;g.gain.setValueAtTime(.25,AC.currentTime+d);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d+.3);o.connect(g).connect(AC.destination);o.start(AC.currentTime+d);o.stop(AC.currentTime+d+.32)})}catch(e){}try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch(e){}}
function addTimer(m,label){TM.push({id:Date.now(),end:Date.now()+m*60000,label});drawTimers();if(!tmI)tmI=setInterval(drawTimers,1000);toast('⏲ טיימר הופעל: '+label)}
function drawTimers(){const box=$('#timers');const now=Date.now();box.replaceChildren(...TM.map(t=>{const left=Math.max(0,Math.round((t.end-now)/1000)),done=!left;
    if(done&&!t.rang){t.rang=true;beep();toast('⏰ הזמן נגמר: '+t.label,6000)}
    return el('div',{class:'tmr'+(done?' done':'')},el('b',{text:done?'⏰ נגמר!':Math.floor(left/60)+':'+String(left%60).padStart(2,'0')}),el('span',{text:t.label}),el('button',{type:'button','aria-label':'סגירת הטיימר',text:'✕',onclick:()=>{TM=TM.filter(x=>x!==t);drawTimers()}}))}));
  if(!TM.length){clearInterval(tmI);tmI=null}}

/* ---------- שיתוף ---------- */
const shareUrl=r=>D._pg&&D._pg[r.id]?base()+'r/'+r.id+'.html':base()+'#r='+r.id;
async function copy(t,msg){try{await navigator.clipboard.writeText(t)}catch(e){const a=el('textarea',{style:'position:fixed;opacity:0'});a.value=t;document.body.append(a);a.select();try{document.execCommand('copy')}catch(x){}a.remove()}toast(msg||'הועתק ✓')}
function shareBar(r){const u=shareUrl(r),txt=(D.share&&D.share.text?D.share.text+' ':'')+r.title;
  return el('div',{class:'sharebar'},
    el('button',{type:'button',class:'sbtn',onclick:()=>copy(u,'🔗 הקישור הועתק – אפשר להדביק ולשלוח')},'🔗 העתקת קישור'),
    el('a',{class:'sbtn wa',href:'https://wa.me/?text='+encodeURIComponent(txt+'\n'+u),target:'_blank',rel:'noopener'},'וואטסאפ'),
    navigator.share?el('button',{type:'button',class:'sbtn',onclick:()=>navigator.share({title:r.title,text:txt,url:u}).catch(()=>{})},'📤 שיתוף'):'',
    el('button',{type:'button',class:'sbtn',onclick:()=>window.print()},'🖨 הדפסה'),favBtn(r,true))}

/* ---------- רכיבים ---------- */
const kosBadge=k=>k?el('span',{class:'kos '+(KOS[k]||''),text:k}):'';
const ph=r=>{const c=catById((r.cats||[])[0]);return el('div',{class:'ph','aria-hidden':'true'},el('span',{text:(c&&c.icon)||'🍽️'}))};
function card(r){return el('a',{class:'rcard',href:'#r='+r.id},
  el('div',{class:'rimg'},r.img?el('img',{src:media(r.img),alt:'',loading:'lazy'}):ph(r),favBtn(r),r.video?el('span',{class:'vid',title:'יש סרטון'},'▶'):''),
  el('div',{class:'rbody'},el('h3',{text:r.title}),r.desc?el('p',{text:r.desc}):'',
    el('div',{class:'meta'},total(r)?el('span',{},'⏱ '+mins(total(r))):'',r.diff?el('span',{},'👩‍🍳 '+r.diff):'',kosBadge(r.kosher))))}
const grid=list=>list.length?el('div',{class:'rgrid'},list.map(card)):el('div',{class:'empty'},el('span',{text:'🍳'}),el('p',{text:'לא נמצאו מתכונים'}));
const catTiles=()=>el('div',{class:'cats'},cats().map(c=>{const n=recs().filter(r=>(r.cats||[]).includes(c.id)).length;return el('a',{class:'cat',href:'#c='+c.id},c.img?el('img',{src:media(c.img),alt:''}):el('span',{class:'ci',text:c.icon||'🍽️'}),el('b',{text:c.name}),el('small',{text:n+' מתכונים'}))}));
function searchBox(val,big){const i=el('input',{type:'search',value:val||'',placeholder:'מה בא לכם להכין? (למשל: עוגת שוקולד, עוף, פרווה)','aria-label':'חיפוש מתכון'});
  return el('form',{class:'bsearch'+(big?' big':''),role:'search',onsubmit:e=>{e.preventDefault();go('#q='+encodeURIComponent(i.value.trim()))}},i,el('button',{type:'submit',text:'חיפוש'}))}

/* ---------- עמודים ---------- */
const V={};
V.home=()=>{const H=D.hero||{},all=recs(),feat=all.filter(r=>r.featured),newest=all.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,8),seen=SEEN.map(recById).filter(r=>r&&r.on!==false).slice(0,4);
  return [el('section',{class:'hero'+(H.img?' has-img':''),style:H.img?{backgroundImage:'linear-gradient(rgba(43,33,24,.45),rgba(43,33,24,.55)),url("'+media(H.img)+'")'}:null},el('div',{class:'wrap'},el('h1',{text:H.title||D.brand}),H.sub?el('p',{text:H.sub}):'',searchBox('',true),
      el('div',{class:'quick'},(D.tags||[]).slice(0,6).map(t=>el('a',{href:'#t='+encodeURIComponent(t),text:t}))))),
    el('section',{class:'wrap sec'},el('h2',{text:'קטגוריות'}),catTiles()),
    feat.length?el('section',{class:'wrap sec'},el('h2',{text:'⭐ המומלצים שלי'}),grid(feat)):'',
    seen.length?el('section',{class:'wrap sec'},el('h2',{text:'צפיתם לאחרונה'}),grid(seen)):'',
    el('section',{class:'wrap sec'},el('div',{class:'sech'},el('h2',{text:'חדש במטבח'}),el('a',{href:'#all',class:'more',text:'לכל המתכונים ←'})),grid(newest)),
    D.about&&D.about.on!==false?el('section',{class:'wrap sec about',id:'about'},D.about.img?el('img',{src:media(D.about.img),alt:''}):'',el('div',{},el('h2',{text:D.about.title||''}),...String(D.about.text||'').split('\n').filter(Boolean).map(p=>el('p',{text:p})),
      D.contact&&D.contact.wa?el('a',{class:'btn',href:'https://wa.me/'+waNum(D.contact.wa),target:'_blank',rel:'noopener',text:'💬 שלחו לי הודעה'}):'')):'']};
const waNum=n=>{let d=String(n||'').replace(/\D/g,'');if(d.startsWith('0'))d='972'+d.slice(1);return d};
/* רשימה עם סינון */
let F={q:'',cat:'',kos:'',tag:'',sort:'new',time:''};
V.list=(title,preset)=>{Object.assign(F,{q:'',cat:'',kos:'',tag:'',time:''},preset||{});const host=el('div',{class:'lres'}),bar=el('div',{class:'filters'});
  const chip=(k,v,l)=>el('button',{type:'button',class:'chip'+(F[k]===v?' on':''),'aria-pressed':String(F[k]===v),onclick:()=>{F[k]=F[k]===v?'':v;draw()}},l);
  const sel=el('select',{'aria-label':'מיון',onchange:e=>{F.sort=e.target.value;draw()}},[['new','החדשים קודם'],['quick','הכי מהירים'],['az','לפי א״ב']].map(([v,l])=>{const o=el('option',{value:v,text:l});if(F.sort===v)o.selected=true;return o}));
  const qi=el('input',{type:'search',value:F.q,placeholder:'חיפוש בתוך המתכונים…','aria-label':'חיפוש',oninput:e=>{F.q=e.target.value;clearTimeout(qi._t);qi._t=setTimeout(draw,150)}});
  function draw(){const W=wordsOf(F.q);let L=recs().map(r=>[score(r,W),r]).filter(([s,r])=>s&&(!F.cat||(r.cats||[]).includes(F.cat))&&(!F.kos||r.kosher===F.kos)&&(!F.tag||(r.tags||[]).includes(F.tag))&&(!F.time||total(r)&&total(r)<=+F.time));
    if(F.q.trim())L.sort((a,b)=>b[0]-a[0]);else if(F.sort==='quick')L.sort((a,b)=>(total(a[1])||999)-(total(b[1])||999));else if(F.sort==='az')L.sort((a,b)=>a[1].title.localeCompare(b[1].title,'he'));else L.sort((a,b)=>String(b[1].date).localeCompare(String(a[1].date)));
    bar.replaceChildren(el('div',{class:'frow'},qi,sel),
      el('div',{class:'frow chips'},el('span',{class:'fl',text:'קטגוריה:'}),cats().map(c=>chip('cat',c.id,(c.icon?c.icon+' ':'')+c.name))),
      el('div',{class:'frow chips'},el('span',{class:'fl',text:'כשרות:'}),['פרווה','חלבי','בשרי'].map(k=>chip('kos',k,k)),el('span',{class:'fl',text:'זמן:'}),[['30','עד 30 דק׳'],['60','עד שעה']].map(([v,l])=>chip('time',v,l))),
      (D.tags||[]).length?el('div',{class:'frow chips'},el('span',{class:'fl',text:'מתאים ל:'}),D.tags.map(t=>chip('tag',t,t))):'');
    host.replaceChildren(el('p',{class:'count',text:L.length+' מתכונים'+(F.q.trim()?' עבור "'+F.q.trim()+'"':'')}),grid(L.map(x=>x[1])))}
  draw();return [el('section',{class:'wrap sec'},el('h1',{class:'ptitle',text:title}),bar,host)]};
V.fav=()=>{const L=[...FAV].map(recById).filter(r=>r&&r.on!==false);return [el('section',{class:'wrap sec'},el('h1',{class:'ptitle',text:'❤️ המועדפים שלי'}),L.length?grid(L):el('div',{class:'empty'},el('span',{text:'🤍'}),el('p',{text:'עוד לא שמרתם מתכונים. לוחצים על הלב בכל מתכון – והוא יחכה לכם כאן.'})))]};
/* רשימת קניות */
V.shop=()=>{const box=el('div');function draw(){const by={};LIST.forEach(x=>{(by[x.r]=by[x.r]||[]).push(x)});
  box.replaceChildren(LIST.length?el('div',{class:'lacts'},el('button',{type:'button',class:'btn',onclick:()=>{const t='🛒 רשימת קניות\n'+LIST.filter(x=>!x.done).map(x=>'• '+x.t).join('\n');copy(t,'הרשימה הועתקה ✓')}},'📋 העתקת הרשימה'),
      el('a',{class:'btn wa',href:'https://wa.me/?text='+encodeURIComponent('🛒 רשימת קניות\n'+LIST.filter(x=>!x.done).map(x=>'• '+x.t).join('\n')),target:'_blank',rel:'noopener'},'שליחה בוואטסאפ'),
      el('button',{type:'button',class:'btn ghost',onclick:()=>{LIST=LIST.filter(x=>!x.done);saveList();draw()}},'הסרת מה שסומן'),el('button',{type:'button',class:'btn ghost',onclick:()=>{if(confirm('לנקות את כל הרשימה?')){LIST=[];saveList();draw()}}},'ניקוי הכל')):'',
    LIST.length?el('div',{},Object.keys(by).map(rid=>{const r=recById(rid);return el('div',{class:'shopg'},el('h3',{},r?el('a',{href:'#r='+rid,text:r.title}):'פריטים נוספים'),by[rid].map(x=>el('label',{class:'shopi'+(x.done?' done':'')},el('input',{type:'checkbox',checked:x.done,onchange:e=>{x.done=e.target.checked;saveList();draw()}}),el('span',{text:x.t}))))}))
      :el('div',{class:'empty'},el('span',{text:'🛒'}),el('p',{text:'הרשימה ריקה. בכל מתכון יש כפתור "➕ לרשימת הקניות".'})),
    el('form',{class:'shopadd',onsubmit:e=>{e.preventDefault();const i=e.target.querySelector('input');if(!i.value.trim())return;LIST.push({t:i.value.trim(),r:'',done:false});i.value='';saveList();draw()}},el('input',{type:'text',placeholder:'הוספת פריט ידנית…','aria-label':'פריט לרשימה'}),el('button',{type:'submit',class:'btn',text:'הוספה'})))}
  draw();return [el('section',{class:'wrap sec narrow'},el('h1',{class:'ptitle',text:'🛒 רשימת קניות'}),box)]};
V.a11y=()=>[el('section',{class:'wrap sec narrow'},el('h1',{class:'ptitle',text:'הצהרת נגישות'}),...String((D.a11y||{}).text||'').split('\n').filter(Boolean).map(p=>el('p',{text:p})),
  D.contact&&(D.contact.email||D.contact.phone)?el('p',{},'ליצירת קשר: ',D.contact.email?el('a',{href:'mailto:'+D.contact.email,text:D.contact.email}):'',D.contact.email&&D.contact.phone?' · ':'',D.contact.phone||''):'')];

/* ---------- עמוד מתכון ---------- */
function ytId(u){const m=/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/.exec(u||'');return m?m[1]:''}
function videoEl(u){const y=ytId(u);if(y)return el('div',{class:'video'},el('iframe',{src:'https://www.youtube-nocookie.com/embed/'+y+'?rel=0',title:'סרטון המתכון',allow:'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen',allowfullscreen:true,loading:'lazy'}));
  return el('div',{class:'video'},el('video',{src:media(u),controls:true,preload:'metadata',playsinline:true}))}
V.recipe=id=>{const r=recById(id);if(!r||(r.on===false&&!PREVIEW))return[el('section',{class:'wrap sec'},el('div',{class:'empty'},el('span',{text:'🤷‍♀️'}),el('p',{text:'המתכון לא נמצא. אולי הוא הוסר?'}),el('a',{class:'btn',href:'#all',text:'לכל המתכונים'})))];
  SEEN=[r.id,...SEEN.filter(x=>x!==r.id)].slice(0,12);store.set('rcp-seen',SEEN);
  document.title=r.title+' | '+D.brand;
  const ST=store.get('rcp-st-'+r.id)||{};const saveST=()=>store.set('rcp-st-'+r.id,ST);
  let k=1;const basis=+r.servings||0,secs=ingrSections(r);
  const ingBox=el('div',{class:'ings'}),srv=el('b',{text:basis?String(basis):'×1'});
  const drawIng=()=>{ingBox.replaceChildren(...secs.map((s,si)=>el('div',{class:'ingsec'},s.t?el('h4',{text:s.t}):'',el('ul',{},s.items.map((t,i)=>{const key=si+'.'+i,line=scaleLine(t,k);
      return el('li',{},el('label',{class:ST['i'+key]?'done':''},el('input',{type:'checkbox',checked:!!ST['i'+key],onchange:e=>{ST['i'+key]=e.target.checked;saveST();e.target.parentNode.classList.toggle('done',e.target.checked)}}),el('span',{text:line})))})))));
    srv.textContent=basis?String(Math.round(basis*k*10)/10):(k===1?'×1':'×'+k)};
  const setK=nk=>{k=Math.max(.25,Math.round(nk*100)/100);drawIng()};
  const stepper=el('div',{class:'srv'},el('span',{text:basis?(r.yld&&!/מנות|סועדים/.test(r.yld)?'כמות:':'מנות:'):'כמות:'}),el('button',{type:'button','aria-label':'פחות',text:'−',onclick:()=>setK(basis?k-1/basis:Math.max(.5,k-.5))}),srv,el('button',{type:'button','aria-label':'יותר',text:'+',onclick:()=>setK(basis?k+1/basis:k+.5)}),
    el('button',{type:'button',class:'mini',onclick:()=>setK(k===2?1:2),text:'×2'}));
  drawIng();
  const steps=stepList(r);let n=0;
  const stepsEl=el('ol',{class:'steps'},steps.map((s,i)=>{if(s.h)return el('li',{class:'sh'},el('h4',{text:s.h}));n++;const tms=timesIn(s.t);
    return el('li',{class:ST['s'+i]?'done':''},el('button',{type:'button',class:'num','aria-label':'סימון שלב '+n+' כבוצע',text:String(n),onclick:e=>{ST['s'+i]=!ST['s'+i];saveST();e.target.closest('li').classList.toggle('done',!!ST['s'+i])}}),
      el('div',{},el('p',{text:s.t}),tms.length?el('div',{class:'tms'},tms.map(t=>el('button',{type:'button',class:'tmb',onclick:()=>addTimer(t.m,t.l+' – '+r.title)},'⏲ טיימר '+t.l))):''))}));
  const related=recs().filter(x=>x.id!==r.id&&(x.cats||[]).some(c=>(r.cats||[]).includes(c))).slice(0,4);
  const imgs=[r.img,...(r.imgs||[])].filter(Boolean);let gi=0;const mainImg=imgs.length?el('img',{src:media(imgs[0]),alt:r.title,class:'rhimg'}):null;
  return [el('article',{class:'wrap recipe'},
    el('nav',{class:'crumbs','aria-label':'ניווט'},el('a',{href:'#',text:'ראשי'}),' › ',(r.cats||[]).map(catById).filter(Boolean).map((c,i)=>[i?' · ':'',el('a',{href:'#c='+c.id,text:c.name})])),
    el('div',{class:'rhead'},el('div',{class:'rmedia'},mainImg||ph(r),imgs.length>1?el('div',{class:'thumbs'},imgs.map((u,i)=>el('button',{type:'button',class:i===0?'on':'','aria-label':'תמונה '+(i+1),onclick:e=>{mainImg.src=media(u);$$('.thumbs button').forEach(b=>b.classList.remove('on'));e.currentTarget.classList.add('on')}},el('img',{src:media(u),alt:''})))):''),
      el('div',{class:'rinfo'},el('h1',{text:r.title}),r.desc?el('p',{class:'lead',text:r.desc}):'',
        el('div',{class:'facts'},r.prep?el('div',{},el('small',{text:'הכנה'}),el('b',{text:mins(r.prep)})):'',r.cook?el('div',{},el('small',{text:'בישול / אפייה'}),el('b',{text:mins(r.cook)})):'',total(r)?el('div',{},el('small',{text:'סה״כ'}),el('b',{text:mins(total(r))})):'',
          r.yld?el('div',{},el('small',{text:'כמות'}),el('b',{text:r.yld})):'',r.diff?el('div',{},el('small',{text:'רמת קושי'}),el('b',{text:r.diff})):'',r.kosher?el('div',{},el('small',{text:'כשרות'}),kosBadge(r.kosher)):''),
        (r.tags||[]).length?el('div',{class:'rtags'},r.tags.map(t=>el('a',{href:'#t='+encodeURIComponent(t),text:t}))):'',
        shareBar(r),el('button',{type:'button',class:'btn cookbtn',onclick:()=>cookMode(r,k)},'👩‍🍳 מצב בישול – מסך גדול, שלב אחרי שלב'))),
    r.video?el('section',{class:'rsec'},el('h2',{text:'🎬 סרטון'}),videoEl(r.video)):'',
    el('div',{class:'rcols'},
      el('section',{class:'rsec ingcol'},el('div',{class:'sech'},el('h2',{text:'🧺 מצרכים'}),stepper),ingBox,
        el('div',{class:'lacts'},el('button',{type:'button',class:'btn sm',onclick:()=>{let c=0;secs.forEach(s=>s.items.forEach(t=>{const line=scaleLine(t,k);if(!LIST.some(x=>x.r===r.id&&x.t===line)){LIST.push({t:line,r:r.id,done:false});c++}}));saveList();toast(c?'🛒 נוספו '+c+' פריטים לרשימת הקניות':'כבר ברשימת הקניות')}},'➕ לרשימת הקניות'),
          el('button',{type:'button',class:'btn sm ghost',onclick:()=>copy(r.title+'\n\nמצרכים:\n'+secs.map(s=>(s.t?'\n'+s.t+':\n':'')+s.items.map(t=>'• '+scaleLine(t,k)).join('\n')).join('\n'),'המצרכים הועתקו ✓')},'📋 העתקה'))),
      el('section',{class:'rsec'},el('h2',{text:'👩‍🍳 אופן ההכנה'}),stepsEl,
        r.tips?el('div',{class:'tips'},el('h3',{text:'💡 טיפים של חני'}),...String(r.tips).split('\n').filter(Boolean).map(p=>el('p',{text:p}))):'')),
    related.length?el('section',{class:'rsec noprint'},el('h2',{text:'אולי תאהבו גם'}),grid(related)):'')]};

/* מצב בישול */
let wake=null;
async function cookMode(r,k){const steps=stepList(r).filter(s=>s.t);let i=0;try{wake=await navigator.wakeLock.request('screen')}catch(e){}
  const ov=el('div',{class:'cook',role:'dialog','aria-modal':'true','aria-label':'מצב בישול'}),body=el('div',{class:'cbody'});
  const close=()=>{ov.remove();try{wake&&wake.release()}catch(e){}wake=null;document.removeEventListener('keydown',key)};
  const draw=()=>{const s=steps[i],tms=timesIn(s.t);body.replaceChildren(el('div',{class:'cstep',text:'שלב '+(i+1)+' מתוך '+steps.length}),el('p',{class:'ctext',text:s.t}),
      tms.length?el('div',{class:'tms'},tms.map(t=>el('button',{type:'button',class:'tmb big',onclick:()=>addTimer(t.m,t.l+' – '+r.title)},'⏲ טיימר '+t.l))):'',
      el('div',{class:'cnav'},el('button',{type:'button',class:'btn ghost',disabled:i===0,onclick:()=>{i--;draw()}},'→ הקודם'),i<steps.length-1?el('button',{type:'button',class:'btn',onclick:()=>{i++;draw()}},'הבא ←'):el('button',{type:'button',class:'btn',onclick:close},'✓ סיימתי! בתיאבון')))};
  const key=e=>{if(e.key==='Escape')close();else if(e.key==='ArrowLeft'&&i<steps.length-1){i++;draw()}else if(e.key==='ArrowRight'&&i>0){i--;draw()}};document.addEventListener('keydown',key);
  const secs=ingrSections(r);
  ov.append(el('div',{class:'chead'},el('b',{text:r.title}),el('button',{type:'button',class:'btn ghost sm',onclick:()=>{const d=$('.cing',ov);d.hidden=!d.hidden}},'🧺 מצרכים'),el('button',{type:'button',class:'mclose',onclick:close,'aria-label':'יציאה ממצב בישול',text:'✕'})),
    el('div',{class:'cing',hidden:true},secs.map(s=>el('div',{},s.t?el('h4',{text:s.t}):'',el('ul',{},s.items.map(t=>el('li',{text:scaleLine(t,k)})))))),body);
  if(!steps.length)return toast('אין שלבים במתכון הזה');document.body.append(ov);draw()}

/* ---------- ניווט ---------- */
function go(h){if(location.hash===h)route();else location.hash=h}
function route(){const h=decodeURIComponent(location.hash.slice(1));let m,v;document.title=(D.seo&&D.seo.title)||D.brand;
  if((m=/^r=(.+)$/.exec(h)))v=V.recipe(m[1]);
  else if((m=/^c=(.+)$/.exec(h))){const c=catById(m[1]);v=V.list(c?(c.icon?c.icon+' ':'')+c.name:'מתכונים',{cat:m[1]})}
  else if((m=/^t=(.+)$/.exec(h)))v=V.list('מתכונים '+m[1],{tag:m[1]});
  else if((m=/^q=(.*)$/.exec(h)))v=V.list('חיפוש',{q:m[1]});
  else if(h==='all')v=V.list('כל המתכונים');else if(h==='fav')v=V.fav();else if(h==='list')v=V.shop();else if(h==='a11y')v=V.a11y();
  else if(h==='about'){v=V.home();setTimeout(()=>{const a=$('#about');a&&a.scrollIntoView()},50)}else v=V.home();
  const main=$('#main');main.replaceChildren(...[].concat(v));if(h!=='about')window.scrollTo(0,0);$$('.tnav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+h));
  const tq=$('#tsIn');if(tq&&!/^q=/.test(h))tq.value=''}
addEventListener('hashchange',route);
$('#tsForm').addEventListener('submit',e=>{e.preventDefault();go('#q='+encodeURIComponent($('#tsIn').value.trim()))});

/* ---------- עיצוב והגדרות ---------- */
function applyTheme(){const T=D.theme||{},r=document.documentElement.style;
  [['--p',T.primary],['--a',T.accent],['--bg',T.bg],['--ink',T.ink]].forEach(([k,v])=>v&&r.setProperty(k,v));
  r.setProperty('--font',`'${T.font||'Heebo'}', Heebo, Arial, sans-serif`);r.setProperty('--head',`'${T.head||'Suez One'}', '${T.font||'Heebo'}', serif`);
  const need=[T.font,T.head].filter(f=>f&&!['Heebo','Suez One'].includes(f));if(need.length&&!$('#gfx')){document.head.append(el('link',{id:'gfx',rel:'stylesheet',href:'https://fonts.googleapis.com/css2?'+need.map(f=>'family='+encodeURIComponent(f)+':wght@400;700').join('&')+'&display=swap'}))}
  $('#logoTxt').textContent=D.brand||'';const li=$('#logoImg');li.hidden=!D.logo;if(D.logo)li.src=media(D.logo);
  $('#footBrand').textContent=D.brand||'';$('#footTxt').textContent=D.footer||'';const m=$('meta[name=theme-color]');if(m&&T.primary)m.content=T.primary}
function applyConfig(d){D=d;(D.recipes||[]).forEach(r=>{delete r._k});applyTheme();route();cnts()}
addEventListener('message',e=>{const m=e.data;if(!m||typeof m!=='object')return;if(m.rcpCfg)applyConfig(m.rcpCfg);if(m.rcp==='go'&&typeof m.hash==='string')go(m.hash)});

/* ---------- אפליקציה (PWA) ---------- */
let BIP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();BIP=e;$('#appBtn').hidden=false});
$('#appBtn').addEventListener('click',async()=>{if(BIP){BIP.prompt();try{await BIP.userChoice}catch(e){}BIP=null;$('#appBtn').hidden=true}});
if(/iphone|ipad/i.test(navigator.userAgent)&&!navigator.standalone){$('#appBtn').hidden=false;$('#appBtn').onclick=()=>openM([el('h2',{text:'📲 התקנה באייפון'}),el('p',{text:'לוחצים על כפתור השיתוף (⬆️) בתחתית ספארי, ואז "הוספה למסך הבית".'})])}
if('serviceWorker' in navigator&&!PREVIEW&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
function openM(nodes){$('#mdlB').replaceChildren(...nodes);$('#mdl').hidden=false}
$('.mclose').addEventListener('click',()=>{$('#mdl').hidden=true});$('#mdl').addEventListener('click',e=>{if(e.target.id==='mdl')$('#mdl').hidden=true});

applyTheme();cnts();route();
if(PREVIEW)try{parent.postMessage({rcp:'ready'},'*')}catch(e){}
})();
