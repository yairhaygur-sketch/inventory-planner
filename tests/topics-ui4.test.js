/* ============ TP_RESET + TP_QCLEAR + TP_XCOLS + בלי בחירת מתכנן (בקשות המעתד 29.11) ============
   1. «⟲ איפוס סינונים» — מופיע רק כשמשהו פעיל, ומנקה חיפוש, תת-קטגוריה, «סינון» וסינוני כותרות בכל הנושאים.
   2. בחירת המתכנן הוסרה מהסרגל (גם בלוח ההגעות).
   3. «עמודות» — גם העמודות של הכלי המלא (אותו ערך ואותו תא), מיון וסינון בכותרת; ה-CSV לא משתנה.
   4. ✕ בשורת החיפוש. במסך בלבד. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.join(SD,'..','index.html')+'?topics');
 await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});
 await p.setInputFiles('#f',XL);
 await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForSelector('#lite table');await p.evaluate(()=>{if(TP.view==='home'){TP.view='';tpRender()}});   /* TP_HOME (29.11): הכלי נוחת ב«סקירה» — לנושא הראשון, כמו קודם */

 /* 2 · בלי בחירת מתכנן */
 const P=await p.evaluate(()=>{TP.tab='cust';tpRender();const a=!!document.querySelector('#lite [data-tp="pl"]');TP.view='arr';tpRender();const c=!!document.querySelector('#lite [data-tp="pl"]');TP.view='';tpRender();return {a,c}});
 ok('אין בחירת מתכנן בסרגל — בנושאים ובלוח ההגעות',!P.a&&!P.c,JSON.stringify(P));

 /* 1 · איפוס */
 const R0=await p.evaluate(()=>!!document.querySelector('#lite [data-tp="resetall"]'));
 ok('בלי סינון — אין כפתור איפוס',!R0);
 const R1=await p.evaluate(()=>{const n0=TP.list.length;TP.q='a';TP.cat={short:'zero'};TP.f={abc:'C'};TP.cf={cust:{desc:{search:'x'}},trend:{pn:{search:'1'}}};tpRender();
  const btn=!!document.querySelector('#lite [data-tp="resetall"]');document.querySelector('#lite [data-tp="resetall"]').click();
  return {btn,q:TP.q,cat:Object.values(TP.cat).filter(Boolean).length,f:Object.values(TP.f).filter(Boolean).length,cf:Object.values(TP.cf).filter(o=>o&&Object.keys(o).length).length,n:TP.list.length,n0,gone:!document.querySelector('#lite [data-tp="resetall"]')}});
 ok('עם חיפוש וסינונים — «⟲ איפוס סינונים» מופיע',R1.btn);
 ok('לחיצה מנקה הכול: חיפוש, תת-קטגוריה, «סינון» וסינוני כותרות בכל הנושאים; הכפתור נעלם',!R1.q&&!R1.cat&&!R1.f&&!R1.cf&&R1.n===R1.n0&&R1.gone,JSON.stringify(R1));

 /* 4 · ✕ בחיפוש */
 const X0=await p.evaluate(()=>{const x=document.querySelector('#lite .tpqx');return !!x&&x.hidden});
 ok('✕ בשורת החיפוש — מוסתר כשהיא ריקה',X0);
 const pn=await p.evaluate(()=>TP.list[0].pn);
 await p.fill('#lite [data-tp="q"]',pn);await p.waitForTimeout(450);
 const X1=await p.evaluate(()=>({vis:!document.querySelector('#lite .tpqx').hidden,n:TP.list.length}));
 await p.click('#lite .tpqx');await p.waitForTimeout(200);
 const X2=await p.evaluate(()=>({q:TP.q,val:document.querySelector('#lite [data-tp="q"]').value,n:TP.list.length,focus:document.activeElement&&document.activeElement.dataset.tp,sug:!!document.querySelector('#tpsug.open')}));
 ok('אחרי הקלדה ✕ מופיע; לחיצה מנקה, הטבלה חוזרת, והמיקוד בתיבה',X1.vis&&X1.n>=1&&!X2.q&&!X2.val&&X2.n>X1.n&&X2.focus==='q'&&!X2.sug,JSON.stringify({X1,X2}));

 /* 3 · עמודות מהכלי המלא */
 const C=await p.evaluate(()=>{TP.tab='short';TP.cat={};TP.colsOpen=true;tpRender();
  const items=[...document.querySelectorAll('#lite .tpcols li')].map(li=>li.textContent);TP.colsOpen=false;tpRender();
  return {n:items.length,x:items.filter(t=>/מהכלי המלא/.test(t)).length,has:['ספק','ROP','SS','זמן אספקה','ABC','מחיר FOB'].map(l=>items.some(t=>t.startsWith(l)))}});
 ok('«עמודות»: עשרות עמודות מהכלי המלא (ספק, ROP, SS, זמן אספקה, ABC…)',C.x>=20&&C.has.every(Boolean),`${C.x} נוספות · ${C.has}`);
 /* כל העמודות הנוספות, בכל נושא — בלי שגיאות ובלי undefined/NaN */
 const A=await p.evaluate(()=>{const bad=[];let cells=0;
  for(const t of Object.keys(TOPICS)){TP.tab=t;TP.cat={};const st=tpColsState(t);for(const x of st)if(x.c.xc)tpColsVis(t,x.c.k,true);tpRender();
   const ths=[...document.querySelectorAll('#lite table thead th')].map(th=>th.textContent.trim());
   for(const td of document.querySelectorAll('#lite table tbody tr.r td')){cells++;if(/undefined|NaN|\[object/.test(td.textContent))bad.push(t+':'+td.textContent.slice(0,30))}
   if(!ths.some(h=>h.startsWith('ספק')))bad.push(t+': אין כותרת ספק');tpColsReset(t)}
  return {bad:bad.slice(0,5),cells}});
 ok('כל העמודות הנוספות מוצגות בכל הנושאים — בלי undefined / NaN',A.bad.length===0&&A.cells>1000,`${A.cells} תאים · ${A.bad.join(' | ')}`);
 /* הערך והתא — כמו בכלי המלא */
 const V=await p.evaluate(()=>{TP.tab='short';TP.cat={};tpColsVis('short','x_lt',true);tpColsVis('short','x_rop',true);tpRender();
  const ths=[...document.querySelectorAll('#lite table thead th')],iL=ths.findIndex(th=>th.textContent.trim().startsWith('זמן אספקה'));
  const rows=[...document.querySelectorAll('#lite table tbody tr.r')].slice(0,15);
  const okC=rows.every((tr,i)=>{const r=TP.shown[i];return tr.children[iL].textContent.includes(String(r.ltD))||(!r.ltD)});
  /* מיון לפי עמודה נוספת */
  TP.sort.short={k:'x_lt',dir:1};tpRender();const s=TP.shown.map(r=>r.ltD||0);const sorted=s.every((v,i)=>!i||s[i-1]<=v);
  /* סינון כותרת על עמודה נוספת */
  const lt0=TP.shown[0].ltD;TP.sort={};TP.cf.short={x_lt:{values:[String(lt0)]}};tpRender();const flt=TP.list.length>0&&TP.list.every(r=>r.ltD===lt0);
  TP.cf={};tpColsReset('short');return {iL,okC,sorted,flt}});
 ok('עמודה נוספת («זמן אספקה»): התא של הכלי המלא, מיון וסינון בכותרת',V.iL>=0&&V.okC&&V.sorted&&V.flt,JSON.stringify(V));
 /* ה-CSV לא משתנה */
 const csvH=async()=>{const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#lite [data-tp="csv"]')]);return fs.readFileSync(await dl.path(),'utf8').split('\r\n')[0]};
 await p.evaluate(()=>{TP.tab='short';TP.cat={};tpRender()});const h0=await csvH();
 await p.evaluate(()=>{tpColsVis('short','x_sup',true);tpColsVis('short','x_rop',true);tpRender()});const h1=await csvH();
 await p.evaluate(()=>tpColsReset('short'));
 ok('ה-CSV של הנושא לא משתנה כשמוסיפים עמודות',h0===h1&&h0.length>10);

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
