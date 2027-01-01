/* ============ RATE_DECAY — מהדוח ועד קובץ SAP והאקסל ============
   rate-decay.test.js בודק את הכלל ב-build(). כאן — המסלול שהמשתמש עובר:
   טעינת דוח דרך #f, המנוע, קובץ העדכון ל-SAP (doSapMass, שני הקבצים),
   וייצוא האקסל (doExport) — ומה שבאמת נכתב בהם.

   הדוח: הסינתטי ועוד חמישה פריטים (tests/lib/decay-fixture.js), שניים
   מהם בדעיכה חדה ואחד «מלאי איטי» עם רצפה מיושנת. נבדק:
     · ROP/SS שהמנוע חישב — כצפוי, וזהה למה שנכתב בקובץ ובאקסל
     · ssMin בקובץ SAP = הערך מהדוח, בלי שינוי — אלא אם ה-SS המוצע נמוך ממנו (SS_STAT, 19.11):
       אז ה-SS המוצע. מ-5.12 (STALE_FLOOR) גם בפריט שנמכר בעבר וכמעט לא היום — ולכן שני
       הפריטים בדעיכה יוצאים בקובץ עם מינימום מוקטן
     · בכל שורה של כל קובץ SAP, בכל 27 המסכים: SS ≥ ssMin (שבאותה שורה) */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const XLSX=require('xlsx');
