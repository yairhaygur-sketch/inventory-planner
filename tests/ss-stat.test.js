/* ============ SS_STAT — מלאי ביטחון סטטיסטי בפריט עם צריכה (החלטת המעתד 19.11) ============
   פריט עם צריכה עדכנית (נתיב 6 החודשים, קצב >0): SS = max(סטטיסטי, רצפת מדיניות) — רצפת
   ssMin מ-SAP אינה קובעת. פריט בלי צריכה ב-6 החודשים (קצב 0, או קצב מ-3 השנים) — רצפת
   SAP נשארת. בקובץ העדכון ל-SAP: «מלאי ביטחון מינימלי» = ה-SS המוצע כשהוא נמוך מ-ssMin,
   ושורה נכנסת גם כשרק המינימום משתנה. ROP_MIN_ACT ו-SS≤ROP — כמו קודם.
   STALE_FLOOR (החלטת המעתד 5.12, בלי סף): גם פריט שנמכר בעבר וכמעט לא היום — קצב מ-3
   השנים — כבר אינו מחזיק את רצפת SAP, באותו מבנה. לא כשנמכר בחודש הנוכחי, ולא כשעמודות
   הצריכה אינן מתיישבות: שם רצפת SAP נשארת. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname;
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;
const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.join(SD,'..','index.html')+'?nobrief=1');
 await p.setInputFiles('#f',path.join(SD,'zmrp-demo.xlsx'));
 await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length>0&&!LOADJOB,null,{timeout:180000});

 /* 1 · דרך build(): פריטים מאותה כותרת של הדוח שנטען */
 const B=await p.evaluate(()=>{
  const hdr=ALL_RAW.hdr,m=mapCols(hdr),tpl=ALL_RAW.rows[0];
  const mk=(pn,o)=>{const r=tpl.slice();const set=(i,v)=>{if(i>=0)r[i]=v};
   set(m.pn,pn);set(m.status,o.st||'01');set(m.statusTxt,'פעיל');set(m.mrp,'ND');set(m.srv,80);
   set(m.ss,o.ss||0);set(m.rop,o.rop||0);set(m.ssMin,o.ssMin||0);set(m.lt,60);set(m.ltAdd,0);
   set(m.price,o.price||100);set(m.currency,'USD');set(m.free,o.free??200);set(m.stock,o.free??200);set(m.po,0);
   if(m.openDel>=0)set(m.openDel,0);if(m.transfer>=0)set(m.transfer,0);if(m.cust>=0)set(m.cust,0);
   m.months.forEach((ix,k)=>set(ix,o.m[k]||0));
   [m.y0,m.y1,m.y2].forEach((ix,k)=>set(ix,o.y[k]));
   if(m.curMonth>=0)set(m.curMonth,o.cm||0);
   return r};
  const one=o=>build([mk('S-'+Math.random().toString(36).slice(2,7),o)],hdr)[0];
  const sum=a=>a.reduce((x,y)=>x+y,0),An=Math.min(ANCHOR.getMonth()+1,11);
  const yrs=(mo,y1,y2)=>[sum(mo.slice(0,An)),y1,y2];
  const reg=Array(11).fill(6),few=[12,0,12,0,12,0,12,0,12,0,0],silent=[0,0,0,0,0,0,6,6,6,6,6],sparse=[0,0,0,0,1,0,0,0,0,1,0];
  const pick=x=>({rate:x.rate,from3y:!!x.rateFrom3y,ssStat:x.ssStat||0,ssMin:x.ssMin,ssMinEff:x.ssMinEff,lowFloor:x.lowFloor||0,
   /* SS_FREQ (1.1.2027): old — מלאי הביטחון שלפני המטריצה, כלומר הכלל שנבדק כאן */
   old:x.mxOldSS!=null?x.mxOldSS:x.sugSS,mx:x.mxA!=null,
   sugSS:x.sugSS,sugROP:x.sugROP,dLT:x.dLT,ssSrc:x.ssSrc,statOnly:!!x.ssStatOnly,stale:!!x.staleFloor,fileMin:sapSsMin(x),
   /* build() לבדו אינו מסווג (אין paramFix) — השורה נבדקת כמו בפריט שסווג «עדכון פרמטרים» */
   usable:sapUsableBase({...x,paramFix:true}),cm:x.curMonth});
  /* STALE_FLOOR: אותו פריט מ-3 השנים, פעם עם מכירה בחודש הנוכחי («צר.השנה» כוללת אותה),
     ופעם עם «צר.השנה» גדולה מהחודשים שלה בלי מכירה בחודש הנוכחי — לא מתיישב */
  const s3=one({m:sparse,y:yrs(sparse,60,60),ssMin:9,ss:9,rop:12});window.__SS_STALE=s3;
  const y3c=yrs(sparse,60,60);y3c[0]+=1;
  return {anchor:ANCHOR.getMonth()+1,
   from3yCur:pick(one({m:sparse,y:y3c,cm:1,ssMin:9,ss:9,rop:12})),
   from3yBad:pick(one({m:sparse,y:[y3c[0]+4,60,60],ssMin:9,ss:9,rop:12})),
   reg:pick(one({m:reg,y:yrs(reg,72,72),ssMin:40,ss:40,rop:60,free:30})),     /* צריכה סדירה, רצפה 40 */
   regLow:pick(one({m:reg,y:yrs(reg,72,72),ssMin:1,ss:1,rop:20,free:30})),      /* רצפה נמוכה מהסטטיסטי */
   few:pick(one({m:few,y:yrs(few,72,72),ssMin:40,ss:40,rop:60,free:30})),      /* נצרך ב-5 מתוך 11 — מחוץ למטריצה, רצפה 40 */
   silent:pick(one({m:silent,y:yrs(silent,72,72),ssMin:40,ss:40,rop:60})),      /* שקט 6 חודשים */
   from3y:pick(s3),                                                             /* קצב מ-3 השנים */
   st04:pick(one({m:reg,y:yrs(reg,72,72),ssMin:40,st:'04'})),
   cheap:pick(one({m:[0,1,0,1,0,1,0,1,0,1,0],y:yrs([0,1,0,1,0,1,0,1,0,1,0],6,6),ssMin:8,ss:8,rop:10,price:3,free:4}))}});
 const {reg,regLow,few,silent,from3y,from3yCur,from3yBad,st04,cheap}=B;
 ok('צריכה סדירה, ssMin=40: SS = הסטטיסטי, הרצפה מ-SAP אינה קובעת',reg.rate>0&&reg.statOnly&&reg.ssMinEff===0&&reg.old===Math.max(reg.ssStat,reg.lowFloor)&&reg.sugSS<40&&reg.ssSrc!=='sap',
   `SS ${reg.old} · סטטיסטי ${reg.ssStat} · מקור ${reg.ssSrc}`);
 /* SS_FREQ (1.1.2027): 6 יח׳ בכל אחד מ-11 החודשים — מעל הסטטיסטי באים 3 חודשי ביטחון, וגם אז רצפת SAP (40) אינה קובעת */
 ok('ומעליו חודשי הביטחון לפי התדירות: SS = 3 × 6 = 18, ועדיין מתחת לרצפה מ-SAP',reg.mx&&reg.sugSS===18&&reg.ssSrc==='freq'&&reg.sugSS>reg.old,`SS ${reg.sugSS} · ${reg.ssSrc}`);
 ok('מחוץ למטריצה (נצרך ב-5 מתוך 11), ssMin=40: ה-SS הסופי הוא הסטטיסטי, והרצפה מ-SAP אינה קובעת',few.rate>0&&!few.mx&&few.statOnly&&few.ssMinEff===0&&few.ssStat>0&&few.sugSS===Math.max(few.ssStat,few.lowFloor)&&few.sugSS<40&&few.ssSrc==='stat'&&few.fileMin===few.sugSS,
   `SS ${few.sugSS} · סטטיסטי ${few.ssStat} · מקור ${few.ssSrc}`);
 ok('ROP = ⌈ביקוש_LT + SS⌉ על ה-SS הסטטיסטי',reg.sugROP===Math.max(reg.sugSS,Math.ceil(reg.dLT+reg.sugSS)),`ROP ${reg.sugROP}`);
 ok('ssMin עצמו נשאר הערך מהדוח (40)',reg.ssMin===40);
 ok('קובץ SAP: המינימום המוצע = ה-SS המוצע כשהוא נמוך מ-ssMin',reg.fileMin===reg.sugSS,`${reg.fileMin}`);
 ok('רצפה נמוכה מהסטטיסטי: אותו SS, והמינימום בקובץ נשאר הערך מ-SAP',regLow.old===regLow.ssStat&&regLow.sugSS===reg.sugSS&&regLow.fileMin===1,`SS ${regLow.old} · עם התדירות ${regLow.sugSS} · מינימום ${regLow.fileMin}`);
 ok('שקט 6 חודשים (קצב 0): רצפת SAP נשארת — SS ≥ 40',silent.rate===0&&!silent.statOnly&&silent.ssMinEff===40&&silent.sugSS>=40&&silent.ssSrc==='sap',`SS ${silent.sugSS} · ${silent.ssSrc}`);
 /* STALE_FLOOR (5.12): היה «קצב מהיסטוריית 3 השנים: רצפת SAP נשארת» — ההחלטה הוחלפה */
 ok('קצב מהיסטוריית 3 השנים (נמכר בעבר, כמעט לא היום): רצפה מיושנת — SS = max(סטטיסטי, רצפת מדיניות), רצפת SAP אינה קובעת',
   from3y.from3y&&from3y.stale&&!from3y.statOnly&&from3y.ssMinEff===0&&from3y.sugSS===Math.max(from3y.ssStat,from3y.lowFloor)&&from3y.sugSS<9&&from3y.ssSrc!=='sap',
   `SS ${from3y.sugSS} · סטטיסטי ${from3y.ssStat} · רצפת מדיניות ${from3y.lowFloor} · מקור ${from3y.ssSrc}`);
 ok('רצפה מיושנת: ssMin עצמו נשאר הערך מהדוח (9), ובקובץ SAP המינימום = ה-SS המוצע; בפריט בעדכון פרמטרים השורה נכנסת',
   from3y.ssMin===9&&from3y.fileMin===from3y.sugSS&&from3y.usable===true,`מינימום ${from3y.fileMin} · שורה ${from3y.usable}`);
 ok('רצפה מיושנת: ROP = max(SS, ⌈ביקוש_LT + SS⌉), ולא מעל ROP של SAP (12)',from3y.sugROP>=from3y.sugSS&&from3y.sugROP<=12&&from3y.sugROP<=Math.max(from3y.sugSS,Math.ceil(from3y.dLT+from3y.sugSS)),
   `ROP ${from3y.sugROP} · ביקוש בזמן האספקה ${from3y.dLT.toFixed(2)}`);
 ok('מכירה בחודש הנוכחי — הביקוש חי: רצפת SAP נשארת (SS ≥ 9), אין «רצפה מיושנת»',from3yCur.cm===1&&from3yCur.from3y&&!from3yCur.stale&&from3yCur.ssMinEff===9&&from3yCur.sugSS>=9&&from3yCur.ssSrc==='sap',
   `SS ${from3yCur.sugSS} · ${from3yCur.ssSrc}`);
 ok('«צר.השנה» שאינה מתיישבת עם החודשים — נתונים חסרים אינם אפס ביקוש: רצפת SAP נשארת',B.anchor>11||(from3yBad.from3y&&!from3yBad.stale&&from3yBad.ssMinEff===9&&from3yBad.sugSS>=9),
   `עוגן ${B.anchor} · SS ${from3yBad.sugSS}`);
 ok('סטטוס 04: אין המלצה',st04.sugSS===0&&st04.sugROP===0&&!st04.statOnly);
 ok('פריט זול בביקוש זעום עם צריכה: רצפת המדיניות נשארת',cheap.statOnly&&cheap.sugSS===Math.max(cheap.ssStat,cheap.lowFloor)&&cheap.sugSS<8,
   `SS ${cheap.sugSS} · סטטיסטי ${cheap.ssStat} · רצפת מדיניות ${cheap.lowFloor}`);

 /* 2 · sapUsableBase: שורה נכנסת גם כשרק המינימום משתנה */
 const U=await p.evaluate(()=>{const base={paramFix:true,ltBad:false,ltD:60,sugSS:10,sugROP:20,ss:10,rop:20};
  return {minOnly:sapUsableBase({...base,ssMin:40}),same:sapUsableBase({...base,ssMin:5}),row:sapRowsBy([{...base,ssMin:40,pn:'X',site:'1'}],()=>true)[1]}});
 ok('SS ו-ROP כבר כמו בהמלצה, אבל ssMin=40 מעליהם — השורה נכנסת',U.minOnly===true);
 ok('בלי שינוי בשום שדה — אין שורה',U.same===false);
 ok('השורה: «מלאי בטחון» 10 · «מלאי ביטחון מינימלי» 10 (לא 40) · ROP 20',U.row[2]===10&&U.row[3]===10&&U.row[4]===20,JSON.stringify(U.row));

 /* 3 · הדוח הסינתטי: הכלל חל בדיוק על פריטים עם צריכה עדכנית, וכל שורת SAP: SS ≥ המינימום שבה */
 const D=await p.evaluate(()=>{const live=ALL.filter(r=>!r.isOD&&!r.noStock&&!r.ltBad);
  /* STALE_FLOOR: גם פריט מסומן «רצפה מיושנת» — רצפה 0; והסימון רק בנתיב 3 השנים, עם רצפה ב-SAP, בלי מכירה בחודש הנוכחי */
  const bad=live.filter(r=>{const so=(r.rate>0&&!r.rateFrom3y)||!!r.staleFloor;return so?r.ssMinEff!==0:r.ssMinEff!==r.ssMin}).map(r=>r.pn);
  const staleBad=ALL.filter(r=>r.staleFloor&&!(r.rateFrom3y&&r.d12<=3&&!(r.curMonth>0)&&!r.isODStatic&&!r.noStock&&r.ssMin>0)).map(r=>r.pn);
  const rows=[...sapMassRows(QF.all),...sapSlowRows(QF.all)].filter(r=>r[0]!=='חומר ');
  const byPn=new Map(QF.all.map(r=>[String(r.pn),r]));
  return {n:live.length,so:live.filter(r=>r.rate>0&&!r.rateFrom3y&&r.ssMin>r.sugSS).length,bad,staleBad,stale:ALL.filter(r=>r.staleFloor).length,rows:rows.length,
   viol:rows.filter(x=>!(x[2]>=x[3])).length,minOk:rows.every(x=>{const r=byPn.get(String(x[0]));return r&&x[3]===Math.min(r.ssMin||0,r.sugSS)}),
   lowered:rows.filter(x=>{const r=byPn.get(String(x[0]));return r&&x[3]<(r.ssMin||0)}).length}});
 ok('בדוח הסינתטי: רצפת SAP 0 בדיוק לפריטים עם צריכה עדכנית ולפריטים עם רצפה מיושנת, וכמו קודם לכל השאר',D.bad.length===0,`${D.n} פריטים · ${D.so} עם SS מתחת ל-ssMin · ${D.stale} ברצפה מיושנת · ${D.bad.slice(0,3).join(',')}`);
 ok('«רצפה מיושנת» מסומנת רק בנתיב 3 השנים, עם רצפה ב-SAP ובלי מכירה בחודש הנוכחי',D.staleBad.length===0,D.staleBad.slice(0,3).join(','));
 ok('קובצי SAP: בכל שורה SS ≥ המינימום שבה, והמינימום = min(ssMin, SS המוצע)',D.rows>0&&D.viol===0&&D.minOk,`${D.rows} שורות · ${D.lowered} עם מינימום מוקטן`);

 /* 4 · «מאחורי החישוב»: אומר מה הערך ב-SAP ולמה אינו רצפה */
 const M=await p.evaluate(()=>{const r=ALL.find(x=>x.ssStatOnly&&x.sugSS<x.ssMin&&!x.ltBad);if(!r)return null;explain(r);
  /* EXPL_WRAP: «יוצע מינימום» רק לפריט שבאמת בקובץ העדכון. בדוח האמיתי (5.12) 329 מתוך 468
     פריטים אמרו «יוצע» ולא היו בקובץ. אותו פריט נבדק פעמיים — בלי סימון לעדכון ועם — והסימון חוזר */
  const pf=r.paramFix,ex=()=>{explain(r);const t=document.getElementById('mbody').innerText;document.getElementById('modalwrap').classList.remove('open');return t};
  r.paramFix=false;const tOut=ex();r.paramFix=true;const tIn=ex(),usable=sapUsableBase(r);r.paramFix=pf;
  const base=t=>t.includes(`${r.ssMin} ב-SAP → 0`)&&t.includes('הרצפה מ-SAP אינה קובעת');
  return {ok:base(tIn)&&usable&&tIn.includes(`יוצע מינימום ${r.sugSS}`)&&!tIn.includes('הפריט אינו בקובץ העדכון'),
   okOut:base(tOut)&&!tOut.includes('יוצע מינימום')&&tOut.includes('הפריט אינו בקובץ העדכון ל-SAP: הכלי לא סימן אותו לעדכון פרמטרים'),pn:r.pn}});
 ok('«מאחורי החישוב», פריט שבקובץ: «X ב-SAP → 0 · … אינה קובעת · יוצע מינימום Y»',M&&M.ok,M?M.pn:'אין פריט כזה בדוח');
 ok('«מאחורי החישוב», פריט שאינו בקובץ: «הפריט אינו בקובץ העדכון ל-SAP» ולמה, בלי «יוצע מינימום»',M&&M.okOut,M?M.pn:'אין פריט כזה בדוח');

 /* EXPL_WRAP: בכל פריט בדוח, כל טבלה ב«מאחורי החישוב» נכנסת ברוחב המסגרת שלה (.calc חותך,
    ולכן שורה רחבה פשוט נעלמת). לפני התיקון: 287 מתוך 900 פריטים בדוח הסינתטי, עד כ-600px */
 const FW=await p.evaluate(()=>{let n=0;const bad=[];for(const r of ALL){if(recNA(r))continue;explain(r);n++;
   document.querySelectorAll('#mbody .calc').forEach((c,i)=>{const tb=c.querySelector('table');if(tb&&tb.scrollWidth>c.clientWidth+1)bad.push(`${r.pn}#${i}:${tb.scrollWidth}/${c.clientWidth}`)})}
  document.getElementById('modalwrap').classList.remove('open');return {n,bad}});
 ok('«מאחורי החישוב»: בכל הפריטים, כל טבלה נכנסת ברוחב המסגרת',FW.n>0&&FW.bad.length===0,`${FW.n} פריטים · ${FW.bad.length} חורגים · ${FW.bad.slice(0,3).join(' ')}`);

 /* 5 · כרטיס ארבעת הנושאים: «מלאי ביטחון מינימלי» — הערך ב-SAP, למה אינו קובע, והמינימום שיוצע בקובץ */
 const T=await p.evaluate(()=>{const r=ALL.find(x=>x.ssStatOnly&&x.sugSS<x.ssMin&&!x.ltBad&&!recNA(x));if(!r)return null;
  const h=tpdParams(r),d=document.createElement('div');d.innerHTML=h;const tr=[...d.querySelectorAll('tr')].find(t=>/מלאי ביטחון מינימלי/.test(t.textContent));
  return {txt:tr?tr.textContent.replace(/\s+/g,' '):'',want:sapSsMin(r),ssMin:r.ssMin}});
 ok('כרטיס: «מלאי ביטחון מינימלי» — SAP, «לא קובע», והמינימום בקובץ SAP',T&&T.txt.includes(String(T.ssMin))&&/לא קובע/.test(T.txt)&&T.txt.includes(`${T.want} בקובץ SAP`),T?T.txt:'אין פריט');

 /* 6 · STALE_FLOOR בפריט שנבנה ב-build(): «מאחורי החישוב», כרטיס ארבעת הנושאים, ושורת המידע בכרטיס הפריט */
 const SF=await p.evaluate(()=>{const r=window.__SS_STALE;
  const ex=()=>{explain(r);const t=document.getElementById('mbody').innerText;
   /* טבלת ה-SS אינה רחבה מהחלון — תא הערך אינו נשבר לשורות (td: nowrap) */
   const tb=document.querySelector('#mbody .calc table'),fit=!!tb&&tb.scrollWidth<=tb.parentElement.clientWidth+1,tw=tb?`${tb.scrollWidth}/${tb.parentElement.clientWidth}`:'';
   document.getElementById('modalwrap').classList.remove('open');return {t,fit,tw}};
  /* build() לבדו אינו מסווג: אין paramFix, ולכן הפריט אינו בקובץ העדכון — וכך גם נאמר. הנוסח של
     פריט שכן בקובץ נבדק על אותו פריט כשהוא מסומן לעדכון פרמטרים; הסימון מוסר מיד אחר כך */
  const out=ex(),noteOut=staleFloorNote(r);
  r.paramFix=true;const inn=ex(),noteIn=staleFloorNote(r),usable=sapUsableBase(r);delete r.paramFix;
  const d=document.createElement('div');d.innerHTML=tpdParams(r);const tr=[...d.querySelectorAll('tr')].find(t=>/מלאי ביטחון מינימלי/.test(t.textContent));
  const both=t=>t.includes(`${r.ssMin} ב-SAP → 0 · רצפה מיושנת`)&&t.includes('רצפה מיושנת — הרצפה מ-SAP אינה קובעת');
  return {exp:both(inn.t)&&inn.t.includes(`בקובץ העדכון ל-SAP יוצע מינימום ${r.sugSS}.`)&&!inn.t.includes('הפריט אינו בקובץ העדכון'),usable,
   expOut:both(out.t)&&out.t.includes('הפריט אינו בקובץ העדכון ל-SAP: הכלי לא סימן אותו לעדכון פרמטרים.')&&!out.t.includes('יוצע מינימום'),
   fit:out.fit&&inn.fit,tw:`${out.tw} · ${inn.tw}`,
   card:tr?tr.textContent.replace(/\s+/g,' '):'',want:sapSsMin(r),ssMin:r.ssMin,note:noteIn,noteOut,sug:r.sugSS,c3:r.cons3y,d12:r.d12}});
 ok('רצפה מיושנת — «מאחורי החישוב», פריט שבקובץ: «9 ב-SAP → 0 · רצפה מיושנת», ושורת הסבר: «הרצפה מ-SAP אינה קובעת … בקובץ העדכון ל-SAP יוצע מינימום Y»',SF.exp&&SF.usable);
 ok('רצפה מיושנת — «מאחורי החישוב», פריט שאינו בקובץ: «הפריט אינו בקובץ העדכון ל-SAP» ולמה, בלי «יוצע מינימום»',SF.expOut);
 ok('רצפה מיושנת — «מאחורי החישוב»: טבלת מלאי הביטחון נכנסת ברוחב החלון (בשני הנוסחים)',SF.fit,SF.tw);
 ok('רצפה מיושנת — כרטיס ארבעת הנושאים: «לא קובע — רצפה מיושנת», והמינימום בקובץ SAP',SF.card.includes(String(SF.ssMin))&&/לא קובע — רצפה מיושנת/.test(SF.card)&&SF.card.includes(`${SF.want} בקובץ SAP`),SF.card);
 ok('רצפה מיושנת — שורת המידע בכרטיס: כמה נמכר, הרצפה ב-SAP, ה-SS המוצע והמינימום בקובץ',
   SF.note.startsWith('רצפה מיושנת:')&&SF.note.includes(`(${SF.c3} יח׳ ב-3 שנים)`)&&SF.note.includes(`(${SF.d12} יח׳ ב-11 החודשים האחרונים)`)&&SF.note.includes(`(${SF.ssMin})`)&&SF.note.includes(`מלאי ביטחון מוצע ${SF.sug}`)&&SF.note.includes(`יוצע גם מינימום ${SF.want}`),SF.note);
 /* השורה אינה מבטיחה שורה שהקובץ לא יכתוב (5.12, בדוח האמיתי: בגרסה הראשונה 22 מ-38 לא היו בקובץ; אחרי הכנסת ה-21 — 2, שההמלצה בהן 0/0) */
 ok('רצפה מיושנת — שורת המידע בכרטיס, פריט שאינו בקובץ: «אינו בקובץ העדכון» ולמה, בלי «יוצע»',
   SF.noteOut.includes(`מלאי ביטחון מוצע ${SF.sug}. הפריט אינו בקובץ העדכון ל-SAP: הכלי לא סימן אותו לעדכון פרמטרים.`)&&!SF.noteOut.includes('יוצע'),SF.noteOut);
 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
