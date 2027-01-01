/* ============ FIX4 §4 — תצוגת 4 הנושאים פשוטה יותר, בלי לאבד מידע (בקשת המעתד 4.12) ============
   «השאר את פס "בוער עכשיו" המלא בסקירה, כולל הקיצורים למק״טים. ב"חריגת צריכה" וב"טיוב נתונים" הצג גרסה
   קומפקטית. ב"טיוב נתונים" — פעולה קריאה בלי לפתוח את הכרטיס («לעדכן ROP ו-SS»), «ב-SAP» ו«מוצע» במפורש
   במקום כיוון החץ, ו-FOB ועמודות משניות בתפריט העמודות — בלי להסיר אותן מהייצוא. ניווט כהה, טבלה בהירה;
   אדום ללקוח שממתין בלי כיסוי, כתום לסיכון עתידי או לנתון חסר, כחול לבחירה; לא אדום בגלל גודל המונה.»
   תצוגה בלבד: אף חישוב, סיווג, מונה או ייצוא לא משתנה — כותרות ה-CSV של כל הנושאים נבדקות כאן מול main
   (a392f14), והערכים «פעולה בנושא» ב-CSV הם המשפט המלא, לא הנוסח הקצר שבתא.
   חלק א — נתוני ההדגמה המובנים (בדיקת הקבלה). חלק ב — הפיקסצ׳ר הסינתטי (124 שורות בטיוב נתונים).
   פריט עם «זמן אספקה חסר» אין בפיקסצ׳ר; לבדיקת הכתום מסמנים פריט אחד כך בזיכרון הדף, ומחזירים אחרי הבדיקה. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
/* כותרות ה-CSV ב-main (a392f14) — ה-CSV לא משתנה */
const CSV_HEAD={
 cust:'"מק״ט","תיאור","דגם","מתכנן","מצב","סוג MRP","הזמנת לקוח","מלאי פנוי","רכש פתוח","חסר מול מלאי ורכש","שווי ההזמנה","מטבע","אספקה הבאה (ETA)","מחיר FOB","פעולה בנושא","פעולה","סטטוס המלצה"',
 trend:'"מק״ט","תיאור","דגם","מתכנן","מצב","נק׳ הזמנה מוצעת","לפי המגמה (מייעץ)","3 ח׳ אחרונים — מנוקה","3 ח׳ אחרונים — בדוח","3 ח׳ קודמים — מנוקה","3 ח׳ קודמים — בדוח","שינוי","קצב לחודש","מלאי פנוי","מחיר FOB","מטבע","פעולה בנושא","פעולה","סטטוס המלצה"',
 short:'"מק״ט","תיאור","דגם","מתכנן","מצב","מלאי פנוי","קצב לחודש","אספקה עד סוף החודש (ETA)","להזמין","לא יסופק החודש","צפי סיום מלאי","אספקה הבאה (ETA)","זמן אספקה (ימים)","הזמנת לקוח","רכש פתוח","מחיר FOB","מטבע","פעולה בנושא","פעולה","סטטוס המלצה"',
 fix:'"מק״ט","תיאור","דגם","מתכנן","סוג MRP","שינוי פרופיל","נק הזמנה SAP","נק הזמנה מוצעת","מלאי ביטחון SAP","מלאי ביטחון מוצע","מה קבע את מלאי הביטחון","זמן אספקה מתוכנן ב-SAP (מקור)","רמת שירות","קצב לחודש","שווי שינוי","מטבע","מחיר FOB","פעולה בנושא","פעולה","סטטוס המלצה"',
 all:'"מק״ט","תיאור","דגם","מתכנן","סיווג","צריכה 11 חודשים","חסר","מלאי פנוי","לקוח","רכש פתוח","כיסוי (ח׳)","שווי עודף","מטבע","נושא","סטטוס המלצה"'};
