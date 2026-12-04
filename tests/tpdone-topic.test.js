/* ============ TP_TOPIC_DONE (FIX4 §1, בקשת המעתד 4.12, אושר) — «טופל» לפי נושא בתצוגת 4 הנושאים ============
   עד עכשיו «טופל» בנושא אחד הוריד את הפריט מכל הנושאים (הסימון handled של הכלי המלא). מעכשיו:
   - ברירת המחדל — «טופל בנושא הזה»: הפריט יורד מהנושא שבו סומן בלבד, נשאר בנושאים האחרים, ורק המונים של
     אותו נושא זזים. הכלי המלא אינו רואה את הסימון הזה (TPMK, planner_tpmarks_v1).
   - «טופל בכל הנושאים» — הסימון handled של הכלי המלא (MARKS), בדיוק כמו קודם.
   - בשני המצבים: הערה וביטול. סימון handled קיים — אותה משמעות כמו קודם («בכל הנושאים»).
   A · ההדגמה המובנית (?topics, demoStart) — תרחיש הקבלה: DEMO-1007 מ«הזמנות לקוח ללא כיסוי».
   B · הפיקסצ׳ר הסינתטי — שמירה בין טעינות, גיבוי, סנכרון בין לשוניות, הכלי המלא אינו רואה, וההדגמה אינה כותבת. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const HTML='file://'+path.join(SD,'..','index.html');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
const TK='planner_tpmarks_v1';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});const errs=[];
 const mkCtx=async()=>{const c=await b.newContext({viewport:{width:1440,height:900}});
  await c.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));return c};

 /* ======================= A · ההדגמה המובנית ======================= */
 const ctx=await mkCtx();const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto(HTML+'?topics');await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});await p.reload();
 await p.waitForFunction(()=>typeof XLSX!=='undefined'&&XLSX.read,null,{timeout:60000});
 await p.evaluate(()=>demoStart());
 await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length&&!LOADJOB&&DEMO,null,{timeout:120000});
 await p.waitForSelector('#lite');await p.waitForTimeout(300);
 const go=t=>p.evaluate(t=>{closeColPop();tpdClose();TP.view='';TP.tab=t;TP.cat={};TP.q='';tpRender()},t);
 /* כל מונה שהמעתד רואה בתצוגה, וכל תור של הכלי המלא */
 const C=()=>p.evaluate(()=>{const nav={};
  for(const b of document.querySelectorAll('#lite [data-tp-tab]'))nav[b.dataset.tpTab]=[(b.querySelector('.n')||{}).textContent||'',(b.querySelector('.u')||{}).textContent||''];
  const rows={},cats={};for(const t of TP_REAL){const L=tpRows(t,true);rows[t]=L.length;cats[t]=Object.fromEntries(TOPICS[t].cats.map(c=>[c[0],L.filter(c[3]).length]))}
  const q=Object.fromEntries(Object.entries(QF).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,v.length]));
  return {nav,rows,cats,burn:tpBurnRows().length,q,qt:['home','follow','month','cap'].map(k=>navCount(k).n),marks:JSON.stringify(MARKS)}});
 const R=()=>p.evaluate(()=>{const r=QF.all.find(x=>x.pn==='DEMO-1007');return {key:markKey(r),in:TP_REAL.filter(t=>tpRows(t,true).includes(r)),
  cats:TOPICS.cust.cats.filter(c=>c[3](r)).map(c=>c[0]),burn:tpBurnRows().includes(r),mark:(r.mark||{}).t||null,cat:r.cat}});
 await go('cust');
 const C0=await C(),R0=await R();
 ok('ההדגמה: DEMO-1007 ב«הזמנות לקוח ללא כיסוי» וגם ב«מלאי 0 / צפוי להיגמר», בלי סימון',R0.in.includes('cust')&&R0.in.includes('short')&&!R0.mark,JSON.stringify(R0.in));

 /* 1 · «טופל» מהשורה — שתי אפשרויות, וכל אחת אומרת מה יקרה */
 const sel=`#lite [data-tp="done"][data-key="${R0.key}"]`;
 await p.click(sel);
 const P1=await p.evaluate(()=>({inp:!!document.getElementById('tpdnN'),okT:(document.getElementById('tpdnOk')||{}).textContent||'',allT:(document.getElementById('tpdnAll')||{}).textContent||'',
  focus:document.activeElement&&document.activeElement.id,short:`«${TP_SHORT.short}»`}));
 ok('«✓ טופל» פותח הערה ושתי אפשרויות: «טופל בנושא הזה» (נשאר ב«מלאי 0») ו«טופל בכל הנושאים» (ירד גם משם ומהכלי המלא)',
  P1.inp&&P1.focus==='tpdnN'&&/טופל בנושא הזה/.test(P1.okT)&&P1.okT.includes('נשאר ב'+P1.short)&&/טופל בכל הנושאים/.test(P1.allT)&&P1.allT.includes('ירד גם מ'+P1.short)&&/הכלי המלא/.test(P1.allT),
  P1.okT+' | '+P1.allT);

 /* 2 · Enter — ברירת המחדל: «טופל בנושא הזה» */
 await p.fill('#tpdnN','הלקוח עודכן, ממתינים לספק');await p.press('#tpdnN','Enter');await p.waitForTimeout(300);
 const C1=await C(),R1=await R();
 const T1=await p.evaluate(k=>({tp:TPMK[k]||null,toast:(document.getElementById('toast')||{}).textContent||'',t:TOPICS.cust.t,s:TOPICS.short.t}),R0.key);
 ok('Enter = «טופל בנושא הזה»: DEMO-1007 ירד מ«הזמנות לקוח ללא כיסוי» ונשאר ב«מלאי 0 / צפוי להיגמר»',
  !R1.in.includes('cust')&&R1.in.includes('short')&&JSON.stringify(R1.in)===JSON.stringify(R0.in.filter(t=>t!=='cust')),JSON.stringify(R1.in));
 ok('הסימון נשמר לנושא הזה עם ההערה ותמונת מצב — ולא כסימון של הכלי המלא',
  !!T1.tp&&Object.keys(T1.tp).join()==='cust'&&T1.tp.cust.note==='הלקוח עודכן, ממתינים לספק'&&T1.tp.cust.ts>0&&!!T1.tp.cust.snap&&!R1.mark&&C1.marks===C0.marks,JSON.stringify(T1.tp));
 {const want={...C0.rows,cust:C0.rows.cust-1},wantCats={...C0.cats,cust:Object.fromEntries(Object.entries(C0.cats.cust).map(([k,v])=>[k,v-(R0.cats.includes(k)?1:0)]))};
  ok('רק המונים של «הזמנות לקוח» זזים: הרשימה והתת-קטגוריות של הפריט — פחות 1; שאר הנושאים בדיוק כמו קודם',
   JSON.stringify(C1.rows)===JSON.stringify(want)&&JSON.stringify(C1.cats)===JSON.stringify(wantCats),JSON.stringify({rows:C1.rows,cust:C1.cats.cust}));
  const navOth=Object.keys(C0.nav).filter(k=>k!=='cust');
  ok('בניווט: «הזמנות לקוח» פחות 1, ושאר הלשוניות (כולל «מלאי 0») לא זזו',
   C1.nav.cust[0]===(C0.rows.cust-1).toLocaleString('he-IL')&&C0.nav.cust[0]===C0.rows.cust.toLocaleString('he-IL')&&navOth.every(k=>JSON.stringify(C1.nav[k])===JSON.stringify(C0.nav[k])),
   JSON.stringify({before:C0.nav.cust,after:C1.nav.cust,short:C1.nav.short}));
  ok('«בוער עכשיו» (מנושא הלקוחות) פחות 1 בדיוק כשהפריט היה בו',C1.burn===C0.burn-(R0.burn?1:0),`${C0.burn} → ${C1.burn}`);
  ok('הכלי המלא לא זז: כל התורים, ארבעת הטאבים, והסיווג של הפריט',JSON.stringify(C1.q)===JSON.stringify(C0.q)&&JSON.stringify(C1.qt)===JSON.stringify(C0.qt)&&R1.cat===R0.cat,JSON.stringify(C1.qt))}
 ok('ההודעה: «טופל» ב«הזמנות לקוח ללא כיסוי» בלבד — נשאר ב«מלאי 0 / צפוי להיגמר»',
  T1.toast.includes(`«טופל» ב«${T1.t}» בלבד`)&&T1.toast.includes(`נשאר ב«${T1.s}»`),T1.toast);
 await go('short');
 ok('בנושא «מלאי 0 / צפוי להיגמר» הפריט מופיע כרגיל, בלי סימן «טופל»',await p.evaluate(k=>{const tr=document.querySelector(`#lite [data-tp="done"][data-key="${k}"]`);return !!tr&&!tr.closest('tr').querySelector('.tpnote')},R0.key));
 /* סקירה: שורת הסיכום מבדילה בין «בכל הנושאים» ל«בנושא מסוים בלבד» */
 const ov=await p.evaluate(()=>{TP.view='home';tpRender();return (document.getElementById('lite')||{}).textContent||''});
 ok('בסקירה: «1 סומנו «טופל» בנושא מסוים בלבד»',/1 סומנו «טופל» בנושא מסוים בלבד/.test(ov),(ov.match(/[^·]*סומנו «טופל»[^·]*/g)||[]).join(' · '));
 await go('cust');
 const L1=await p.evaluate(k=>{const li=[...document.querySelectorAll('#lite details.off li')].find(li=>li.querySelector(`[data-key="${k}"]`));
  return li?{lab:(li.querySelector('.p.gry')||{}).textContent,txt:li.textContent,btn:(li.querySelector('button')||{}).dataset}:null},R0.key);
 ok('«טופלו»: DEMO-1007 עם «בנושא הזה», ההערה, וכפתור «החזר לנושא»',!!L1&&L1.lab==='בנושא הזה'&&L1.txt.includes('הלקוח עודכן, ממתינים לספק')&&L1.btn.tp==='tpundone'&&L1.btn.t==='cust'&&/החזר לנושא/.test(L1.txt),L1&&L1.txt.slice(0,120));

 /* 3 · ביטול «בנושא הזה» — הכול חוזר בדיוק */
 await p.click('#lite details.off summary');await p.click(`#lite [data-tp="tpundone"][data-key="${R0.key}"]`);await p.waitForTimeout(300);
 const C2=await C(),R2=await R(),T2=await p.evaluate(k=>({tp:TPMK[k]||null,toast:(document.getElementById('toast')||{}).textContent||''}),R0.key);
 ok('«החזר לנושא»: הסימון נמחק, ההודעה אומרת שהפריט חזר, וכל המונים — בדיוק כמו לפני הסימון',
  !T2.tp&&JSON.stringify(C2)===JSON.stringify(C0)&&JSON.stringify(R2)===JSON.stringify(R0)&&/בוטל/.test(T2.toast)&&/חזר לנושא/.test(T2.toast),T2.toast);

 /* 4 · «טופל בכל הנושאים» — הסימון של הכלי המלא, כמו קודם */
 await p.click(sel);await p.fill('#tpdnN','הוזמן בדחוף');await p.click('#tpdnAll');await p.waitForTimeout(400);
 const C3=await C(),R3=await R(),T3=await p.evaluate(k=>({m:MARKS[k]||null,tp:TPMK[k]||null,toast:(document.getElementById('toast')||{}).textContent||'',s:TOPICS.short.t}),R0.key);
 ok('«טופל בכל הנושאים»: סימון handled של הכלי המלא, עם ההערה; הפריט ירד מ«הזמנות לקוח» וגם מ«מלאי 0»',
  T3.m&&T3.m.t==='handled'&&T3.m.note==='הוזמן בדחוף'&&!T3.tp&&R3.mark==='handled'&&!R3.in.length,JSON.stringify({in:R3.in,m:T3.m&&T3.m.t}));
 ok('…המונים של שני הנושאים יורדים ב-1, ושאר הנושאים לא זזו',C3.rows.cust===C0.rows.cust-1&&C3.rows.short===C0.rows.short-1&&TP_REAL_OTHER(C0,C3),JSON.stringify(C3.rows));
 ok('…והכלי המלא רואה «טופל» (כמו לפני השינוי)',R3.cat!==R0.cat&&C3.marks!==C0.marks&&C3.q.marked===C0.q.marked+1,`${R0.cat} → ${R3.cat}`);
 ok('…וההודעה אומרת «בכל הנושאים ובכלי המלא» ושירד גם מ«מלאי 0»',T3.toast.includes('בכל הנושאים ובכלי המלא')&&T3.toast.includes(`ירד גם מ«${T3.s}»`),T3.toast);
 const L3=await p.evaluate(k=>{const li=[...document.querySelectorAll('#lite details.off li')].find(li=>li.querySelector(`[data-key="${k}"]`));return li?{lab:(li.querySelector('.p.gry')||{}).textContent,tp:(li.querySelector('button')||{}).dataset.tp}:null},R0.key);
 ok('«טופלו»: DEMO-1007 עם «בכל הנושאים» וכפתור «החזר לכל הנושאים»',!!L3&&L3.lab==='בכל הנושאים'&&L3.tp==='undone',JSON.stringify(L3));
 /* 5 · ביטול «בכל הנושאים» */
 await p.click('#lite details.off summary');await p.click(`#lite [data-tp="undone"][data-key="${R0.key}"]`);await p.waitForTimeout(400);
 const C4=await C(),R4=await R();
 ok('«החזר לכל הנושאים»: הסימון בוטל וכל המונים — בדיוק כמו לפני',JSON.stringify(C4)===JSON.stringify(C0)&&JSON.stringify(R4)===JSON.stringify(R0),JSON.stringify(C4.rows));

 /* 6 · מקש D — «טופל בנושא הזה» */
 await go('cust');
 await p.focus(`#lite tr.r[data-tp-row="${await p.evaluate(()=>TP.shown.findIndex(r=>r.pn==='DEMO-1007'))}"]`);await p.keyboard.press('d');await p.waitForTimeout(300);
 const D1=await p.evaluate(k=>{const r=QF.all.find(x=>x.pn==='DEMO-1007');return {on:tpMkOn(r,'cust'),m:!!MARKS[k],short:tpRows('short',true).includes(r)}},R0.key);
 ok('מקש D: «טופל בנושא הזה» — לא בכלי המלא, והפריט עדיין ב«מלאי 0»',D1.on&&!D1.m&&D1.short,JSON.stringify(D1));
 await p.evaluate(()=>{const r=QF.all.find(x=>x.pn==='DEMO-1007');tpMkSet(r,'cust',null);tpRender()});

 /* 7 · «כל הפריטים» — אין «נושא הזה», רק «בכל הנושאים»; Esc לא מסמן */
 await go('all');await p.click(sel);
 const P7=await p.evaluate(()=>({ok:(document.getElementById('tpdnOk')||{}).textContent||'',all:!!document.getElementById('tpdnAll')}));
 await p.press('#tpdnN','Escape');await p.waitForTimeout(150);
 const E7=await p.evaluate(k=>!MARKS[k]&&!TPMK[k],R0.key);
 ok('«כל הפריטים»: כפתור אחד — «טופל בכל הנושאים»; Esc סוגר בלי לסמן',/טופל בכל הנושאים/.test(P7.ok)&&!/בנושא הזה/.test(P7.ok)&&!P7.all&&E7,P7.ok);

 /* 8 · סימון handled קיים — בלי שינוי בדיעבד: «בכל הנושאים», כמו קודם */
 await go('cust');
 const H8=await p.evaluate(()=>{const r=QF.all.find(x=>x.pn==='DEMO-1007');setMark(r,'handled','סימון מלפני השינוי');tpRender();
  const v={in:TP_REAL.filter(t=>tpRows(t,true).includes(r)),lab:([...document.querySelectorAll('#lite details.off li')].find(li=>li.querySelector(`[data-key="${markKey(r)}"]`))||{querySelector:()=>null}).querySelector('.p.gry')};
  v.lab=v.lab?v.lab.textContent:null;setMark(r,'','');tpRender();return v});
 ok('סימון «טופל» קיים (מהכלי המלא) — הפריט מחוץ לכל הנושאים ומוצג «בכל הנושאים», כמו קודם',!H8.in.length&&H8.lab==='בכל הנושאים',JSON.stringify(H8));
 ok('…ואחרי ביטולו — המונים כמו בהתחלה',JSON.stringify(await C())===JSON.stringify(C0));

 /* 9 · סימון לנושא שפג (7 ימים) — הפריט חוזר עם 📝; סימון שהמצב החמיר מאז — חוזר מיד עם ⚠ */
 const G9=await p.evaluate(()=>{const r=QF.all.find(x=>x.pn==='DEMO-1007'),k=markKey(r),row=()=>{const b=document.querySelector(`#lite [data-tp="done"][data-key="${k}"]`);const i=b&&b.closest('tr').querySelector('.tpnote');return i?{t:i.textContent,ti:i.title}:null};
  tpMkEdit(k,e=>{e.cust={ts:Date.now()-8*864e5,note:'נבדק לפני שבוע',snap:markSnap(r)}});tpRender();
  const old={in:tpRows('cust',true).includes(r),row:row(),list:!!document.querySelector(`#lite details.off [data-key="${k}"]`)};
  tpdShow(r);old.card=(document.querySelector('#tpd .tpprev')||{}).textContent||'';tpdClose();
  const g=markCustGap(r),f=Math.max(0,r.free||0);
  tpMkEdit(k,e=>{e.cust={ts:Date.now(),note:'הוזמן',snap:{free:f>0?f:3,gap:Math.max(0,g-1)}}});tpRender();
  const worse={g,in:tpRows('cust',true).includes(r),row:row(),list:!!document.querySelector(`#lite details.off [data-key="${k}"]`)};
  tpdShow(r);worse.card=(document.querySelector('#tpd .tpprev')||{}).textContent||'';tpdClose();
  tpMkSet(r,'cust',null);tpRender();return {old,worse}});
 ok('סימון בנושא שפג אחרי 7 ימים: הפריט חוזר לנושא, עם 📝 וההערה, ואינו ב«טופלו»',
  G9.old.in&&G9.old.row&&G9.old.row.t==='📝'&&G9.old.row.ti.includes('נבדק לפני שבוע')&&!G9.old.list&&/סומן «טופל» ב-/.test(G9.old.card)&&/וחזר לרשימה/.test(G9.old.card),JSON.stringify(G9.old).slice(0,160));
 ok('סימון בנושא שהמצב החמיר מאז: חוזר מיד, עם ⚠ ו«החמיר מאז הסימון»',
  G9.worse.in&&G9.worse.row&&G9.worse.row.t==='⚠'&&/החמיר מאז הסימון/.test(G9.worse.row.ti)&&!G9.worse.list&&/החמיר מאז הסימון/.test(G9.worse.card),JSON.stringify(G9.worse).slice(0,180));
 ok('ובסוף — המונים כמו בהתחלה',JSON.stringify(await C())===JSON.stringify(C0));
 ok('ההדגמה לא כתבה לאחסון',await p.evaluate(k=>localStorage.getItem(k),TK)===null);
 await ctx.close();

 /* ======================= B · הפיקסצ׳ר: שמירה, גיבוי, לשוניות, הכלי המלא, הדגמה ======================= */
 const c2=await mkCtx();
 const open=async q=>{const P=await c2.newPage();P.on('pageerror',e=>errs.push(e.message));await P.goto(HTML+q);await P.waitForTimeout(400);
  await P.setInputFiles('#f',XL);await P.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length>0&&!LOADJOB,null,{timeout:120000});await P.waitForTimeout(300);return P};
 const full=P=>P.evaluate(()=>({q:Object.fromEntries(Object.entries(QF).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,v.length])),qt:['home','follow','month','cap'].map(k=>navCount(k).n),
  cats:Object.fromEntries(QF.all.map(r=>[markKey(r),r.cat]))}));
 const F0=await open('?nobrief=1');const full0=await full(F0);await F0.close();
 const A=await open('?topics');await A.waitForSelector('#lite');
 const pick=await A.evaluate(()=>{TP.view='';TP.tab='cust';TP.cat={};tpRender();const L=TP.shown.filter(x=>tpOthers(x).length);
  return {key:markKey(L[0]),pn:L[0].pn,oth:tpOthers(L[0]),key2:markKey(L[1]),pn2:L[1].pn,oth2:tpOthers(L[1])}});
 const Bt=await open('?topics');await Bt.waitForSelector('#lite');
 const b0=await Bt.evaluate(pk=>{TP.view='';TP.tab=pk.oth[0];TP.cat={};tpRender();const r=QF.all.find(x=>markKey(x)===pk.key);return {cust:tpRows('cust',true).includes(r),oth:tpRows(pk.oth[0],true).includes(r)}},pick);
 await A.click(`#lite [data-tp="done"][data-key="${pick.key}"]`);await A.fill('#tpdnN','נבדק');await A.press('#tpdnN','Enter');await A.waitForTimeout(400);
 const st=await A.evaluate(k=>{let v=null;try{v=JSON.parse(localStorage.getItem(k))}catch(_){}return v},TK);
 ok('B · נשמר באחסון (planner_tpmarks_v1): המפתח של הפריט, הנושא, ההערה',!!st&&!!st[pick.key]&&!!st[pick.key].cust&&st[pick.key].cust.note==='נבדק'&&Object.keys(st).length===1,JSON.stringify(st).slice(0,120));
 await Bt.waitForTimeout(600);
 const b1=await Bt.evaluate(pk=>{const r=QF.all.find(x=>markKey(x)===pk.key);return {has:!!(TPMK[pk.key]&&TPMK[pk.key].cust),cust:tpRows('cust',true).includes(r),oth:tpRows(pk.oth[0],true).includes(r)}},pick);
 ok('B · לשונית שנייה פתוחה מקבלת את הסימון מיד: הפריט ירד מ«הזמנות לקוח» ונשאר בנושא האחר',b0.cust&&b0.oth&&b1.has&&!b1.cust&&b1.oth,JSON.stringify({b0,b1}));
 ok('B · הגיבוי (stateBlob) כולל את הסימונים לפי נושא',await A.evaluate(k=>stateBlob().keys[k]===localStorage.getItem(k),TK));
 await A.reload();await A.setInputFiles('#f',XL);await A.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length>0&&!LOADJOB,null,{timeout:120000});await A.waitForSelector('#lite');
 const a1=await A.evaluate(pk=>{TP.view='';TP.tab='cust';TP.cat={};tpRender();const r=QF.all.find(x=>markKey(x)===pk.key);
  const li=[...document.querySelectorAll('#lite details.off li')].find(li=>li.querySelector(`[data-key="${pk.key}"]`));
  return {on:tpMkOn(r,'cust'),cust:tpRows('cust',true).includes(r),oth:pk.oth.every(t=>tpRows(t,true).includes(r)),lab:li?(li.querySelector('.p.gry')||{}).textContent:null,note:li?li.textContent.includes('נבדק'):false}},pick);
 ok('B · אחרי רענון וטעינה מחדש: הסימון נשאר — מחוץ ל«הזמנות לקוח», בנושאים האחרים, וב«טופלו» «בנושא הזה» עם ההערה',a1.on&&!a1.cust&&a1.oth&&a1.lab==='בנושא הזה'&&a1.note,JSON.stringify(a1));
 const F1=await open('?nobrief=1');const full1=await full(F1);
 ok('B · הכלי המלא אינו רואה «טופל בנושא הזה»: כל התורים, הטאבים והסיווג של כל פריט — בדיוק כמו לפני',JSON.stringify(full1)===JSON.stringify(full0),JSON.stringify(full1.qt));
 /* סימון handled קיים (לפני השינוי) — אותה משמעות: מחוץ לכל הנושאים */
 await F1.evaluate(pk=>{setMark(QF.all.find(x=>markKey(x)===pk.key2),'handled','סימון ישן')},pick);await F1.waitForTimeout(300);await F1.close();
 await A.reload();await A.setInputFiles('#f',XL);await A.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length>0&&!LOADJOB,null,{timeout:120000});await A.waitForSelector('#lite');
 const a2=await A.evaluate(pk=>{TP.view='';TP.tab='cust';TP.cat={};tpRender();const r=QF.all.find(x=>markKey(x)===pk.key2);
  const li=[...document.querySelectorAll('#lite details.off li')].find(li=>li.querySelector(`[data-key="${pk.key2}"]`));
  return {in:TP_REAL.filter(t=>tpRows(t,true).includes(r)),lab:li?(li.querySelector('.p.gry')||{}).textContent:null}},pick);
 ok('B · סימון «טופל» שנשמר בכלי המלא — בתצוגת 4 הנושאים מחוץ לכל הנושאים, «בכל הנושאים» (בלי שינוי בדיעבד)',!a2.in.length&&a2.lab==='בכל הנושאים'&&pick.oth2.length>0,JSON.stringify(a2));
 /* הדגמה: הסימונים האמיתיים לא נראים ולא נכתבים, וחוזרים ביציאה */
 const raw0=await A.evaluate(k=>localStorage.getItem(k),TK);
 await A.evaluate(()=>demoStart());await A.waitForFunction(()=>DEMO&&QF&&QF.all&&QF.all.some(r=>r.pn==='DEMO-1007')&&!LOADJOB,null,{timeout:120000});await A.waitForTimeout(300);
 const dm=await A.evaluate(()=>{const empty=!Object.keys(TPMK).length;TP.view='';TP.tab='cust';TP.cat={};tpRender();const r=QF.all.find(x=>x.pn==='DEMO-1007');tpDoneNext(r,'בהדגמה');return {empty,on:tpMkOn(r,'cust')}});
 const raw1=await A.evaluate(k=>localStorage.getItem(k),TK);
 const ex=await A.evaluate(pk=>{demoExit();return {real:!!(TPMK[pk.key]&&TPMK[pk.key].cust),demo:Object.keys(TPMK).some(k=>k.includes('DEMO-'))}},pick);
 ok('B · הדגמה: מתחילה בלי הסימונים האמיתיים, מסמנת בזיכרון בלבד, האחסון לא השתנה, והיציאה מחזירה את האמיתיים',dm.empty&&dm.on&&raw1===raw0&&ex.real&&!ex.demo&&await A.evaluate(k=>localStorage.getItem(k),TK)===raw0,JSON.stringify({dm,ex,same:raw1===raw0}));
 await c2.close();

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,3).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.log(out.join('\n'));console.error(e);process.exit(1)});
/* שאר הנושאים (לא cust ולא short) — אותו מספר שורות לפני ואחרי */
function TP_REAL_OTHER(a,b){return Object.keys(a.rows).filter(t=>t!=='cust'&&t!=='short').every(t=>a.rows[t]===b.rows[t])}
