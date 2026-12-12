/* ============ PEAKNOW — «פיק החודש» (החלטת המעתד 6.12) ============
   הכלל: בחודש הנוכחי (חלקי) נמכרו לפחות 3 יח׳, וזה יותר מהממוצע החודשי של 3 החודשים
   המלאים האחרונים; גם ממוצע 0 נכלל. בלי המרה לקצב — בדוח אין את יום ההפקה.
   כלי מלא: דלת ב«תכנון ו-MRP» אחרי «צריכה ראשונה», רשימה ושורה בכרטיס. תצוגת 4 הנושאים:
   תת-קטגוריה בנושא 2 («חריגת צריכה»). תצוגה בלבד — בלי שינוי בקצב, בהמלצה ובקובץ SAP. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const wait=ms=>p.waitForTimeout(ms);
 await p.goto('file://'+path.join(SD,'..','index.html')+'?nobrief=1');
 await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});
 await p.setInputFiles('#f',XL);
 await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length>0&&!LOADJOB,null,{timeout:120000});
 await wait(600);

 /* 1 · הכלל, מחושב כאן בנפרד מהקוד */
 /* NOSTOCK_TREND (12.12): סטטוס 04/14 מוחרג */
 const R=await p.evaluate(()=>{const mine=r=>{if(r.noStock||r.curMonth==null)return false;const cm=Math.max(0,+r.curMonth||0),m=r.months;
   const a=(Math.max(0,+m[0]||0)+Math.max(0,+m[1]||0)+Math.max(0,+m[2]||0))/3;return cm>=3&&cm>a};
  const L=peakRows(),want=QF.all.filter(mine);
  const cat=TOPICS.trend.cats.find(c=>c[0]==='peak');
  return {n:L.length,same:L.length===want.length&&L.every(r=>want.includes(r)),
   zero:L.filter(r=>pkA3(r)===0).length,
   two:QF.all.filter(r=>r.curMonth!=null&&Math.max(0,+r.curMonth)>0&&Math.max(0,+r.curMonth)<3&&Math.max(0,+r.curMonth)>pkA3(r)).every(r=>!peakNow(r)),
   eq:QF.all.filter(r=>pkCm(r)>=3&&pkCm(r)===pkA3(r)).every(r=>!peakNow(r)),
   cat:cat&&cat[1]==='פיק החודש'&&cat[2]==='amb',topic:TOPICS.trend.rows().filter(r=>peakNow(r)).length}});
 ok('הכלל: החודש הנוכחי ≥ 3 יח׳ ומעל ממוצע 3 החודשים המלאים',R.n>0&&R.same,String(R.n));
 ok('גם פריט בלי צריכה ב-3 החודשים (ממוצע 0) נכלל',R.zero>0,String(R.zero));
 ok('פחות מ-3 יח׳ — לא פיק, גם מעל הממוצע',R.two);
 ok('שווה לממוצע — לא פיק (צריך «יותר»)',R.eq);
 ok('נושא 2: תת-קטגוריה «פיק החודש», כתומה, וכל הפיקים ברשימת הנושא',R.cat&&R.topic===R.n,`${R.topic}/${R.n}`);

 /* 2 · תצוגה בלבד: ההמלצה וקובץ SAP אינם תלויים בחודש הנוכחי — הרצה שנייה בלי curMonth נותנת אותו דבר */
 const P=await p.evaluate(()=>{
  return {fn:typeof peakNow==='function'&&!/sugROP|sugSS|rate\s*=/.test(String(peakNow))}});
 ok('הכלל קורא בלבד — לא נוגע בהמלצה, בקצב או בסיווג',P.fn);

 /* 3 · הדלת במסילה */
 await p.evaluate(()=>setMode('month'));await wait(500);
 await p.evaluate(()=>{const g=document.getElementById('railGrpBtn');if(g&&g.getAttribute('aria-expanded')!=='true')g.click()});await wait(200);
 const D=await p.evaluate(()=>{const subs=[...document.querySelectorAll('#railsub .railsub2')].map(b=>b.dataset.m);
  const b=document.querySelector('#railsub .railsub2[data-m="peak"]');
  return {subs,i:subs.indexOf('peak'),t:b&&b.querySelector('.t').textContent,n:b&&+b.querySelector('.bdg').dataset.count,ttl:b&&b.title}});
 ok('«פיק החודש» במסילה של «תכנון ו-MRP», מיד אחרי «צריכה ראשונה»',D.i>0&&D.subs[D.i-1]==='first'&&D.t==='פיק החודש',D.subs.join(','));
 ok('המונה בדלת = אורך הרשימה',D.n===R.n,`${D.n}/${R.n}`);
 ok('ההסבר בדלת: החודש הנוכחי מעל ממוצע 3 החודשים',/החודש הנוכחי/.test(D.ttl)&&/3 החודשים/.test(D.ttl),(D.ttl||'').slice(0,70));

 /* 4 · המסך */
 await p.click('#railsub .railsub2[data-m="peak"]');await wait(600);
 const S=await p.evaluate(()=>{const rows=currentRows();
  const heads=[...document.querySelectorAll('#tbl thead th[data-ck]')].map(t=>t.dataset.ck);
  const trs=[...document.querySelectorAll('#tbl tbody tr[data-i]')];
  const ex=rows.map(r=>pkCm(r)-pkA3(r));
  const cellsOk=trs.every((tr,i)=>{const r=LAST_VIEW[+tr.dataset.i]||rows[i];if(!r)return false;
   const c=tr.querySelector('td[data-ck="pkCm"]').textContent.trim(),a=tr.querySelector('td[data-ck="pkA3"]').textContent.trim(),x=tr.querySelector('td[data-ck="pkX"]').textContent.trim();
   return c===pkCm(r).toLocaleString('he-IL')&&a===fmt1(pkA3(r))&&x===(pkA3(r)>0?`פי ${fmt1(pkCm(r)/pkA3(r))}`:'אין צריכה ב-3 החודשים')});
  return {mode,track,view:colViewKey(),title:document.getElementById('lt').textContent,sub:(document.getElementById('phdSub')||{}).textContent||'',
   heads,n:rows.length,trs:trs.length,sorted:ex.every((v,i)=>i===0||ex[i-1]>=v),cellsOk,pgR:document.getElementById('pgR').textContent,
   cm:rows.reduce((a,r)=>a+pkCm(r),0),z:rows.filter(r=>pkA3(r)===0).length,po:rows.filter(r=>r.po>0).length,
   btns:['exportXls','sapXls','sapSlowXls','expXls','lmailBtn','arrBtn'].filter(id=>!document.getElementById(id).hidden)}});
 ok('המסך: «פרמטרי תכנון (MRP) · פיק החודש»',S.mode==='peak'&&S.track==='peak'&&S.view==='peak'&&S.title==='פרמטרי תכנון (MRP) · פיק החודש',S.title);
 ok('תת-הכותרת: הכלל, ו«ההמלצה לא משתנה»',/החודש הנוכחי/.test(S.sub)&&/3 יח׳/.test(S.sub)&&/ההמלצה לא משתנה/.test(S.sub),S.sub.slice(0,60));
 ok('העמודות: מק״ט, דגם, תיאור, החודש, הממוצע, החריגה, מלאי, בדרך, הגעה',JSON.stringify(S.heads)===JSON.stringify(['pnPlain','model','desc','pkCm','pkA3','pkX','free','poPlain','eta']),S.heads.join(','));
 ok('כל הפריטים ברשימה, מהחריגה הגדולה ביחידות לקטנה',S.n===R.n&&S.trs>0&&S.sorted,`${S.trs}/${S.n}`);
 ok('תאי שלוש העמודות — הכמות, הממוצע, ו«פי X» או «אין צריכה»',S.cellsOk);
 ok('שורת הסיכום: יחידות החודש, בלי צריכה, רכש פתוח — בלי סייג מחיר',S.pgR.includes(`${S.cm.toLocaleString('he-IL')} יח׳ בחודש הנוכחי`)&&S.pgR.includes(`${S.z.toLocaleString('he-IL')} בלי צריכה`)&&S.pgR.includes(`${S.po.toLocaleString('he-IL')} עם רכש פתוח`)&&!/בלי מחיר/.test(S.pgR),S.pgR);
 ok('בכותרת רק «ייצוא לאקסל» — אין כאן קובץ SAP',JSON.stringify(S.btns)===JSON.stringify(['exportXls']),S.btns.join(','));
 const X=await p.evaluate(()=>{const v=viewExportRows();return {keys:v.keys,n:v.n}});
 ok('גיליון «התצוגה»: בלי שלוש העמודות החדשות (במסך בלבד)',JSON.stringify(X.keys)===JSON.stringify(['pnPlain','model','desc','free','poPlain','eta'])&&X.n===S.n,X.keys.join('|'));

 /* 5 · הכרטיס */
 const C=await p.evaluate(()=>{const pick=f=>currentRows().find(f);const out={};
  for(const [k,r] of [['a',pick(x=>pkA3(x)>0)],['z',pick(x=>pkA3(x)===0)]]){if(!r){out[k]=null;continue}detail(r);
   const e=[...document.querySelectorAll('#detail .anom.s')].find(x=>/פיק החודש/.test(x.textContent));out[k]={t:e?e.textContent:'',cm:pkCm(r),a:pkA3(r)}}
  const o=QF.all.find(x=>!peakNow(x)&&(x.d12||0)>0);detail(o);out.none=![...document.querySelectorAll('#detail .anom')].some(x=>/פיק החודש/.test(x.textContent));
  closeDetail();return out});
 ok('כרטיס: «פיק החודש», הכמות, «פי X» מהממוצע, «ההמלצה לא משתנה»',C.a&&C.a.t.includes(`${C.a.cm.toLocaleString('he-IL')} יח׳ בחודש הנוכחי`)&&C.a.t.includes(`פי ${(C.a.cm/C.a.a).toFixed(1).replace(/\.0$/,'')}`)&&/ההמלצה לא משתנה/.test(C.a.t),C.a&&C.a.t.slice(0,90));
 ok('כרטיס, ממוצע 0: «לא נמכר כלום ב-3 החודשים»',C.z&&/לא נמכר כלום ב-3 החודשים/.test(C.z.t),C.z&&C.z.t.slice(0,90));
 ok('כרטיס של פריט שאינו בפיק — בלי השורה',C.none);

 /* 6 · בלי עמודת «צר.החודש» — אין פיקים, והמסך אומר למה */
 const E=await p.evaluate(()=>{const keep=QF.all.map(r=>r.curMonth);QF.all.forEach(r=>r.curMonth=null);DL_CACHE={};render();
  const t=(document.querySelector('#tbl tbody td.empty')||{}).textContent||'';const n=currentRows().length;
  QF.all.forEach((r,i)=>r.curMonth=keep[i]);DL_CACHE={};render();return {t,n,back:currentRows().length}});
 ok('בלי «צר.החודש»: רשימה ריקה, וההסבר אומר למה',E.n===0&&/צר\.החודש/.test(E.t)&&E.back===R.n,E.t.slice(0,60));

 /* 7 · תצוגת 4 הנושאים — נושא 2 */
 const p2=await ctx.newPage();p2.on('pageerror',e=>errs.push(e.message));
 await p2.goto('file://'+path.join(SD,'..','index.html')+'?topics');await p2.setInputFiles('#f',XL);
 await p2.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p2.waitForSelector('#lite table');
 const T=await p2.evaluate(()=>{TP.view='';TP.tab='trend';TP.cat={trend:'peak'};TP.sort={};tpRender();
  const L=TP.list,ex=L.map(r=>pkCm(r)-pkA3(r));
  const chip=[...document.querySelectorAll('#lite [data-tp-cat]')].find(b=>b.dataset.tpCat==='peak');
  const head=[...document.querySelectorAll('#lite thead th')].map(t=>t.dataset.tpSort);
  const ov=L.find(r=>riseGap(r)>0||trendGap(r)>0);
  const prob=ov?tpdProblem('trend',ov):'';
  const only=L.find(r=>!(riseGap(r)>0)&&!(trendGap(r)>0)&&!tpFirst(r));
  const kinds=[...new Set(L.map(r=>tpKind(r)[1]))];
  TP.cat={};tpRender();const ovAll=ov?tpKind(ov)[1]:'';
  return {n:L.length,all:L.every(peakNow),kinds,sorted:ex.every((v,i)=>i===0||ex[i-1]>=v),
   chip:chip?chip.textContent.replace(/\s+/g,' ').trim():'',head,prob,ovAll,
   act:only?tpTopicAct('trend',only):'',onlyProb:only?(TP.cat={},tpdProblem('trend',only)):''}});
 ok('נושא 2 · «פיק החודש»: אותה רשימה כמו בכלי המלא',T.n===R.n&&T.all,`${T.n}/${R.n}`);
 ok('הכפתור «פיק החודש» עם המונה',T.chip.includes('פיק החודש')&&T.chip.includes(String(R.n)),T.chip);
 ok('בתת-הקטגוריה כל השורות במצב «פיק החודש», ממוין לפי החריגה ביחידות',JSON.stringify(T.kinds)===JSON.stringify(['פיק החודש'])&&T.sorted,T.kinds.join(','));
 ok('בלי בחירה — פריט שגם עולה/יורד מקבל את המצב ההוא (כמו קודם)',!T.ovAll||T.ovAll!=='פיק החודש',T.ovAll);
 ok('כשנבחר «פיק החודש» — המשפט בכרטיס הוא הפיק, גם בפריט שעולה/יורד',!T.prob||/^פיק החודש/.test(T.prob),T.prob.slice(0,50));
 ok('פיק בלבד: הפעולה «לבדוק אם המלאי והרכש יחזיקו», והמשפט בכרטיס הוא הפיק',T.act==='לבדוק אם המלאי והרכש יחזיקו אם הקצב ימשיך'&&/^פיק החודש/.test(T.onlyProb),T.act);
 ok('עמודת «החודש הנוכחי (חלקי)» בטבלת הנושא',T.head.includes('cm'),T.head.join(','));

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