const csvCells=line=>[...line.matchAll(/"((?:[^"]|"")*)"/g)].map(m=>m[1].replace(/""/g,'"'));
/* בדף: יחס ניגודיות, ורקע אפקטיבי (עולים עד רקע לא שקוף) */
const PAGE_HELP=()=>{
 window.__rgb=v=>{const d=document.createElement('i');d.style.color=v;document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c};
 window.__tok=n=>__rgb(getComputedStyle(document.getElementById('lite')).getPropertyValue(n).trim());
 window.__bg=el=>{for(let e=el;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor,m=c.match(/[\d.]+/g);if(m&&(m.length<4||+m[3]>0.5))return c}return 'rgb(255, 255, 255)'};
 window.__cr=(a,b)=>{const L=c=>{const m=c.match(/[\d.]+/g).slice(0,3).map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*m[0]+0.7152*m[1]+0.0722*m[2]};
  const x=L(a),y=L(b);return Math.round((Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)*100)/100}};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const errs=[];
 const open=async(q,w,h)=>{const ctx=await b.newContext({viewport:{width:w,height:h},acceptDownloads:true});
  await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HTML+q);await p.evaluate(()=>localStorage.clear());await p.reload();
  await p.waitForFunction(()=>typeof XLSX!=='undefined'&&XLSX.read,null,{timeout:60000});return p};

 /* ===== חלק א · נתוני ההדגמה (1366×768) ===== */
 {const p=await open('?topics',1366,768);
  await p.evaluate(()=>demoStart());await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(300);
  const D=await p.evaluate(()=>{const one=()=>{const el=document.querySelector('#lite .tpstick .burn');
    return {sm:!!el&&el.classList.contains('sm'),chips:[...document.querySelectorAll('#lite .burn [data-tp="burnpn"]')].map(x=>x.textContent.split('·')[0].trim()),all:!!(el&&el.querySelector('[data-tp="burnall"]')),
     ovf:document.documentElement.scrollWidth-document.documentElement.clientWidth}};
   const R={};TP.view='home';tpRender();R.home=one();
   for(const t of ['cust','trend','short','fix']){TP.view='';TP.tab=t;TP.cat={};TP.sort={};tpRender();R[t]=one()}
   const th=[...document.querySelectorAll('#lite thead th')],ai=th.findIndex(x=>x.dataset.tpSort==='act');
   const tds=[...document.querySelectorAll('#lite tbody tr.r')].map(tr=>tr.children[ai]);
   R.acts=tds.map(td=>td.textContent.trim());R.cut=tds.filter(td=>td.scrollWidth>td.clientWidth+1).length;
   R.tw=(e=>e?e.scrollWidth-e.clientWidth:0)(document.querySelector('#lite .tw'));return R});
  ok('א · הדגמה: «בוער עכשיו» המלא בסקירה — עם הקיצורים למק״טים (DEMO-1007 ראשון)',!D.home.sm&&D.home.chips.length===3&&D.home.chips[0]==='DEMO-1007'&&D.home.all,JSON.stringify(D.home.chips));
  ok('א · הדגמה: קומפקטי ב«חריגת צריכה» וב«טיוב נתונים», מלא בהזמנות לקוח ובמלאי 0',D.trend.sm&&D.fix.sm&&!D.trend.chips.length&&!D.fix.chips.length&&D.trend.all&&D.fix.all&&!D.cust.sm&&!D.short.sm&&D.cust.chips.length===3&&D.short.chips.length===3,
   JSON.stringify(Object.fromEntries(['home','cust','trend','short','fix'].map(t=>[t,D[t].sm]))));
  /* SS_FREQ (1.1.2027): 7 → 8. DEMO-1020 נצרך ב-11 מתוך 11 חודשים: ההמלצה 10/36 → 40/68, וההפרש מול ROP 25 ב-SAP כבר אינו «קטן מכדי לתקן» */
  ok('א · הדגמה, טיוב נתונים: הפעולה קריאה בלי הכרטיס — «לעדכן ROP ו-SS» (8) ו«להעלות פרופיל ל-ZM-C» (6), בלי חץ ובלי חיתוך',
   D.acts.filter(a=>a==='לעדכן ROP ו-SS').length===8&&D.acts.filter(a=>a==='להעלות פרופיל ל-ZM-C').length===6&&!D.acts.some(a=>/←/.test(a))&&D.cut===0,JSON.stringify([...new Set(D.acts)])+' · חתוכים '+D.cut);
  ok('א · הדגמה, 1366: אין גלילה אופקית — לא בדף ולא בטבלה',['home','cust','trend','short','fix'].every(t=>D[t].ovf<=0)&&D.tw<=1,'טבלה '+D.tw);
  await p.context().close()}

 /* ===== חלק ב · הפיקסצ׳ר (1366×768) ===== */
 const p=await open('?topics',1366,768);
 await p.setInputFiles('#f',XL);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForSelector('#lite table');
 await p.evaluate(PAGE_HELP);
 const tab=(t,c)=>p.evaluate(([t,c])=>{TP.view='';TP.tab=t;TP.cat=c?{[t]:c}:{};TP.sort={};TP.q='';TP.f={};TP.cf={};tpRender();window.scrollTo(0,0)},[t,c||'']);

 /* 1 · «בוער עכשיו»: מלא בסקירה, בהזמנות לקוח ובמלאי 0; קומפקטי בחריגת צריכה ובטיוב נתונים */
 const B=await p.evaluate(()=>{const one=()=>{const el=document.querySelector('#lite .tpstick .burn');return {sm:el.classList.contains('sm'),chips:el.querySelectorAll('[data-tp="burnpn"]').length,all:!!el.querySelector('[data-tp="burnall"]'),h:el.getBoundingClientRect().height,title:el.title}};
  const R={};TP.view='home';tpRender();R.home=one();for(const t of ['cust','trend','short','fix']){TP.view='';TP.tab=t;TP.cat={};tpRender();R[t]=one()}return R});
 ok('1 · הפס המלא (עם 3 קיצורים) בסקירה, בהזמנות לקוח ובמלאי 0',['home','cust','short'].every(t=>!B[t].sm&&B[t].chips===3&&B[t].all&&!B[t].title));
 ok('1 · בחריגת צריכה ובטיוב נתונים — קומפקטי: בלי קיצורים, עם «לכל ההזמנות» ו-title, ונמוך מהמלא',['trend','fix'].every(t=>B[t].sm&&B[t].chips===0&&B[t].all&&B[t].title.includes('הדחופים:')&&B[t].h<B.home.h),
  JSON.stringify(Object.fromEntries(['home','trend','fix'].map(t=>[t,Math.round(B[t].h)]))));

 /* 2 · טיוב נתונים: הפעולה בתא — קצרה, נגזרת מאותם נתונים; המשפט המלא ב-title; בלי חיתוך ב-1366 */
 await tab('fix');
 const A=await p.evaluate(()=>{const th=[...document.querySelectorAll('#lite thead th')],ai=th.findIndex(x=>x.dataset.tpSort==='act');
  const trs=[...document.querySelectorAll('#lite tbody tr.r')],R={n:trs.length,bad:[],cut:0,par:{},prof:{},kinds:{}};
  trs.forEach((tr,i)=>{const r=TP.shown[i],td=tr.children[ai],a=td.textContent.trim(),tip=(td.querySelector('span[title]')||{}).title,q=tpRec(r);
   if(a!==tpTopicAct('fix',r,1)||tip!==tpTopicAct('fix',r)||/←/.test(a))R.bad.push(r.pn+':'+a);
   if(td.scrollWidth>td.clientWidth+1)R.cut++;
   const data=tpLtMissing(r)||tpSrvMissing(r),param=tpInFix(r)&&!recNA(r)&&!q.na,prof=profActive(r);
   if(!data&&param){const x=[];if(q.rop!==r.rop)x.push('ROP');if(q.ss!==r.ss)x.push('SS');const exp=x.length?`לעדכן ${x.join(' ו-')}`:tpAct(r);
    R.par[a]=(R.par[a]||0)+1;if(a!==exp)R.bad.push('param:'+r.pn+':'+a+'≠'+exp)}
   else if(!data&&prof){const i=profInfo(r),s=profStatus(r),tg=PROF_NAME[i.tgt];const exp=/^(להעלות|להוריד)$/.test(s.t)?`${s.t} פרופיל ל-${tg}`:`לבדוק מעבר ל-${tg}`;
    R.prof[a]=(R.prof[a]||0)+1;if(a!==exp)R.bad.push('prof:'+r.pn+':'+a+'≠'+exp)}});
  R.tw=(e=>e?e.scrollWidth-e.clientWidth:0)(document.querySelector('#lite .tw'));R.ovf=document.documentElement.scrollWidth-document.documentElement.clientWidth;return R});
 ok('2 · כל תא «פעולה» בטיוב = הנוסח הקצר, וב-title המשפט המלא; בלי חץ',A.n>100&&!A.bad.length,A.n+' שורות · '+A.bad.slice(0,3).join(' | '));
 ok('2 · עדכון פרמטרים: «לעדכן ROP ו-SS» כששניהם משתנים, «לעדכן ROP» / «לעדכן SS» כשרק אחד',(A.par['לעדכן ROP ו-SS']||0)>0&&Object.keys(A.par).every(k=>/^לעדכן (ROP ו-SS|ROP|SS)$/.test(k)||!/^לעדכן /.test(k)),JSON.stringify(A.par));
 ok('2 · שינוי פרופיל: «להעלות פרופיל ל-ZM-C», «לבדוק מעבר ל-ZM-C» — היעד כתוב, בלי חץ',(A.prof['להעלות פרופיל ל-ZM-C']||0)>0&&(A.prof['לבדוק מעבר ל-ZM-C']||0)>0&&Object.keys(A.prof).every(k=>/^(להעלות|להוריד) פרופיל ל-ZM-[ABC]$|^לבדוק מעבר ל-ZM-[ABC]$/.test(k)),JSON.stringify(A.prof));
 ok('2 · 1366: אף תא «פעולה» לא חתוך, ואין גלילה אופקית בדף ובטבלה',A.cut===0&&A.ovf<=0&&A.tw<=1,`חתוכים ${A.cut} · דף ${A.ovf} · טבלה ${A.tw}`);

 /* 3 · «ב-SAP» ו«מוצע» ליד הערכים; הכותרות; BiDi */
 const K=await p.evaluate(()=>{const th=[...document.querySelectorAll('#lite thead th')],H=th.map(x=>x.textContent.replace(/[▲▼▾]/g,'').trim());
  const ix=k=>th.findIndex(x=>x.dataset.tpSort===k),ri=ix('rop'),si=ix('ss'),mi=ix('mrp');const R={H,bad:[],n:0,iso:true,order:true,mrpN:0};
  [...document.querySelectorAll('#lite tbody tr.r')].forEach((tr,i)=>{const r=TP.shown[i],q=tpRec(r);
   for(const [c,k] of [[ri,'rop'],[si,'ss']]){const td=tr.children[c],kv=[...td.querySelectorAll('.tpkv')];R.n++;
    const got=kv.map(x=>[x.querySelector('i').textContent,x.querySelector(':scope>span').textContent.trim()]);
    const exp=q.na==='lt'?[['ב-SAP',tpN(r[k])],['מוצע','LT חסר']]:q.na?[['ב-SAP',tpN(r[k])]]:[['ב-SAP',tpN(r[k])],['מוצע',tpN(q[k])+(q.src==='sim'?' ZM-C':'')]];
    if(JSON.stringify(got)!==JSON.stringify(exp))R.bad.push(r.pn+':'+k+':'+JSON.stringify(got));
    for(const x of kv){const l=x.querySelector('i'),v=x.querySelector(':scope>span');
     if(getComputedStyle(l).unicodeBidi!=='isolate'||getComputedStyle(v).unicodeBidi!=='isolate')R.iso=false;
     if(l.getBoundingClientRect().left<v.getBoundingClientRect().right-1)R.order=false}}   /* RTL: התווית מימין לערך */
   const m=tr.children[mi],mk=[...m.querySelectorAll('.tpkv')].map(x=>[x.querySelector('i').textContent,x.querySelector(':scope>span').textContent.trim()]);
   if(profActive(r)){R.mrpN++;if(JSON.stringify(mk)!==JSON.stringify([['ב-SAP',r.mrp||'—'],['מוצע',PROF_NAME[profInfo(r).tgt]]])||!m.querySelector('.tpkv+.tpkv b'))R.bad.push('mrp:'+r.pn)}
   else if(mk.length||m.textContent.trim()!==(r.mrp||'—'))R.bad.push('mrp0:'+r.pn)});
  return R});
 ok('3 · הכותרות: «נק׳ הזמנה (ROP)» ו«מלאי ביטחון (SS)», ואין חץ באף כותרת בטיוב',K.H.includes('נק׳ הזמנה (ROP)')&&K.H.includes('מלאי ביטחון (SS)')&&!K.H.some(h=>h.includes('←')),K.H.join(' | '));
 ok('3 · בכל תא ROP/SS: «ב-SAP» וערך ה-SAP, «מוצע» וההמלצה (או «LT חסר»); בסוג MRP — «ב-SAP» ו«מוצע» לפריט עם שינוי פרופיל',K.n>200&&K.mrpN>0&&!K.bad.length,`${K.n} תאים · ${K.mrpN} פרופיל · ${K.bad.slice(0,3).join(' | ')}`);
 ok('3 · התווית והערך מבודדים (BiDi), והתווית מימין לערך — «ב-SAP 2» לא מתערבב ל«ב-2 SAP»',K.iso&&K.order,JSON.stringify({iso:K.iso,order:K.order}));

 /* 4 · עמודות משניות בתפריט, לא בטבלה; FOB גלוי בשאר הנושאים; ה-CSV — אותן כותרות כמו ב-main */
 await tab('fix');
 const C=await p.evaluate(()=>({H:[...document.querySelectorAll('#lite thead th')].map(x=>x.dataset.tpSort)}));
 await p.click('#lite [data-tp="cols"]');
 C.menu=await p.evaluate(()=>Object.fromEntries(['fob','src','rate','lt','srv'].map(k=>{const i=document.querySelector(`#lite [data-tpc-vis="${k}"]`);return [k,i?i.checked:null]})));
 for(const k of ['fob','src','rate'])await p.check(`#lite [data-tpc-vis="${k}"]`);
 C.on=await p.evaluate(()=>[...document.querySelectorAll('#lite thead th')].map(x=>x.dataset.tpSort));
 await p.evaluate(()=>{for(const k of ['fob','src','rate'])tpColsVis('fix',k,false);TP.colsOpen=false;tpRender()});
 C.back=await p.evaluate(()=>[...document.querySelectorAll('#lite thead th')].map(x=>x.dataset.tpSort).join(','));
 ok('4 · טיוב נתונים: FOB, «מה קבע את מלאי הביטחון» ו«קצב לחודש» לא בטבלה; זמן אספקה ורמת שירות כן',!['fob','src','rate'].some(k=>C.H.includes(k))&&C.H.includes('lt')&&C.H.includes('srv'),C.H.join(','));
 ok('4 · שלושתן בתפריט «עמודות», לא מסומנות, ונדלקות ממנו',C.menu.fob===false&&C.menu.src===false&&C.menu.rate===false&&C.menu.lt===true&&C.menu.srv===true&&['fob','src','rate'].every(k=>C.on.includes(k))&&C.back===C.H.join(','),JSON.stringify(C.menu));
 const FV={};for(const t of ['cust','trend','short']){await tab(t);FV[t]=await p.evaluate(()=>[...document.querySelectorAll('#lite thead th')].some(x=>x.dataset.tpSort==='fob'))}
 ok('4 · בהזמנות לקוח, בחריגת צריכה ובמלאי 0 — «מחיר FOB» גלוי כמו קודם',Object.values(FV).every(Boolean),JSON.stringify(FV));
 const CSV={};
 for(const t of ['cust','trend','short','fix','all']){await tab(t);
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#lite [data-tp="csv"]')]);
  CSV[t]=fs.readFileSync(await dl.path(),'utf8').replace(/^﻿/,'').split('\r\n')}
 ok('4 · ה-CSV לא השתנה: הכותרות של כל הנושאים זהות ל-main, כולל העמודות שהוסתרו',Object.keys(CSV_HEAD).every(t=>CSV[t][0]===CSV_HEAD[t]),Object.keys(CSV_HEAD).filter(t=>CSV[t][0]!==CSV_HEAD[t]).join(','));
 {await tab('fix');const exp=await p.evaluate(()=>TP.list.map(r=>[tpTopicAct('fix',r),tpTopicAct('fix',r,1)]));
  const H=csvCells(CSV.fix[0]),ia=H.indexOf('פעולה בנושא'),rows=CSV.fix.slice(1).filter(Boolean).map(csvCells);
  const okRows=rows.length===exp.length&&rows.every((c,i)=>c[ia]===exp[i][0]),diff=exp.filter(x=>x[0]!==x[1]).length;
  ok('4 · ב-CSV «פעולה בנושא» = המשפט המלא (לא הנוסח הקצר שבתא)',ia>=0&&okRows&&diff>0,`${rows.length} שורות · ${diff} שבהן הקצר שונה`)}

 /* 5 · צבעים */
 const P=await p.evaluate(()=>{const cats=Object.fromEntries(['cust','trend','short','fix'].map(t=>[t,Object.fromEntries(TOPICS[t].cats.map(c=>[c[0],c[2]]))]));
  const reds={};for(const t of ['cust','trend','short','fix']){TP.view='';TP.tab=t;TP.cat={};tpRender();reds[t]=document.querySelectorAll('#lite tbody .p.red,#lite .tile.red').length}
  TP.view='home';tpRender();const hc=[...document.querySelectorAll('#lite .tpboard .hc.urg')].map(b=>[b.dataset.tpGo+':'+b.dataset.tpGocat,b.classList.contains('red')?'red':b.classList.contains('amb')?'amb':'?',getComputedStyle(b).color]);
  const nav=getComputedStyle(document.querySelector('#lite nav'));const on=document.querySelector('#lite nav button.on');
  return {cats,reds,hc,red:__tok('--critical'),high:__tok('--high'),navLine:nav.borderBottomColor,track:__tok('--shell-track'),onLine:getComputedStyle(on).borderBottomColor,mark:__tok('--mark')}});
 ok('5 · תת-הקטגוריות: אדום רק ל«אין רכש כלל»; כתום לסיכון ולנתון חסר; השאר אפור — אין כחול או סגול (כחול לבחירה)',
  JSON.stringify(P.cats)===JSON.stringify({cust:{none:'red',part:'amb'},trend:{up:'amb',down:'gry',first:'gry',peak:'amb'},short:{zero:'amb',month:'amb',eta:'amb'},fix:{prof:'gry',pup:'amb',pdown:'gry',pmix:'gry',data:'amb'}}),JSON.stringify(P.cats));
 ok('5 · אדום בטבלה ובאריחים רק בהזמנות לקוח',P.reds.cust>0&&P.reds.trend===0&&P.reds.short===0&&P.reds.fix===0,JSON.stringify(P.reds));
 ok('5 · בסקירה: «אין רכש כלל» אדום, «מלאי 0 עכשיו» כתום',P.hc.some(([k,c,col])=>k==='cust:none'&&c==='red'&&col===P.red)&&P.hc.some(([k,c,col])=>k==='short:zero'&&c==='amb'&&col===P.high)&&P.hc.every(([k,c])=>c==='red'?k==='cust:none':true),JSON.stringify(P.hc));
 ok('5 · הניווט: הלשונית הפעילה מסומנת בכחול (--mark), והקו שמתחת לניווט ניטרלי',P.onLine===P.mark&&P.navLine===P.track,JSON.stringify({on:P.onLine,mark:P.mark,line:P.navLine}));
 await tab('fix','pup');await p.click('#lite tbody tr.r');await p.waitForTimeout(150);
 const SEL=await p.evaluate(()=>{const t=document.querySelector('#lite .tile.on'),tr=document.querySelector('#lite tbody tr.r.on');
  return {tile:[getComputedStyle(t).outlineColor,getComputedStyle(t).backgroundColor],row:getComputedStyle(tr.children[1]).backgroundColor,line:__tok('--mark-line'),bg:__tok('--mark-bg')}});
 await p.evaluate(()=>{tpdClose();TP.cat={};tpRender()});
 ok('5 · הבחירה בכחול: האריח הנבחר והשורה הפתוחה (--mark-line, --mark-bg)',SEL.tile[0]===SEL.line&&SEL.tile[1]===SEL.bg&&SEL.row===SEL.bg,JSON.stringify(SEL));

 /* 6 · נתון חסר בכתום: פריט אחד מסומן בזיכרון הדף «זמן אספקה חסר» — ומוחזר */
 const L=await p.evaluate(()=>{const r=TOPICS.fix.rows().find(x=>!x.noStock&&!x.isOD&&!x.ltBad&&!profActive(x)&&tpInFix(x));if(!r)return null;
  const keep={};for(const k of ['ltBad','ltRaw'])keep[k]=k in r?[r[k]]:null;r.ltBad=true;r.ltRaw='';
  const res={pn:r.pn};
  TP.view='';TP.tab='fix';TP.cat={fix:'data'};tpRender();
  const th=[...document.querySelectorAll('#lite thead th')],ix=k=>th.findIndex(x=>x.dataset.tpSort===k),tr=[...document.querySelectorAll('#lite tbody tr.r')].find((x,i)=>TP.shown[i]===r);
  res.inData=!!tr;
  if(tr){const lr=tr.children[ix('rop')].querySelector('b.lt'),ll=tr.children[ix('lt')].querySelector('b.lt'),a=tr.children[ix('act')];
   res.rop=lr?[lr.textContent,getComputedStyle(lr).color,__cr(getComputedStyle(lr).color,__bg(lr))]:null;res.lt=ll?[ll.textContent,getComputedStyle(ll).color]:null;
   res.act=[a.textContent.trim(),(a.querySelector('span[title]')||{}).title]}
  const u=document.querySelector('[data-tp-tab="fix"] .u');res.badge=u?[u.className,u.textContent,getComputedStyle(u).backgroundColor]:null;
  TP.view='home';tpRender();const hc=document.querySelector('#lite .tpboard .hc[data-tp-go="fix"][data-tp-gocat="data"]');res.hc=hc?[hc.className,getComputedStyle(hc).color]:null;
  TP.view='';TP.tab='fix';TP.cat={fix:'data'};tpRender();tpdShow(r);
  /* בטבלת הכרטיס: ערך ה-SAP («ריק»), «זמן אספקה חסר» ו«לא ניתן לחשב»; והמסגרת של «אזהרת זמן אספקה» */
  res.card=[...document.querySelectorAll('#tpd td b')].filter(x=>[LT_MSG,LT_NA,'ריק'].includes(x.textContent.trim())).map(x=>[x.textContent.trim().slice(0,14),getComputedStyle(x).color]);
  res.sec=[...document.querySelectorAll('#tpd section.q3')].filter(x=>(x.querySelector('h3')||{}).textContent==='אזהרת זמן אספקה').map(x=>[x.className,getComputedStyle(x).borderInlineStartColor]);
  tpdClose();
  for(const k of ['ltBad','ltRaw']){if(keep[k])r[k]=keep[k][0];else delete r[k]}
  TP.cat={};tpRender();res.back=tpRows('fix',true).filter(TOPICS.fix.cats.find(c=>c[0]==='data')[3]).length;res.badgeBack=!document.querySelector('[data-tp-tab="fix"] .u');
  res.high=__tok('--high'),res.amb=__tok('--shell-warn'),res.crit=__tok('--critical');return res});
 ok('6 · «LT חסר» בתא ROP ו«ריק» בעמודת זמן האספקה — כתום (--high), בניגודיות ≥4.5',!!L&&L.inData&&!!L.rop&&L.rop[0]==='LT חסר'&&L.rop[1]===L.high&&L.rop[2]>=4.5&&!!L.lt&&L.lt[0]==='ריק'&&L.lt[1]===L.high,JSON.stringify(L&&{rop:L.rop,lt:L.lt}));
 ok('6 · הפעולה: «להזין LT ב-SAP», והמשפט המלא ב-title',!!L&&!!L.act&&L.act[0]==='להזין LT ב-SAP'&&L.act[1]==='להזין זמן אספקה מתוכנן ב-SAP',JSON.stringify(L&&L.act));
 ok('6 · «1 שבורים» בלשונית — כתום, וכך גם השבב בסקירה',!!L&&!!L.badge&&L.badge[0]==='u amb'&&/^1 שבורים$/.test(L.badge[1])&&L.badge[2]===L.amb&&!!L.hc&&/\bamb\b/.test(L.hc[0])&&/\burg\b/.test(L.hc[0])&&L.hc[1]===L.high,JSON.stringify(L&&{b:L.badge,hc:L.hc}));
 ok('6 · בכרטיס: «ריק», «זמן אספקה חסר» ו«לא ניתן לחשב» — כתום; וגם המסגרת של «אזהרת זמן אספקה», לא אדום',!!L&&L.card.length>=3&&new Set(L.card.map(x=>x[0])).size>=3&&L.card.every(x=>x[1]===L.high)&&L.sec.length===1&&/\bamb\b/.test(L.sec[0][0])&&L.sec[0][1]===L.high,JSON.stringify(L&&{card:L.card,sec:L.sec}));
 ok('6 · אחרי ההחזרה — אין שבורים, והתגית ירדה',!!L&&L.back===0&&L.badgeBack);

 /* 7 · ניגודיות ≥4.5 — בהיר וכהה */
 const CON={};
 for(const dk of [false,true]){await p.evaluate(dk=>applyDark(dk),dk);await tab('fix','pup');await p.click('#lite tbody tr.r');await p.waitForTimeout(150);
  CON[dk?'dark':'light']=await p.evaluate(()=>{const R={};const c=(n,el,fg)=>{if(el)R[n]=__cr(fg||getComputedStyle(el).color,__bg(el))};
   const u=[...document.querySelectorAll('#lite nav .u')];c('badgeRed',u.find(x=>x.classList.contains('red')));c('badgeAmb',u.find(x=>x.classList.contains('amb')));
   c('label',document.querySelector('#lite tbody tr.r:not(.on) .tpkv i'));c('labelSel',document.querySelector('#lite tbody tr.r.on .tpkv i'));
   c('rowSel',document.querySelector('#lite tbody tr.r.on td:first-child b'));c('tileSel',document.querySelector('#lite .tile.on span'));
   c('navOn',document.querySelector('#lite nav button.on'));c('burnSm',document.querySelector('#lite .burn.sm span'));
   tpdClose();TP.view='home';tpRender();const h=document.querySelector('#lite .tpboard .hc.urg.amb span');c('chipAmb',h);c('chipRed',document.querySelector('#lite .tpboard .hc.urg.red span'));
   return R})}
 await p.evaluate(()=>applyDark(false));
 const low=Object.entries(CON).flatMap(([m,o])=>Object.entries(o).filter(([,v])=>!(v>=4.5)).map(([k,v])=>m+':'+k+'='+v));
 ok('7 · ניגודיות ≥4.5 בבהיר ובכהה: התגיות, התוויות «ב-SAP»/«מוצע», הבחירה, הלשונית הפעילה, הפס הקומפקטי, שבבי הסקירה',
  low.length===0&&Object.values(CON).every(o=>Object.keys(o).length===10),JSON.stringify(CON));

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0);
})().catch(e=>{console.log(out.join('\n'));console.error(e);process.exit(1)});
