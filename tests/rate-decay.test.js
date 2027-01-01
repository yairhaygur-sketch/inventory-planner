/* ============ RATE_DECAY — הכלל עצמו, דרך build() ============
   קצב 3 השנים משמש ל-ROP/SS רק כשהביקוש לא דעך. כאן נבדק הכלל ברמת
   המנוע: הנוסחה של recentRate מול מימוש עצמאי, גבול 0.25 משני צדדיו,
   ומה שאסור לו לזוז — rate, הכיסוי, ופריטים מחוץ לנתיב. רצפת ssMin: מ-5.12
   פריט כזה אינו מחזיק אותה (STALE_FLOOR — נבדק כאן ב-PN-07 וב-ss-stat.test.js),
   חוץ ממכירה בחודש הנוכחי ומעמודות שאינן מתיישבות.
   המסלול המלא עד קובץ SAP ואקסל נבדק ב-rate-decay-export.test.js. */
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

 /* 1 · recentRate מול מימוש עצמאי, לכל חודש עוגן */
 const F=await p.evaluate(()=>{
  const ref=(clean,months,y3,A)=>{const raw=months.map(v=>Math.max(0,v));const seq=[];
   const inPrev=Math.max(0,11-A);
   if(inPrev>0){const n=12-inPrev,v=Math.max(0,y3[1]-raw.slice(11-inPrev).reduce((a,b)=>a+b,0))/n;for(let k=0;k<n;k++)seq.push(v)}
   else{for(let k=0;k<12;k++)seq.push(y3[1]/12);const n=A-11,v=n>0?Math.max(0,y3[0]-raw.reduce((a,b)=>a+b,0))/n:0;for(let k=0;k<n;k++)seq.push(v)}
   seq.push(...clean.slice().reverse());
   /* משקל 0.5^(גיל/4) לכל חודש, ממומש כרקורסיה אחרת: סכום משוקלל של סדרה שמתחילה מהערך הראשון */
   const a=1-Math.pow(0.5,1/4);let L=seq[0];for(const v of seq)L=(1-a)*L+a*v;return L};
  let s=7;const R=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};
  let worst=0,n=0;
  for(let A=1;A<=12;A++)for(let t=0;t<25;t++){
   const months=Array.from({length:11},()=>R()<.3?Math.round(R()*5):0),clean=months.slice();
   const y3=[Math.round(R()*30),Math.round(R()*200),Math.round(R()*200)];
   worst=Math.max(worst,Math.abs(recentRate(clean,months,y3,A)-ref(clean,months,y3,A)));n++}
  return {worst,n,dec:RATE_DECAY,half:RATE_HALF}});
 ok('recentRate = מימוש עצמאי, בכל 12 חודשי העוגן',F.worst<1e-9,`${F.n} מקרים · סטייה מרבית ${F.worst.toExponential(1)}`);
 ok('הקבועים: RATE_DECAY 0.25 · RATE_HALF 4 חודשים',F.dec===0.25&&F.half===4,`${F.dec} · ${F.half}`);

 /* 2 · דרך build(): פריטים נבנים מאותה כותרת של הדוח שנטען */
 const B=await p.evaluate(()=>{
  const hdr=ALL_RAW.hdr,m=mapCols(hdr),tpl=ALL_RAW.rows[0];
  const mk=(pn,o)=>{const r=tpl.slice();const set=(i,v)=>{if(i>=0)r[i]=v};
   set(m.pn,pn);set(m.status,'01');set(m.statusTxt,'פעיל');set(m.mrp,'ND');set(m.srv,80);
   set(m.ss,o.ss);set(m.rop,o.rop||0);set(m.ssMin,o.ssMin);set(m.lt,120);set(m.ltAdd,0);
   set(m.price,o.price||100);set(m.currency,'USD');set(m.free,o.free||0);set(m.stock,o.free||0);set(m.po,0);
   if(m.openDel>=0)set(m.openDel,0);if(m.transfer>=0)set(m.transfer,0);if(m.cust>=0)set(m.cust,0);
   m.months.forEach((ix,k)=>set(ix,(o.m||[])[k]||0));
   [m.y0,m.y1,m.y2].forEach((ix,k)=>set(ix,o.y[k]));
   if(o.st!=null)set(m.status,o.st);
   if(m.curMonth>=0)set(m.curMonth,o.cm||0);
   return r};
  const one=(pn,o,h)=>build([mk(pn,o)],h||hdr)[0];
  /* פריט בסיס: 1 יח׳ בחודש 4, 2025 = 6. λ אינו תלוי ב-2024, ולכן y2 קובע
     את קצב 3 השנים ומזיז אותו סביב הגבול בלי לגעת ב-λ. */
  const base={ss:11,ssMin:11,rop:18,m:[0,0,0,1],free:21};
  const ref=one('B-REF',{...base,y:[1,6,202]});
  const lam=ref.rateRecent,win=24+(ANCHOR.getMonth()+1);
  const y2for=ratio=>lam/ratio*win-1-6;            /* rate3y = (1+6+y2)/win = λ/ratio */
  const below=one('B-LOW',{...base,y:[1,6,y2for(0.249)]});   /* λ/rate3y = 0.249 → דעיכה */
  const above=one('B-HIGH',{...base,y:[1,6,y2for(0.251)]});  /* 0.251 → אין דעיכה */
  /* בלי עמודה שנתית אחת: has3y=false — הנתיב לא קיים, ואין דעיכה */
  const hdrNo=hdr.slice();hdrNo[m.y2]='עמודה אחרת';
  const no3y=one('B-NO3Y',{...base,y:[1,6,202]},hdrNo);
  /* 04 — אין המלצה בכלל, גם כשהקצב דעך */
  const st04=one('B-04',{...base,y:[1,6,202],st:'04'});
  /* מכירה בחודש הנוכחי (שאינו בחלון) — הביקוש חי, אין דעיכה */
  const curm=one('B-CURM',{...base,m:[],y:[2,6,202],cm:2});
  /* «צר.השנה» גדולה מהחודשים שלה ואין מכירה בחודש הנוכחי — לא מתיישב */
  const badY0=one('B-BAD',{...base,y:[5,6,202]});
  /* «צר.שנה-1» קטנה מהחודשים שלה שבחלון — לא מתיישב */
  const badY1=one('B-BAD1',{...base,m:[0,0,0,1,0,0,0,0,0,2,0],y:[1,1,202]});
  /* צריכה סדירה — d12>3 */
  const reg=one('B-REG',{ss:4,ssMin:4,rop:12,m:Array(11).fill(2),y:[18,30,30],free:30});
  const pick=x=>x&&{rate:x.rate,rateROP:x.rateDecay?x.rateROP:x.rate,rateDecay:!!x.rateDecay,rateRecent:x.rateRecent==null?null:x.rateRecent,rate3y:x.rate3y,
   dLT:x.dLT,ltM:x.ltM,sugSS:x.sugSS,sugROP:x.sugROP,ssStat:x.ssStat,ssMin:x.ssMin,cov:x.cov,free:x.free,rateFrom3y:x.rateFrom3y,has3y:x.has3y,
   /* STALE_FLOOR (5.12) — החליף את «פוטנציאל הפחתה». build() לבדו אינו מסווג (אין paramFix), ולכן
      note הוא הנוסח של פריט שאינו בקובץ העדכון; noteIn — אותו פריט מסומן לעדכון פרמטרים (בקובץ);
      noteZero — וההמלצה 0/0, שאינה נכתבת לקובץ */note:staleFloorNote(x),
   noteIn:staleFloorNote(Object.assign({},x,{paramFix:true})),noteZero:staleFloorNote(Object.assign({},x,{paramFix:true,sugSS:0,sugROP:0})),stale:!!x.staleFloor,ssMinEff:x.ssMinEff,lowFloor:x.lowFloor||0,fileMin:sapSsMin(x),ssStat:x.ssStat,
   /* ROP_GAP × RATE_DECAY */rop:x.rop,scope:ropScope(x),ropRateV:ropRate(x),dry:ropDry(x),dryOld:(x.rate>0&&x.ltM>0)?x.ltM-((x.rop||0)/x.rate):null};
  return {ref:pick(ref),below:pick(below),above:pick(above),no3y:pick(no3y),st04:pick(st04),reg:pick(reg),curm:pick(curm),badY0:pick(badY0),badY1:pick(badY1),lam,anchor:ANCHOR.getMonth()+1}});
 const {ref,below,above,no3y,st04,reg,curm,badY0,badY1}=B;
 const near=(a,b)=>Math.abs(a-b)<1e-9;
 ok('המבנה של PN-07: הביקוש דעך והרצפה מיושנת — ROP 2, SS 1 (היה 37; עד 5.12 — 12 ו-11 ברצפת SAP)',ref.rateDecay&&ref.stale&&ref.sugROP===2&&ref.sugSS===1,
   `λ ${ref.rateRecent.toFixed(3)} · קצב 3 שנים ${ref.rate3y.toFixed(2)} · ROP ${ref.sugROP} · SS ${ref.sugSS}`);
 ok('ROP/SS מחושבים על הקצב העדכני: ביקוש בזמן אספקה = rateROP × LT',near(ref.dLT,ref.rateROP*ref.ltM)&&near(ref.rateROP,ref.rateRecent));
 ok('rate והכיסוי לא זזו — נשארים על קצב 3 השנים',near(ref.rate,ref.rate3y)&&near(ref.cov,ref.free/ref.rate)&&ref.rateFrom3y===true,
   `rate ${ref.rate.toFixed(2)} · כיסוי ${ref.cov.toFixed(1)}`);
 ok('רצפה מיושנת (5.12): SS = max(סטטיסטי, רצפת מדיניות), רצפת SAP אינה קובעת; ssMin כפי שהוא, ובקובץ SAP המינימום = ה-SS המוצע',
   ref.stale&&ref.ssMinEff===0&&ref.sugSS===Math.max(ref.ssStat,ref.lowFloor)&&ref.ssMin===11&&ref.fileMin===ref.sugSS,`SS ${ref.sugSS} · סטטיסטי ${ref.ssStat} · מינימום בקובץ ${ref.fileMin}`);
 ok('רצפת SAP נשארת (SS ≥ 11) כשאין ודאות ש«כמעט לא נמכר היום»: מכירה בחודש הנוכחי, «צר.שנה-1» שאינה מתיישבת, בלי נתיב 3 השנים',
   [curm,badY1,no3y].every(x=>!x.stale&&x.ssMinEff===11&&x.sugSS>=11),[curm,badY1,no3y].map(x=>x.sugSS).join(' · '));
 ok('רצפת SAP נשארת גם כש«צר.השנה» אינה מתיישבת',B.anchor>11||(!badY0.stale&&badY0.ssMinEff===11&&badY0.sugSS>=11),`עוגן ${B.anchor} · SS ${badY0.sugSS}`);
 ok('גבול: יחס 0.249 — דעיכה',below.rateDecay===true&&near(below.rateROP,below.rateRecent),`יחס ${(below.rateRecent/below.rate3y).toFixed(4)}`);
 ok('גבול: יחס 0.251 — אין דעיכה, קצב 3 השנים נשאר ל-ROP',above.rateDecay===false&&near(above.rateROP,above.rate)&&near(above.dLT,above.rate*above.ltM),
   `יחס ${(above.rateRecent/above.rate3y).toFixed(4)}`);
 ok('עמודה שנתית חסרה — אין נתיב 3 שנים ואין דעיכה',no3y.has3y===false&&no3y.rateDecay===false&&no3y.rateRecent===null);
 ok('סטטוס 04 — אין המלצה, גם כשהקצב דעך',st04.sugROP===0&&st04.sugSS===0);
 ok('מכירה בחודש הנוכחי — אין דעיכה, ROP על קצב 3 השנים',curm.rateDecay===false&&near(curm.dLT,curm.rate*curm.ltM),`ROP ${curm.sugROP}`);
 ok('«צר.השנה» שאינה מתיישבת עם החודשים — הכלל לא חל',B.anchor>11||(badY0.rateDecay===false&&near(badY0.dLT,badY0.rate*badY0.ltM)),`עוגן ${B.anchor} · ROP ${badY0.sugROP}`);
 ok('«צר.שנה-1» קטנה מהחודשים שלה שבחלון — הכלל לא חל',badY1.rateDecay===false&&near(badY1.dLT,badY1.rate*badY1.ltM),`ROP ${badY1.sugROP}`);
 ok('צריכה סדירה — הנתיב אינו פעיל, הנוסחה כמו קודם',reg.rateRecent===null&&reg.rateDecay===false&&near(reg.dLT,reg.rate*reg.ltM)&&reg.sugROP===Math.ceil(reg.dLT+reg.sugSS),
   `ROP ${reg.sugROP}`);

 /* ROP_GAP × RATE_DECAY (אושר 1.11): הדלת «ROP קצר מזמן האספקה» בודקת את ה-ROP הנוכחי
    על אותו קצב שה-ROP המוצע נבנה עליו — בדעיכה הקצב העדכני, בכל השאר rate כמו קודם */
 ok('ROP קצר × דעיכה: בפריט בדעיכה הדלת בודקת על הקצב העדכני',ref.scope&&near(ref.ropRateV,ref.rateRecent),`קצב ${ref.ropRateV.toFixed(3)}`);
 ok('ROP קצר × דעיכה: PN-07 — לפי קצב 3 השנים היה «בלי מלאי», לפי הקצב העדכני ה-ROP מגשר',ref.dryOld>0&&!(ref.dry>0),
   `ROP ${ref.rop} · לפני ${ref.dryOld.toFixed(1)} חו׳ · אחרי ${ref.dry==null?'—':ref.dry.toFixed(1)}`);
 ok('ROP קצר × דעיכה: בלי דעיכה — אותו קצב ואותה תוצאה כמו קודם',[above,reg,curm,badY0,badY1].every(x=>near(x.ropRateV,x.rate)&&(x.dry==null||x.dryOld==null?x.dry==x.dryOld||!x.scope:near(x.dry,x.dryOld))),
   [above,reg,curm].map(x=>x.dry==null?'—':x.dry.toFixed(2)).join(' · '));

 /* STALE_FLOOR (אושר 5.12): «רצפה מיושנת» — שורת מידע בכרטיס בלבד. החליפה את «פוטנציאל הפחתה»
    (ROP/SS שלב 2, 10.11), שאמר כמה הרצפה גבוהה מהנדרש ושהכלי אינו משנה אותה */
 ok('רצפה מיושנת: PN-07 — הרצפה ב-SAP (11), SS מוצע 1, ובקובץ SAP מינימום 1 (פריט שסומן לעדכון פרמטרים, ולכן בקובץ)',
   /^רצפה מיושנת:/.test(ref.noteIn)&&ref.noteIn.includes('ב-SAP (11)')&&ref.noteIn.includes('מלאי ביטחון מוצע 1,')&&ref.noteIn.includes('יוצע גם מינימום 1.')&&!ref.noteIn.includes('אינו בקובץ'),ref.noteIn);
 /* השורה אינה מבטיחה שורה שהקובץ לא יכתוב (5.12, בדוח האמיתי: בגרסה הראשונה 22 מ-38 לא היו בקובץ; אחרי הכנסת ה-21 — 2, שההמלצה בהן 0/0) */
 ok('רצפה מיושנת: פריט שלא סומן לעדכון פרמטרים — «הפריט אינו בקובץ העדכון ל-SAP» ולמה, בלי «יוצע»',
   ref.note.includes('מלאי ביטחון מוצע 1. הפריט אינו בקובץ העדכון ל-SAP: הכלי לא סימן אותו לעדכון פרמטרים.')&&!ref.note.includes('יוצע'),ref.note);
 ok('רצפה מיושנת: המלצה 0/0 — «אינו בקובץ», כי שורה כזו אינה נכתבת',
   ref.noteZero.includes('הפריט אינו בקובץ העדכון ל-SAP: המלצה של אפס גם במלאי הביטחון וגם בנקודת ההזמנה אינה נכתבת לקובץ.')&&!ref.noteZero.includes('יוצע'),ref.noteZero);
 ok('רצפה מיושנת: גם בפריט שאינו בדעיכה (יחס 0.251) — אותה שורה, כי הקצב בא מ-3 השנים',below.note!==''&&above.note!==''&&above.rateDecay===false&&above.stale,'');
 ok('אין שורה בלי רצפה מיושנת — מכירה בחודש הנוכחי, «צר.שנה-1» שאינה מתיישבת, בלי נתיב 3 השנים, 04, צריכה סדירה',
   [reg,curm,badY1,no3y,st04].every(x=>x.note==='')&&(B.anchor>11||badY0.note===''),'');
 ok('ההמלצה עצמה — SS 1, ROP 2 — היא מה שהשורה אומרת',ref.sugSS===1&&ref.sugROP===2,`SS ${ref.sugSS} · ROP ${ref.sugROP}`);

 /* 3 · הדוח הסינתטי עצמו: אין בו פריט בנתיב הדעיכה, ולכן אף פריט לא זז */
 const D=await p.evaluate(()=>({n:ALL.length,dec:ALL.filter(x=>x.rateDecay).length,
  /* 18.11: גם קצב משוקלל (RATE_W) וירידה חדה (SHARP_DROP) בונים את ה-ROP על קצב אחר — נבדקים בקבצים שלהם */
  diff:ALL.filter(x=>x.mxA==null&&!x.rateDecay&&x.rateW==null&&!x.sharpDrop&&Math.abs(x.dLT-x.rate*x.ltM)>1e-9).length,
  /* 1.1.2027: בפריטי המטריצה (SS_FREQ) ה-ROP נבנה על הממוצע שלה — אותו כלל, על mxA */
  reg:ALL.filter(x=>x.mxA==null&&!x.rateDecay&&x.rateW==null&&!x.sharpDrop&&x.rate>0).length,
  mx:ALL.filter(x=>x.mxA!=null).length,mxDiff:ALL.filter(x=>x.mxA!=null&&(x.rateDecay||Math.abs(x.dLT-x.mxA*x.ltM)>1e-9)).length}));
 ok('בכל פריט שאינו בדעיכה: ביקוש בזמן אספקה = rate × LT, כמו קודם',D.diff===0&&D.reg>0,`${D.n} פריטים · ${D.reg} עם קצב, מחוץ למטריצה · ${D.dec} בדעיכה`);
 ok('בפריטי המטריצה (SS_FREQ): ביקוש בזמן אספקה = הממוצע שלה × LT, ואף אחד מהם אינו בדעיכה',D.mxDiff===0&&D.mx>0,`${D.mx} פריטים · ${D.mxDiff} שונים`);
 const FP=await p.evaluate(()=>({why:ALL.filter(x=>(x.why||[]).some(w=>/רצפה מיושנת|פוטנציאל הפחתה/.test(String(w[1])))).length,
   none:ALL.filter(x=>!x.staleFloor&&staleFloorNote(x)).length,old:typeof floorPotential}));
 ok('רצפה מיושנת: השורה אינה בנימוקי המנוע (לכן לא בייצוא), ואינה מופיעה בפריט שאינו מסומן; «פוטנציאל הפחתה» הוסר',FP.why===0&&FP.none===0&&FP.old==='undefined',JSON.stringify(FP));
 const G=await p.evaluate(()=>{const sc=ALL.filter(ropScope),is=(x,q)=>Math.abs(ropDry(x)-(x.ltM-((x.rop||0)/q)))<1e-9,reg=sc.filter(x=>x.mxA==null&&!x.rateDecay&&x.rateW==null&&!x.sharpDrop),mx=sc.filter(x=>x.mxA!=null);
  return {n:reg.length,diff:reg.filter(x=>!is(x,x.rate)).length,mx:mx.length,mxDiff:mx.filter(x=>!is(x,x.mxA)).length}});
 ok('ROP קצר: בכל פריט בתחום שאינו בדעיכה — «בלי מלאי» כמו קודם',G.diff===0&&G.n>0,`${G.n} בתחום, מחוץ למטריצה · ${G.diff} שונים`);
 ok('ROP קצר: בפריטי המטריצה — אותה בדיקה על הממוצע שממנו יצא ה-ROP המוצע',G.mxDiff===0&&G.mx>0,`${G.mx} בתחום · ${G.mxDiff} שונים`);
 ok('אין שגיאות JS',!errs.length,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(`\n${out.length-bad} עברו · ${bad} נכשלו`);
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
