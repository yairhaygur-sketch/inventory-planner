/* ============ ביקורת 11.12 — ארבעה תיקוני תצוגה בתצוגת 4 הנושאים (אושר 12.12) ============
   TREND_SAP   · «לבחון העלאה/הורדה» נמדד מול הערך ב-SAP (לא מול ההמלצה), והערך ב-SAP תמיד במשפט.
                 המשפט המלא — בבועית, בכרטיס וב-CSV («פעולה בנושא», אושר גם באקסל).
   TREND_SHORT · בתא של «חריגת צריכה» — הכיוון בלבד («לבחון העלאה» / «לבחון הורדה»).
   SHELF_LOW   · «להוריד ROP/SS» כשהמדף ריק — תג «מדף ריק» בתא ושורה בכרטיס. ההמלצה וה-CSV בלי שינוי.
   CARD_ONEGAP · בכרטיס: כשיש פער מול הזמנת לקוח, אין לידו «יח׳ לא יסופקו החודש». */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.join(SD,'..','index.html')+'?topics');
 await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});await p.reload();await p.waitForSelector('#lite .tpwel');
 await p.setInputFiles('#f',XL);
 await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length>0&&!LOADJOB,null,{timeout:180000});
 await p.waitForTimeout(400);

 /* 1 · TREND_SAP — הכיוון מול SAP, והערך ב-SAP במשפט */
 const T=await p.evaluate(()=>{const rows=TOPICS.trend.rows().filter(r=>riseGap(r)>0||trendGap(r)>0);let wrong=[],flip=0,noSap=0;
  for(const r of rows){const adv=riseGap(r)>0?r.sugROPU:r.sugROPT;if(adv==null)continue;const a=tpTopicAct('trend',r);
   if(/^LT|אין המלצה/.test(a)&&tpRec(r).na)continue;
   const want=adv>r.rop?/^לבחון העלאת/:adv<r.rop?/^לבחון הורדת/:/^נק׳ הזמנה ב-SAP מתאימה/;
   if(!want.test(a))wrong.push(`${r.pn}: ${a}`);
   if(!a.includes(`ב-SAP היום: ${tpN(r.rop)}`))noSap++;
   if((riseGap(r)>0)!==(adv>r.rop))flip++}
  return {n:rows.length,wrong:wrong.slice(0,2),nw:wrong.length,flip,noSap}});
 ok('«לבחון העלאה/הורדה» — לפי הערך ב-SAP, בכל שורה',T.n>0&&T.nw===0,`${T.n} שורות · ${T.wrong.join(' | ')}`);
 ok('הערך ב-SAP היום — בכל משפט',T.noSap===0,String(T.noSap));
 ok('בדמו יש פריטים שבהם הכיוון מול SAP הפוך מכיוון המגמה (המקרה שתוקן)',T.flip>0,String(T.flip));

 /* 2 · TREND_SHORT — בתא הכיוון בלבד, המשפט המלא בבועית; ב-CSV המשפט המלא */
 const S=await p.evaluate(()=>{TP.view='';TP.tab='trend';TP.cat={};tpRender();
  const col=TOPICS.trend.cols.find(c=>c.k==='act')||tpActCol('trend');
  const cells=[...document.querySelectorAll('#lite tbody tr.r')].slice(0,40).map(tr=>{const i=[...tr.parentNode.parentNode.querySelectorAll('thead th')].length-1;return tr.lastElementChild});
  const txt=cells.map(td=>td.textContent.trim()),tit=cells.map(td=>(td.querySelector('[title]')||{}).title||'');
  const r=TOPICS.trend.rows().find(x=>riseGap(x)>0);const xs=tpActCol('trend').x;
  return {txt:[...new Set(txt)],long:txt.filter(t=>t.length>22).length,full:tit.filter(t=>/תימשך/.test(t)).length,n:cells.length,
   csv:xs.map(([h,f])=>[h,f(r)]),full1:tpTopicAct('trend',r)}});
 ok('בתא: הכיוון בלבד, קצר — לא נחתך',S.n>0&&S.long===0,S.txt.join(' | '));
 ok('המשפט המלא בבועית של התא',S.full>0,`${S.full}/${S.n}`);
 ok('CSV: «פעולה בנושא» הוא המשפט המלא',S.csv[0][0]==='פעולה בנושא'&&S.csv[0][1]===S.full1,S.csv[0][1]);

 /* 3 · SHELF_LOW — פריט שמומלץ להוריד לו ROP/SS כשהמדף ריק */
 /* בדמו אין פריט «להוריד» (כולם «להעלות») — הופכים פריט אחד: ROP ב-SAP מעל ההמלצה, ומדף ריק; ומחזירים */
 const L=await p.evaluate(()=>{const P=TOPICS.fix.rows().filter(x=>tpInFix(x)&&!recNA(x)&&!tpRec(x).na&&shelfQty(x)>0);
  const r=P[0],other=P[1];if(!r||!other)return null;const kf=r.free,kr=r.rop;r.free=0;r.rop=tpRec(r).rop+5;
  const col=tpActCol('fix'),h=col.h(r),hOther=col.h(other),csv=col.x.map(([k,f])=>f(r)).join(' | '),prob=tpdProblem('fix',r),dir=tpParamDir(r);
  r.free=kf;r.rop=kr;return {dir,flag:/מדף ריק/.test(h),other:/מדף ריק/.test(hOther),csv,prob,after:tpShelfLow(r)}});
 ok('פריט «להוריד» לבדיקה',!!L&&/down|mix/.test(L.dir),L&&L.dir);
 ok('«להוריד ROP/SS» כשהמדף ריק — תג «מדף ריק» בתא',!!L&&L.flag);
 ok('פריט עם מלאי — בלי התג',!!L&&!L.other&&!L.after);
 ok('ה-CSV בלי התג',!!L&&!/מדף ריק/.test(L.csv),L&&L.csv);
 ok('בכרטיס: «המדף ריק עכשיו» במשפט הבעיה',!!L&&/המדף ריק עכשיו/.test(L.prob));

 /* 4 · CARD_ONEGAP — מספר חוסר אחד כשלקוח ממתין */
 const G=await p.evaluate(()=>{const r=QF.all.find(x=>x.custGap&&(x.unsQty||0)>0&&!x.isPDItem);if(!r)return null;
  const h=tpdImpact('cust',r),s=QF.all.find(x=>!(x.cust>0)&&(x.unsQty||0)>0&&!x.isPDItem&&!x.noStock&&!x.isOD);
  return {gap:/חסר מול מלאי ורכש/.test(h),uns:/לא יסופקו החודש/.test(h),other:s?/לא יסופקו החודש/.test(tpdImpact('short',s)):null}});
 ok('לקוח ממתין עם פער: «חסר מול מלאי ורכש» — ובלי «לא יסופקו החודש»',!!G&&G.gap&&!G.uns,JSON.stringify(G));
 ok('בלי לקוח ממתין — «לא יסופקו החודש» נשאר',!!G&&G.other===true);

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
