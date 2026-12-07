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
  const isIngH=s=>/^(מצרכים|רכיבים|חומרים|מרכיבים)\b.*:?$/.test(s),isStH=s=>/^(אופן ה?הכנה|הוראות ה?הכנה|ה?הכנה|דרך ה?הכנה|שלבי ה?הכנה)\b.*:?$/.test(s),isTipH=s=>/^(טיפ|טיפים|הערות|הערה)\b.*:?$/.test(s);
  const qty=s=>/^(\d|[½⅓⅔¼¾]|חצי |רבע |שליש |כוס |כף |כפית |קורט |מעט |קמצוץ )/.test(s);
  for(const s0 of L){const s=s0.replace(/^[-•*●▪]\s*/,'');if(!s){if(mode==='ing'&&ing.length)ing.push('');continue}
    if(isIngH(s)){mode='ing';continue}if(isStH(s)){mode='st';continue}if(isTipH(s)){mode='tip';continue}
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
    '<link rel="canonical" href="'+at(site+'#r='+r.id)+'"><meta http-equiv="refresh" content="0;url='+at(to)+'"><script>location.replace('+JSON.stringify(to)+')<\/script></head>'+
    '<body style="font-family:sans-serif;text-align:center;padding:40px"><a href="'+at(to)+'">למתכון: '+at(r.title)+'</a></body></html>'}