const {ITEMS,writeDecayReport}=require('./lib/decay-fixture.js');
const SD=__dirname;
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;
const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{
 const XL=writeDecayReport();
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.join(SD,'..','index.html')+'?nobrief=1');
 await p.setInputFiles('#f',XL);
 await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length>0&&!LOADJOB,null,{timeout:180000});
 /* כל קובץ שנכתב — נלכד כטבלה, כמו שהוא היה יוצא */
 await p.evaluate(()=>{window.__cap=[];window.__xf=XLSX.writeFile;
  XLSX.writeFile=(wb,name)=>{window.__cap.push({name,sheets:wb.SheetNames.map(n=>[n,XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null})])})};
  window.Worker=undefined});

 /* 1 · המנוע */
 const E=await p.evaluate(pns=>Object.fromEntries(ALL.filter(x=>pns.includes(x.pn)).map(x=>[x.pn,
  {rop:x.sugROP,ss:x.sugSS,ssMin:x.ssMin,act:x.act||[],slow:sapSlowUsable(x),dec:!!x.rateDecay,rate:x.rate,rateROP:x.rateDecay?x.rateROP:x.rate,dLT:x.dLT,ltM:x.ltM,paramFix:!!x.paramFix,cat:x.cat,
   /* SS_FREQ (1.1.2027): מלאי הביטחון שלפני המטריצה, והמטריצה עצמה */mxOld:x.mxOldSS!=null?x.mxOldSS:null,mxM:x.mxM,mxA:x.mxA,ssSrc:x.ssSrc,
   statOnly:x.rate>0&&!x.rateFrom3y,stale:!!x.staleFloor,ssMinEff:x.ssMinEff,ssStat:x.ssStat||0,lowFloor:x.lowFloor||0,sapSS:x.ss,note:staleFloorNote(x),
   /* R3Y_NORAISE (24.11): בנתיב 3 השנים ה-ROP המוצע אינו עולה על SAP — הנוסחה נבדקת על מה שחושב */
   sap:x.rop,cut:x.rop3yCalc!=null,ropCalc:x.rop3yCalc!=null?x.rop3yCalc:x.sugROP,ssCalc:x.ss3yCalc!=null?x.ss3yCalc:x.sugSS}])),ITEMS.map(i=>i.pn));
 ok(`${ITEMS.length} הפריטים נטענו`,ITEMS.every(i=>E[i.pn]),Object.keys(E).join(', '));
 for(const i of ITEMS){const e=E[i.pn];if(!e)continue;
  if(i.decay)ok(`${i.pn}: דעיכה — ROP ${i.expROP}, SS ${i.expSS}`,e.dec===true&&e.rop===i.expROP&&e.ss===i.expSS,
   `קצב ${e.rate.toFixed(2)} → ל-ROP ${e.rateROP!=null?e.rateROP.toFixed(3):'—'} · ROP ${e.rop} · SS ${e.ss}`);
  else ok(`${i.pn}: אין דעיכה — ROP/SS על הקצב הקיים, כמו קודם (וב-R3Y_NORAISE: המוצע לא מעל SAP)`,e.dec===false&&Math.abs(e.dLT-e.rate*e.ltM)<1e-9&&e.ropCalc===Math.ceil(e.dLT+e.ssCalc-1e-9)
    &&(e.cut?(e.ropCalc>e.sap&&e.rop===e.sap):e.rop===e.ropCalc),
   `ROP ${e.rop}${e.cut?` (חושב ${e.ropCalc}, SAP ${e.sap})`:''} · SS ${e.ss}`);
  /* SS_STAT (19.11): פריט עם צריכה עדכנית (נתיב 6 החודשים) — SS סטטיסטי, רצפת ssMin אינה קובעת.
     STALE_FLOOR (5.12): פריט בנתיב 3 השנים (כולל הדעיכה), בלי מכירה בחודש הנוכחי ועם עמודות
     מתיישבות — אותו מבנה; עד 5.12 שם היה SS ≥ ssMin. ssMin עצמו תמיד הערך מהדוח.
     SS לפני החיתוך של R3Y_NORAISE (ss3yCalc), ונוכחות מינימלית 1 (ROP_MIN_ACT) כשהיא ב-SAP. */
  ok(`${i.pn}: ${i.expStale?'רצפה מיושנת (נמכר בעבר, כמעט לא היום)':'לא רצפה מיושנת'} — כצפוי`,e.stale===i.expStale,`${e.stale}`);
  const ssWant=Math.max(e.ssStat,e.lowFloor),ss0=e.mxOld!=null?e.mxOld:e.ssCalc;
  if(e.statOnly||e.stale)ok(`${i.pn}: ssMin = הערך מהדוח; ${e.statOnly?'פריט עם צריכה':'רצפה מיושנת'} — רצפת SAP 0, SS = max(סטטיסטי, רצפת מדיניות)`,
   e.ssMin===i.ssMin&&e.ssMinEff===0&&(ss0===ssWant||(ssWant===0&&e.sapSS===1&&ss0===1)),`ssMin ${e.ssMin} · SS ${ss0} · סטטיסטי ${e.ssStat} · רצפת מדיניות ${e.lowFloor}`);
  else ok(`${i.pn}: ssMin = הערך מהדוח, ו-SS ≥ ssMin`,e.ssMin===i.ssMin&&e.ss>=e.ssMin,`ssMin ${e.ssMin} · SS ${e.ss}`)}
 /* SS_FREQ (1.1.2027): 2 יח׳ בכל אחד מ-11 החודשים — 3 חודשי ביטחון: SS = 3×2, ROP = 2×3 + 6. שאר הפריטים מחוץ למטריצה */
 {const e=E['DECAY-REG'];
  ok('DECAY-REG: נצרך כל חודש — מלאי הביטחון לפי התדירות: SS 6, ROP 12',e.ssSrc==='freq'&&e.mxM===3&&e.mxA===2&&e.ss===6&&e.rop===12,`${e.mxM} × ${e.mxA} · SS ${e.ss} · ROP ${e.rop}`);
  ok('ושאר הפריטים מחוץ למטריצה',ITEMS.filter(i=>E[i.pn].mxOld!=null).map(i=>i.pn).join()==='DECAY-REG')}

 /* 2 · קובצי SAP — כל המסכים, שני הקבצים */
 const S=await p.evaluate(()=>{const res=[];
  for(const m of Object.keys(MODESET)){try{setMode(m)}catch(_){continue}
   try{currentRows()}catch(_){continue}
   for(const kind of [undefined,'slow']){window.__cap.length=0;doSapMass(kind);
    for(const f of window.__cap)res.push({m,kind:kind||'params',name:f.name,rows:f.sheets[0][1]})}}
  return res});
 const files=S.filter(f=>f.rows.length>1);
 let rows=0,viol=[],hdrBad=[];const seen={};
 for(const f of S){const h=f.rows[0]||[];const iS=h.indexOf('מלאי בטחון'),iM=h.indexOf('מלאי ביטחון מינימלי'),iR=h.indexOf('נקודת הזמנה חוזרת'),iP=h.indexOf('חומר ');
  if(iS<0||iM<0||iR<0||iP<0){hdrBad.push(f.m+'/'+f.kind);continue}
  for(const r of f.rows.slice(1)){rows++;if(!((r[iS]||0)>=(r[iM]||0)))viol.push(`${f.m}/${f.kind}: ${r[iP]} SS ${r[iS]} < ${r[iM]}`);
   if(String(r[iP]).startsWith('DECAY-'))(seen[r[iP]]=seen[r[iP]]||[]).push({ss:r[iS],min:r[iM],rop:r[iR],where:f.m+'/'+f.kind})}}
 ok('כל קובץ SAP נושא את ארבע העמודות, בשמן המדויק',!hdrBad.length,hdrBad.slice(0,4).join(', '));
 ok('בכל שורה של כל קובץ SAP, בכל המסכים: SS ≥ ssMin',rows>0&&!viol.length,
   viol.length?viol.slice(0,3).join(' · '):`${files.length} קבצים · ${rows.toLocaleString('he-IL')} שורות`);
 /* הפריט בדעיכה שהכלי מציע לתקן ב-SAP חייב להופיע — בערכים שהמנוע חישב */
 const fixItems=ITEMS.filter(i=>i.decay&&E[i.pn]&&E[i.pn].paramFix);
 ok('לפחות פריט אחד בדעיכה נכנס לקובץ SAP',fixItems.length>0&&fixItems.every(i=>seen[i.pn]),fixItems.map(i=>i.pn).join(', ')||'אין');
 /* STALE_FLOOR (5.12): שני הפריטים בדעיכה — הקובץ מציע גם מינימום = ה-SS המוצע (1), לא ה-ssMin מהדוח */
 for(const i of fixItems){const all=seen[i.pn]||[];const e=E[i.pn];const mn=Math.min(i.ssMin,e.ss);
  ok(`${i.pn} בקובץ SAP: SS ${e.ss}, מינימום ${mn}${mn<i.ssMin?` (ב-SAP ${i.ssMin} — רצפה מיושנת)`:' (ללא שינוי)'}, ROP ${e.rop}`,
   all.length>0&&all.every(x=>x.ss===e.ss&&x.min===mn&&x.rop===e.rop)&&(!e.stale||mn===e.ss),all.slice(0,2).map(x=>`${x.where}: ${x.ss}/${x.min}/${x.rop}`).join(' · '))}
 /* STALE_FLOOR ב«מלאי איטי» (אושר 5.12, «ותכניס גם את ה-21 לקובץ»): ROP/SS ב-SAP אינם מעל
    המכירות, רק רצפת ssMin מיושנת — ובכל זאת «לתקן ב-SAP», בקובץ «מלאי איטי ל-SAP» בלבד,
    עם מינימום = ה-SS המוצע, ופעולה בכרטיס שאומרת את זה */
 for(const i of ITEMS.filter(i=>i.slowFix)){const e=E[i.pn],all=seen[i.pn]||[];
  ok(`${i.pn}: «מלאי איטי» עם רצפה מיושנת — מסומן «לתקן ב-SAP», ובקובץ «מלאי איטי ל-SAP»`,
   !!e&&e.cat==='מלאי איטי'&&e.stale&&e.paramFix&&e.slow&&e.ss<i.ssMin,e?`${e.cat} · ${e.paramFix} · SS ${e.ss} · ssMin ${i.ssMin}`:'לא נמצא');
  ok(`${i.pn} בקובץ: רק בקובץ «מלאי איטי», SS ${e&&e.ss}, מינימום ${e&&e.ss}, ROP ${e&&e.rop}`,
   all.length>0&&all.every(x=>x.where.endsWith('/slow')&&x.ss===e.ss&&x.min===e.ss&&x.rop===e.rop),all.slice(0,3).map(x=>`${x.where}: ${x.ss}/${x.min}/${x.rop}`).join(' · '));
  ok(`${i.pn}: פעולה בכרטיס — לעדכן מלאי ביטחון ומינימום ל-${e&&e.ss}`,
   !!e&&e.act.some(a=>a.includes(`לעדכן ב-SAP מלאי ביטחון ומינימום ל-${e.ss}`)&&a.includes(`(${i.ssMin}) מיושנת`)),e?e.act.join(' | '):'')}
 /* SS_STAT: פריט עם צריכה שבקובץ, וה-SS שלו מתחת ל-ssMin — המינימום בקובץ = ה-SS המוצע */
 for(const i of ITEMS.filter(i=>E[i.pn]&&E[i.pn].statOnly&&E[i.pn].ss<i.ssMin&&seen[i.pn])){const e=E[i.pn],all=seen[i.pn];
  ok(`${i.pn} בקובץ SAP: SS ${e.ss}, מינימום ${e.ss} (היה ${i.ssMin}), ROP ${e.rop}`,all.every(x=>x.ss===e.ss&&x.min===e.ss&&x.rop===e.rop),
   all.slice(0,2).map(x=>`${x.where}: ${x.ss}/${x.min}/${x.rop}`).join(' · '))}
 /* STALE_FLOOR — שורת «רצפה מיושנת» בכרטיס מבטיחה מינימום בקובץ רק כשהפריט באמת בקובץ, ובמספר
    שבקובץ; ואחרת אומרת שאינו בקובץ (5.12, בדוח האמיתי: בגרסה הראשונה 22 מ-38 לא היו בקובץ; אחרי הכנסת ה-21 — 2, שההמלצה בהן 0/0) */
 const noted=ITEMS.filter(i=>E[i.pn]&&E[i.pn].note);
 ok('יש בדוח פריט עם שורת «רצפה מיושנת»',noted.length>0,noted.map(i=>i.pn).join(', '));
 for(const i of noted){const e=E[i.pn],all=seen[i.pn]||[];
  const claims=e.note.includes('יוצע גם מינימום'),says=e.note.includes('הפריט אינו בקובץ העדכון ל-SAP');
  ok(`${i.pn}: שורת «רצפה מיושנת» ${all.length?'— «יוצע גם מינימום», במספר שבקובץ':'— «אינו בקובץ העדכון», והפריט באמת אינו בקובץ'}`,
   all.length?(claims&&!says&&all.every(x=>e.note.includes(`יוצע גם מינימום ${x.min}.`))):(says&&!claims),e.note)}
 /* פריט שאינו «לתקן ב-SAP» לא נכנס לקובץ — גם כשה-ROP שלו ירד */
 for(const i of ITEMS.filter(i=>E[i.pn]&&!E[i.pn].paramFix))
  ok(`${i.pn}: אינו «לתקן ב-SAP» (${E[i.pn].cat}) — ולכן אינו בקובץ`,!seen[i.pn]);

 /* 3 · ייצוא האקסל. XLS_REFORM (23.11): ROP ו-SS המוצעים ב«נתונים עיקריים»
    («נקודת הזמנה מוצעת», «מלאי ביטחון מוצע»), ביקוש בזמן האספקה ו-ssMin ב«פירוט מלא».
    אותם ערכים בדיוק — רק הגיליון ושם העמודה. */
 const X=await p.evaluate(()=>{setMode('catalog');window.__cap.length=0;doExport();return window.__cap.slice()});
 const tab=n=>{const s=X.length&&X[0].sheets.find(s=>s[0]===n);if(!s)return null;const t=s[1];
  const hi=t.findIndex(r=>r&&r.some(c=>/^מק[״"]ט/.test(String(c))));const h=t[hi]||[];
  return {t,h,col:k=>h.indexOf(k),ip:h.findIndex(c=>/מק״ט|מק"ט/.test(String(c)))}};
 const M=tab('נתונים עיקריים'),F=tab('פירוט מלא');
 ok('האקסל נכתב, עם «נתונים עיקריים» ו«פירוט מלא»',!!M&&!!F,X.length?X[0].sheets.map(s=>s[0]).join(' | '):'לא נכתב');
 if(M&&F){
  const needM=['נקודת הזמנה מוצעת','מלאי ביטחון מוצע'],needF=['ביקוש בזמן האספקה','רצפת ssMin מ-SAP','רצפת ssMin בתוקף'];
  ok('העמודות קיימות באקסל',M.ip>=0&&F.ip>=0&&needM.every(k=>M.col(k)>=0)&&needF.every(k=>F.col(k)>=0),
   needM.filter(k=>M.col(k)<0).concat(needF.filter(k=>F.col(k)<0)).join(', '));
  for(const i of ITEMS){const e=E[i.pn];const m=M.t.find(r=>r&&r[M.ip]===i.pn),f=F.t.find(r=>r&&r[F.ip]===i.pn);
   const rop=m&&m[M.col('נקודת הזמנה מוצעת')],ss=m&&m[M.col('מלאי ביטחון מוצע')],mn=f&&f[F.col('רצפת ssMin מ-SAP')],dl=f&&f[F.col('ביקוש בזמן האספקה')];
   /* STALE_FLOOR: «רצפת ssMin בתוקף» = 0 בפריט עם רצפה מיושנת, ו-ssMin מ-SAP כפי שהוא */
   const eff=f&&f[F.col('רצפת ssMin בתוקף')];
   ok(`${i.pn} באקסל: ROP ${e&&e.rop} · SS ${e&&e.ss} · ssMin ${i.ssMin} · בתוקף ${e&&e.ssMinEff} · ביקוש בזמן אספקה ${e&&e.dLT.toFixed(2)}`,
    !!m&&!!f&&rop===e.rop&&ss===e.ss&&mn===i.ssMin&&eff===e.ssMinEff&&(!i.expStale||eff===0)&&dl===+e.dLT.toFixed(2),
    m&&f?`${rop} · ${ss} · ${mn} · ${eff} · ${dl}`:'לא נמצא')}}
 ok('אין שגיאות JS',!errs.length,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(`\n${out.length-bad} עברו · ${bad} נכשלו`);
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
