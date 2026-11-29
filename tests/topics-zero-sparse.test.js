/* ============ TP_ZERO_SPARSE + TP_YEARS (בקשת המעתד 29.11, אושר) ============
   «מלאי 0 עכשיו» בתצוגת 4 הנושאים כולל גם פריט מנוהל מלאי שהמדף שלו ריק, עם פחות מ-3 יח׳ ב-12 החודשים
   האחרונים, 3 יח׳ ומעלה ב-3 השנים, ובלי רכש פתוח — כדי להחליט אם לחדש מלאי. הכלי המלא לא משתנה.
   בכרטיס: הצריכה לפי שנה (צר.השנה, צר.שנה-1, צר.שנה-2). */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.join(SD,'..','index.html')+'?topics');
 await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});
 await p.setInputFiles('#f',XL);
 await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForSelector('#lite table');await p.evaluate(()=>{if(TP.view==='home'){TP.view='';tpRender()}});   /* TP_HOME (29.11): הכלי נוחת ב«סקירה» — לנושא הראשון, כמו קודם */

 /* בדוח הסינתטי אין פריט כזה — יוצרים שניים מהשורה הגולמית של פריט מנוהל (build() עצמו מחשב הכול):
    א׳: מדף ריק, בלי רכש, 2 יח׳ ב-11 החודשים, 5 יח׳ לפני שנתיים. ב׳: אותו דבר אבל עם רכש פתוח (לא אמור להיכנס) */
 await p.evaluate(()=>{const m=mapCols(ALL_RAW.hdr),base=ALL.filter(r=>!r.isPDItem&&!r.isOD&&!r.noStock&&!r.ltBad&&r.has3y).slice(0,2).map(r=>r.pn);
  const set=(row,po)=>{row[m.free]=0;if(m.stock>=0)row[m.stock]=0;if(m.wh>=0)row[m.wh]=0;row[m.po]=po;m.months.forEach((i,k)=>{if(i>=0)row[i]=k===4?2:0});
   if(m.curMonth>=0)row[m.curMonth]=0;row[m.y0]=0;row[m.y1]=2;row[m.y2]=5;if(m.cust>=0)row[m.cust]=0};
  for(const row of ALL_RAW.rows){const pn=CLEAN(row[m.pn]);if(pn===base[0])set(row,0);if(pn===base[1])set(row,3)}
  ALL=build(ALL_RAW.rows,ALL_RAW.hdr);apply();window.__ZS=base});
 const R=await p.evaluate(()=>{
  /* מימוש עצמאי של התנאי */
  const mine=r=>!r.isPDItem&&!r.isOD&&!r.noStock&&shelfQty(r)<=0&&!(r.po>0)&&((r.d12||0)+Math.max(0,r.curMonth||0))<3&&(r.cons3y||0)>=3&&!inToday(r);
  const all=QF.all,exp=all.filter(mine),got=all.filter(tpZeroSparse);
  TP.tab='short';TP.cat={short:'zero'};TP.sort={};TP.q='';TP.f={};TP.cf={};tpRender();
  const zero=TP.list,inZero=exp.filter(r=>!isNeutral(r)&&!tpDone(r)).every(r=>zero.includes(r));
  /* ההחרגות */
  const withPo=all.filter(r=>!r.isPDItem&&!r.isOD&&!r.noStock&&shelfQty(r)<=0&&r.po>0&&((r.d12||0)+Math.max(0,r.curMonth||0))<3&&(r.cons3y||0)>=3&&!inToday(r));
  const few=all.filter(r=>!r.isPDItem&&!r.isOD&&!r.noStock&&shelfQty(r)<=0&&!(r.po>0)&&((r.d12||0)+Math.max(0,r.curMonth||0))<3&&(r.cons3y||0)>0&&(r.cons3y||0)<3&&!inToday(r));
  const urgentFirst=(()=>{const i=zero.findIndex(r=>tpZeroSparse(r));return i<0||zero.slice(i).every(r=>tpZeroSparse(r)||tpdDays(r)==null)})();
  const full=decisionList('short').filter(tpZeroSparse).length;
  const made=window.__ZS,a=all.find(x=>x.pn===made[0]),b2=all.find(x=>x.pn===made[1]);
  return {madeA:tpZeroSparse(a),madeB:tpZeroSparse(b2),exp:exp.map(r=>r.pn),got:got.map(r=>r.pn),inZero,withPo:withPo.filter(r=>zero.includes(r)).length,few:few.filter(r=>zero.includes(r)).length,urgentFirst,full,
   pick:exp[0]&&exp[0].pn}});
 ok('פריט שנבנה כך (מדף ריק, בלי רכש, 2 יח׳ בשנה, 7 ב-3 שנים) — נכנס; אותו פריט עם רכש פתוח — לא',R.madeA&&!R.madeB&&R.exp.length>0,JSON.stringify({a:R.madeA,b:R.madeB,n:R.exp.length}));
 ok('tpZeroSparse — בדיוק הפריטים שהמימוש העצמאי מוצא',JSON.stringify(R.exp)===JSON.stringify(R.got),`${R.exp.length} / ${R.got.length}`);
 ok('הם ב«מלאי 0 עכשיו», אחרי הדחופים',R.inZero&&R.urgentFirst);
 ok('עם רכש פתוח — לא נכנסים (הבחירה: רק בלי רכש)',R.withPo===0);
 ok('פחות מ-3 יח׳ ב-3 שנים — לא נכנסים',R.few===0);
 ok('הכלי המלא לא משתנה: הדלת «חוסר» אינה כוללת אותם',R.full===0);

 const C=await p.evaluate(pn=>{const r=QF.all.find(x=>x.pn===pn);tpdShow(r);const t=document.querySelector('#tpd').textContent;
  const m=mapCols(ALL_RAW.hdr),row=ALL_RAW.rows.find(x=>CLEAN(x[m.pn])===pn),ys=[m.y0,m.y1,m.y2].map(i=>Math.max(0,NUM(row[i])));const Y=ANCHOR.getFullYear();tpdClose();
  return {t,ys,Y,act:tpShortAct(r),prob:tpdProblem('short',r)}},R.pick);
 ok('הכרטיס: «מלאי 0, וצריכה דלילה … — להחליט אם לחדש מלאי»',/מלאי 0, וצריכה דלילה/.test(C.prob)&&/להחליט אם לחדש מלאי/.test(C.t),C.prob.slice(0,120));
 ok('הפעולה: «להחליט אם לחדש מלאי»',C.act==='להחליט אם לחדש מלאי',C.act);
 ok('הצריכה לפי שנה בכרטיס — מהעמודות השנתיות של הדוח',C.t.includes(`צריכה לפי שנה: ${C.Y} — ${C.ys[0].toLocaleString('he-IL')} · ${C.Y-1} — ${C.ys[1].toLocaleString('he-IL')} · ${C.Y-2} — ${C.ys[2].toLocaleString('he-IL')}`),C.ys.join(','));
 /* שנים — גם בכרטיס של פריט רגיל */
 const G=await p.evaluate(()=>{TP.tab='cust';TP.cat={};tpRender();const r=TP.list.find(x=>x.has3y);tpdShow(r);const t=document.querySelector('#tpd .tpstock').textContent;tpdClose();return t});
 ok('הצריכה לפי שנה — בכל כרטיס שיש לו עמודות שנתיות',/צריכה לפי שנה: \d{4} — /.test(G),G.slice(-120));

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
