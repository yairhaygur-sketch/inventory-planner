/* ============ OPEN7 — שבעת הפתוחים מהביקורת הראשונה + צבע לכל תחום (אושר 2.12) ============
   · צבע תחום: חריגים / רכש / פרמטרים / עודף — פס בראש הכרטיס, נקודה לפני שם המסך, הסימון במסילה, קו בראש הטבלה.
     תחומים אחרים — בלי צבע (מ-RECRIT: גם «חוסרים ולקוחות» צבוע).
   · #1 «סיווג» שזהה לכותרת הקבוצה — תא ריק לעין (נשאר לקורא מסך); עמודה שכולה זהה לקבוצות — מתכווצת.
   · #2 הסינון: שורה אחת; תשעת המסננים מאחורי «עוד סינונים», שאומר כמה פעילים.
   · #3 כרטיס פתוח: הטבלה מוותרת על עמודות משניות, והשווי והפעולה נשארים גלויים.
   · #4 הכותרת לא נחתכת אחרי המונה: בשורה המונה בלבד, המשפט ב-title.
   · #5 «בקרת יישום» ריק — משפט שאומר מה יופיע ומתי.
   · #6 השם בסרגל הוא הגדרה; ריק — לא מוצג כלום.
   · #7 מצב כהה — כפתור בסרגל העליון.
   כל אלה תצוגה בלבד: המונים, הרשימות והייצוא לא זזים. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1366,height:768}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML+'?nobrief=1');await p.evaluate(()=>localStorage.clear());await p.reload();
 /* #5 לפני טעינה אין מה לבדוק; טוענים */
 await p.setInputFiles('#f',XL);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(300);

 /* ---- צבע תחום ---- */
 const A=await p.evaluate(()=>{const o={};
  for(const m of ['home','line','month','cap','catalog','today']){setMode(m);
   const w=document.querySelector('#w_queue>.wbody'),lt=document.getElementById('lt'),rows=document.querySelector('#w_queue .rows');
   const sel=document.querySelector('.rail .tabs .tab.navtab.sel');
   o[m]={area:document.body.dataset.area||'',band:getComputedStyle(w).boxShadow,dot:getComputedStyle(document.querySelector('#w_queue .qpanel>.phd'),'::before').backgroundColor,
    line:/inset/.test(getComputedStyle(document.querySelector('#tbl thead tr:first-child>th')).boxShadow)?'2px':'0',rail:sel?getComputedStyle(sel).boxShadow:'',
    v:getComputedStyle(document.body).getPropertyValue('--area').trim()}}
  return o});
 const four=['home','line','month','cap'];
 ok('ארבעת התחומים מקבלים צבע — פס בראש הכרטיס, נקודה, קו בראש הטבלה וסימון במסילה',
  four.every(m=>A[m].area===m&&/inset/.test(A[m].band)&&A[m].line==='2px'&&/inset/.test(A[m].rail)&&A[m].dot!=='rgba(0, 0, 0, 0)'),
  JSON.stringify(four.map(m=>[m,A[m].area,A[m].line])));
 ok('ארבעה צבעים שונים זה מזה',new Set(four.map(m=>A[m].v)).size===4,four.map(m=>A[m].v).join(' '));
 /* RECRIT (2.12, אושר «הכל ב-PR אחד»): «חוסרים ולקוחות» קיבל צבע תחום משלו — נבדק ב-recrit.test.js.
    הקטלוג נשאר בלי צבע, ו«חוסרים» נבדק כאן שהוא בצבע אחר מארבעת התחומים. */
 ok('קטלוג — בלי צבע תחום; «חוסרים ולקוחות» — צבע משלו, שונה מהארבעה',!A.catalog.area&&A.catalog.band==='none'&&A.catalog.line!=='2px'&&A.today.area==='today'&&!four.some(m=>A[m].v===A.today.v),JSON.stringify([A.catalog.area,A.today.area,A.catalog.band,A.today.v]));
 /* פרמטרים (בתוך month) נשארים בצבע של התחום */
 const A2=await p.evaluate(()=>{setMode('floor');return document.body.dataset.area||''});
 ok('דלת בתוך תחום (רצפת SS) — אותו צבע כמו התחום',A2==='month',A2);

 /* ---- #1 סיווג ----
    WHY1 (3.12, אושר): «סיווג» ירד מברירת המחדל של «חריגים לטיפול» ונשאר בבורר העמודות.
    ההתנהגות שנבדקת כאן חלה כשמחזירים אותו — ולכן הבדיקה מחזירה אותו כמו משתמש בבורר, ומאפסת בסוף. */
 await p.evaluate(()=>{const d=SCOL_DEF.agenda.slice();d.splice(d.indexOf('why')+1,0,'cat');colSaveSet('agenda',d)});
 const C=await p.evaluate(()=>{setMode('home');
  const same=[...document.querySelectorAll('#tbl .ocat.same')];
  const vis=same.map(e=>{const r=e.querySelector('.vh');return r?r.getBoundingClientRect().width:99});
  return {n:same.length,allHidden:vis.every(w=>w<=1),txt:same[0]?same[0].textContent.trim():'',title:same[0]?same[0].title:''}});
 ok('#1 סיווג שזהה לכותרת הקבוצה — ריק לעין, נשאר בטקסט וב-title',C.n>0&&C.allHidden&&C.txt.length>0&&/כמו כותרת הקבוצה/.test(C.title),JSON.stringify(C));
 /* עמודה שכל הקבוצות שלה אחידות — מתכווצת ל-0 ואינה מזיזה את העמודות שאחריה */
 const C2=await p.evaluate(()=>{setMode('home');const vc=visCols();
  const G={t:currentRows().slice(0,20)};const one=G.t.filter(r=>r.cat===G.t[0].cat);
  catHideSync([one]);
  const ths=[...document.querySelectorAll('#tbl thead tr:last-child>th')];const i=ths.findIndex(h=>h.dataset.ck==='cat');
  const th=ths[i],nx=ths[i+1];const w=th.getBoundingClientRect().width;
  const row=document.querySelector('#tbl tbody tr[data-i]');const cellNext=row.children[i+1].getBoundingClientRect(),thNext=nx.getBoundingClientRect();
  const r={w,aligned:Math.abs(cellNext.left-thNext.left)<2,exp:LAST_VIEW.length,cols:visCols().length===vc.length};
  catHideSync(null);return r});
 ok('#1 עמודה אחידה מתכווצת ל-0, העמודה שאחריה נשארת מיושרת, והייצוא/בורר העמודות לא יודעים',C2.w<=1&&C2.aligned&&C2.cols,JSON.stringify(C2));
 const C3=await p.evaluate(()=>{setMode('catalog');return (document.getElementById('catHideCss')||{}).textContent||''});
 ok('#1 רשימה לא מקובצת (קטלוג) — העמודה לעולם לא מוסתרת',C3==='',C3.slice(0,60));
 await p.evaluate(()=>colReset('agenda'));

 /* ---- #2 סינון ---- */
 await p.evaluate(()=>{setMode('catalog');if(LAYOUT.hidden.includes('filters'))document.getElementById('filtBtn').click()});await p.waitForTimeout(300);
 const F0=await p.evaluate(()=>{const f=document.querySelector('#w_filters .fbody'),dd=[...document.querySelectorAll('#w_filters .ddbtn')];
  const items=[...f.children].filter(e=>e.getBoundingClientRect().height>0);const tops=new Set(items.map(e=>Math.round(e.getBoundingClientRect().top/12)));
  return {visDD:dd.filter(e=>e.getBoundingClientRect().width>0).length,allDD:dd.length,rows:tops.size,h:Math.round(f.getBoundingClientRect().height),
   btn:document.getElementById('fMore').textContent.trim(),exp:document.getElementById('fMore').getAttribute('aria-expanded')}});
 ok('#2 הסינון נפתח בשורה אחת; תשעת המסננים קיימים אך מאחורי «עוד סינונים»',F0.visDD===0&&F0.allDD===9&&F0.rows===1&&/עוד סינונים/.test(F0.btn)&&F0.exp==='false',JSON.stringify(F0));
 await p.click('#fMore');await p.waitForTimeout(150);
 const F1=await p.evaluate(()=>({vis:[...document.querySelectorAll('#w_filters .ddbtn')].filter(e=>e.getBoundingClientRect().width>0).length,exp:document.getElementById('fMore').getAttribute('aria-expanded')}));
 ok('#2 «עוד סינונים» פותח את התשעה',F1.vis===9&&F1.exp==='true',JSON.stringify(F1));
 const F2=await p.evaluate(()=>{const n0=currentRows().length;SEL.brand.add(optionsFor('brand')[0][0]);apply();
  const n1=currentRows().length;document.getElementById('fMore').click();
  const r={n0,n1,btn:document.getElementById('fMore').textContent.trim(),chips:document.querySelectorAll('#chips .chip').length,
   chipVis:document.querySelector('#chips .chip').getBoundingClientRect().width>0};
  document.getElementById('fclr').click();return r});
 ok('#2 מסנן פעיל — שבב גלוי גם כשהמסננים מקופלים, והכפתור אומר «1 פעילים»; הסינון עצמו עובד כרגיל',
  F2.n1<F2.n0&&F2.chips===1&&F2.chipVis&&/1 פעילים/.test(F2.btn),JSON.stringify(F2));
 await p.evaluate(()=>{if(!LAYOUT.hidden.includes('filters'))document.getElementById('filtBtn').click()});

 /* ---- #3 כרטיס ---- */
 const K=await p.evaluate(async()=>{setMode('home');await new Promise(r=>setTimeout(r,150));
  const n0=visCols().length,exp0=LAST_VIEW.length;detail(currentRows()[0]);await new Promise(r=>setTimeout(r,300));
  const d=document.querySelector('.wdetail').getBoundingClientRect();
  const vis=k=>{const th=document.querySelector(`#tbl thead th[data-ck="${k}"]`);if(!th)return null;const r=th.getBoundingClientRect();
   return r.width>1&&(r.right<=d.left+1||r.left>=d.right-1)};
  const r={push:document.body.classList.contains('push'),slim:document.body.classList.contains('cardslim'),
   val:vis('val'),act:vis('act'),pn:vis('pn'),desc:vis('desc'),model:(document.querySelector('#tbl thead th[data-ck="model"]')||{getBoundingClientRect:()=>({width:-1})}).getBoundingClientRect().width,
   cols:visCols().length===n0,exp:LAST_VIEW.length===exp0};
  closeDetail();await new Promise(r=>setTimeout(r,100));
  r.back=document.querySelector('#tbl thead th[data-ck="model"]').getBoundingClientRect().width>1&&!document.body.classList.contains('cardslim');
  return r});
 ok('#3 כרטיס פתוח ב-1366: הטבלה מצטמצמת (דוחפת), והשווי והפעולה גלויים ולא מתחת לכרטיס',K.push&&K.slim&&K.val&&K.act&&K.pn&&K.desc&&K.model<=1,JSON.stringify(K));
 ok('#3 עמודות ובורר וייצוא לא זזים, וסגירת הכרטיס מחזירה את המשניות',K.cols&&K.exp&&K.back,JSON.stringify(K));

 /* ---- #4 כותרת ---- */
 for(const W of [1366,1920]){await p.setViewportSize({width:W,height:W>1500?900:768});await p.waitForTimeout(350);
  const T=await p.evaluate(async()=>{setMode('month');await new Promise(r=>setTimeout(r,200));
   const lc=document.getElementById('lc'),s=lc.querySelector('.lcs');
   return {title:lc.title,sVis:s?getComputedStyle(s).display!=='none':null,cut:lc.scrollWidth>lc.clientWidth+1,n:lc.querySelector('.lcn').textContent,txt:lc.textContent}});
  ok(`#4 ${W}: המונה שלם ולא «(27)…»; המשפט ב-title ובטקסט, לא חתוך בשורה`,/^\(\d+\)$/.test(T.n)&&!T.cut&&T.sVis===false&&/לעדכון/.test(T.title)&&/לעדכון/.test(T.txt),JSON.stringify(T))}
 await p.setViewportSize({width:1366,height:768});await p.waitForTimeout(300);

 /* ---- #5 בקרת יישום ---- */
 const E=await p.evaluate(()=>{setMode('applied');const e=document.querySelector('#tbl tr.apempty td.empty');
  return {n:currentRows().length,txt:e?e.textContent:'',grp:document.querySelectorAll('#tbl tr.grp').length}});
 ok('#5 «בקרת יישום» ריק — שלוש הקבוצות נשארות, ומשפט אומר מה יופיע ומתי',E.n===0&&E.grp===3&&/יופיע/.test(E.txt)&&/ZMRP הבא/.test(E.txt),E.txt.slice(0,70));

 /* ---- #6 השם בסרגל ---- */
 const N0=await p.evaluate(()=>{const g=document.getElementById('plannerGreeting');return {hid:g.hidden,txt:g.textContent,vis:g.getBoundingClientRect().width}});
 ok('#6 ברירת המחדל: אין שם בסרגל',N0.hid&&!N0.txt&&N0.vis===0,JSON.stringify(N0));
 await p.click('#helpBtn');await p.fill('#plName','שם לבדיקה');
 const N1=await p.evaluate(()=>{const g=document.getElementById('plannerGreeting');return {hid:g.hidden,txt:g.textContent,ls:localStorage.getItem('planner_name_v1'),
  menuOpen:document.getElementById('helpMenu').classList.contains('open')}});
 ok('#6 הקלדת שם — מוצג בסרגל, נשמר, והתפריט לא נסגר באמצע ההקלדה',!N1.hid&&N1.txt==='שם לבדיקה'&&N1.ls==='שם לבדיקה'&&N1.menuOpen,JSON.stringify(N1));
 await p.fill('#plName','');
 const N2=await p.evaluate(()=>{const g=document.getElementById('plannerGreeting');return {hid:g.hidden,ls:localStorage.getItem('planner_name_v1')}});
 ok('#6 מחיקת השם — לא מוצג כלום',N2.hid&&N2.ls===null,JSON.stringify(N2));
 await p.keyboard.press('Escape');await p.evaluate(()=>document.querySelectorAll('.top .menu.open').forEach(m=>m.classList.remove('open')));

 /* ---- #7 מצב כהה ---- */
 const D0=await p.evaluate(()=>{const q=document.getElementById('darkQuick');const r=q.getBoundingClientRect();
  return {vis:r.width>0&&!q.closest('.menu'),inTop:!!q.closest('.top'),lbl:q.getAttribute('aria-label'),dark:document.body.classList.contains('dark')}});
 await p.click('#darkQuick');
 const D1=await p.evaluate(()=>({dark:document.body.classList.contains('dark'),ls:localStorage.getItem('planner_dark_v1'),lbl:document.getElementById('darkQuick').getAttribute('aria-label'),pressed:document.getElementById('darkQuick').getAttribute('aria-pressed')}));
 ok('#7 כפתור מצב כהה גלוי בסרגל העליון (לא בתפריט), עם שם נגיש',D0.vis&&D0.inTop&&D0.lbl==='מצב כהה'&&!D0.dark,JSON.stringify(D0));
 ok('#7 לחיצה מחליפה למצב כהה ונשמרת; השם והמצב מתעדכנים',D1.dark&&D1.ls==='1'&&D1.lbl==='מצב בהיר'&&D1.pressed==='true',JSON.stringify(D1));
 const Dk=await p.evaluate(()=>{setMode('cap');return getComputedStyle(document.body).getPropertyValue('--area').trim()});
 ok('צבע התחום במצב כהה — גוון בהיר משלו',Dk.toLowerCase()==='#52c2aa',Dk);
 await p.click('#darkQuick');
 ok('#7 לחיצה שנייה מחזירה',await p.evaluate(()=>!document.body.classList.contains('dark')));
 const top=await p.evaluate(()=>{const t=document.querySelector('.top');return t.scrollWidth-t.clientWidth});
 ok('הסרגל העליון לא גולש ב-1366',top<=1,String(top));

 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(`\n${out.length-bad}/${out.length}`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
