/* ============ JAN_WINDOW + SLOW_NEW — על כמה חודשים מחלקים (אושר 1.1.2027) ============
   1 · JAN_WINDOW: «צר.השנה» שייכת לשנה של החודש הנוכחי. בדוח שמופק בינואר חודש הבסיס הוא
       דצמבר, והעמודה כבר של השנה החדשה — יש בדוח 24 חודשים מלאים, לא 36. אותו היסט בדעיכה,
       בהזמנה חד-פעמית של פריט PD ובשנים שבכרטיס.
   2 · SLOW_NEW: «מלאי איטי» של פריט חדש נמדד מהמכירה הראשונה, באותו כלל של המטריצה
       (בלי צריכה לפני החלון, 3 חודשים לפחות מאז, 3 חודשים עם צריכה).
   מה שלא זז: קצב 3 השנים והכיסוי לפיו, ה-ROP וה-SS המחושבים, ודוח של כל חודש אחר.
   כל הנתונים כאן מומצאים. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os');const X=require('xlsx');
const SD=__dirname;
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;
const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
const DIR=fs.mkdtempSync(path.join(os.tmpdir(),'slow-'));

/* ---------- הדוחות ---------- */
/* JN — מצבים של דוח ינואר. y = [השנה החדשה, השנה שנגמרה, השנה שלפניה] */
/* 16 יח׳ בחצי השנה האחרונה, 2 בינואר הקודם ו-6 בשנה שלפני: 24 יח׳ ב-24 חודשים.
   המלאי מכסה פחות משנה לפי חצי השנה האחרונה — אחרת הפריט הוא «עודף מלאי» עוד לפני «איטי» */
const M1=[4,3,3,2,2,2];
const JN={
 'JN-OK':{m:M1,y:[0,18,6],free:20,ss:1,rop:2},
 'JN-EDGE':{m:M1,y:[0,18,6],free:24,ss:1,rop:2},
 'JN-SLOW':{m:M1,y:[0,18,6],free:30,ss:1,rop:2},
 'JN-PD1':{m:[0,0,0,6],y:[0,6,0],mrp:'PD',free:0},
 'JN-PD2':{m:[0,0,0,6],y:[0,9,0],mrp:'PD',free:0},
 'JN-PD3':{m:[0,0,0,6],y:[0,6,2],mrp:'PD',free:0},
 'JN-DECAY':{m:[0,0,0,1],y:[0,3,60],free:2,ss:3,rop:8},
 'JN-CONTRA':{m:[0,0,0,1],y:[5,13,30],free:2,ss:3,rop:8}};
/* NW — פריטים חדשים, בדוח הסינתטי הרגיל */
const S5=[50,40,30,20,10];            /* 150 יח׳ ב-5 חודשים: 30 בחודש */
/* פריט חדש שנמכר יותר מ-3 יח׳ ומכסה 24 חודשים הוא כבר «עודף מלאי»; «איטי» נשאר רק ב-3 יח׳ בדיוק (NW-SLOW) */
const NW={
 'NW-FAST':{m:S5,y:[150,0,0],free:200,ss:5,rop:10},
 'NW-SLOW':{m:[1,1,1],y:[3,0,0],free:30},
 'NW-FEW':{m:[1,1,1],y:[3,0,0],free:20},
 'NW-OLD':{m:S5,y:[150,0,3],free:200,ss:5,rop:10},
 'NW-2M':{m:[50,40],y:[90,0,0],free:150,ss:5,rop:10},
 'NW-3M':{m:[50,40,30],y:[120,0,0],free:200,ss:5,rop:10},
 'NW-GAP':{m:[0,0,45,0,0,45,0,0,30],y:[120,0,0],free:170,ss:5,rop:10},
 'NW-CUR':{m:[1,1,1],cur:100,y:[103,0,0],free:200,ss:5,rop:10}};
const makeReport=(rows,name,jan)=>{const wb=X.readFile(path.join(SD,'zmrp-demo.xlsx'),{cellDates:true}),n=wb.SheetNames[0];
 const a=X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''}),hi=a.findIndex(r=>r.some(c=>String(c).trim()==='צר.חודש-1'));
 const h=a[hi].map(c=>String(c).trim()),ix=t=>h.indexOf(t),N=v=>+v||0;
 const tpl=a.slice(hi+1).find(r=>String(r[ix('תיאור')]).trim()==='פעיל'&&N(r[ix('צר.חודש-1')])>0).slice();
 if(jan){ /* אותו דוח כאילו הופק ב-5.1.2027: התאריכים 3 חודשים קדימה, וכל שנה זזה עמודה */
  const dc=["תאר' מכירה","תאר' כניסה"].map(ix).filter(i=>i>=0),mi=Array.from({length:11},(_,i)=>ix('צר.חודש-'+(i+1)));
  const fwd=v=>{if(v instanceof Date){const d=new Date(v);d.setMonth(d.getMonth()+3);return d}
   const t=String(v).match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})$/);if(!t)return v;const d=new Date(+t[3],+t[2]-1+3,+t[1]);
   return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`};
  for(let i=hi+1;i<a.length;i++){const r=a[i],w=mi.reduce((s,c)=>s+Math.max(0,N(r[c])),0);
   r[ix('צר.שנה-2')]=N(r[ix('צר.שנה-1')]);r[ix('צר.שנה-1')]=w+Math.round(w/11);r[ix('צר.השנה')]=N(r[ix('צר.החודש')]);for(const c of dc)r[c]=fwd(r[c])}
  for(let i=0;i<hi;i++)a[i]=a[i].map(c=>c instanceof Date||/\d{1,2}[.\/]\d{1,2}[.\/]\d{2,4}/.test(String(c))?'05.01.2027':c)}
 for(const pn in rows){const o=rows[pn],r=tpl.slice();for(let i=0;i<11;i++)r[ix('צר.חודש-'+(i+1))]=o.m[i]||0;
  const set={'סוג MRP':o.mrp||'ZM','סטטוס חומר':'01','תיאור':'פעיל','מק"ט מוביל':pn,'תיאור חומר':'פריט לדוגמה','תיאור חומר2':'SAMPLE ITEM','שם ספק':'ספק לדוגמה',
   'רמת שרות':80,'מלאי בטחון':o.ss||0,'נק.הז.מחדש':o.rop||0,'אספ.מתוכנ.':60,'זמ.עב.קבלת':0,'מל.בט.מינ.':0,'מחיר FOB':3,'מטבע FOB':'USD',
   'סה"כ מלאי':o.free,'מלאי פנוי':o.free,'מלאי מרלוג':o.free,'הז. רכש':0,'בהעברה':0,'אספקות פת.':0,'כמות בהז.פ':0,
   'צר.השנה':o.y[0],'צר.שנה-1':o.y[1],'צר.שנה-2':o.y[2],'צר.החודש':o.cur||0};
  for(const k in set)if(ix(k)>=0)r[ix(k)]=set[k];a.splice(hi+1,0,r)}
 const o=X.utils.book_new();X.utils.book_append_sheet(o,X.utils.aoa_to_sheet(a,{cellDates:true}),n);
 const f=path.join(DIR,name);X.writeFile(o,f);return f};

(async()=>{
 const fileJan=makeReport(JN,'jan.xlsx',true),fileNew=makeReport(NW,'new.xlsx',false);
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const errs=[];
 const open=async(file,now,q='?nobrief=1')=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));if(now)await p.clock.setFixedTime(now);
  await p.goto('file://'+path.join(SD,'..','index.html')+q);await p.setInputFiles('#f',file);
  await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length>0&&!LOADJOB,null,{timeout:180000});return p};
 /* שדות של פריט, וסיווג איטי מחושב מחדש לכל הדוח — מימוש נפרד מזה של הכלי */
 const read=p=>p.evaluate(()=>{const it={},bad=[];let slow=0,fresh=0;
  const yr=(ANCHOR.getMonth()+1)%12,win=24+yr;
  for(const r of ALL){
   it[r.pn]={cat:r.cat,slow:!!r.slow3y,age:r.ageTier,r3:r.rate3y,c3:r.cov3y,over:r.excessQty||0,why:(r.why||[]).map(w=>w[1]).join(' | '),act:(r.act||[]).join(' | '),one:!!r.oneMonth,
    dec:!!r.rateDecay,rr:r.rateRecent??null,sR:r.sugROP,sS:r.sugSS,list:sapMassUsable(r),file:sapMassFile(r),slowFile:sapSlowUsable(r)};
   if(!r.has3y)continue;
   const m=r.months.map(v=>Math.max(0,+v||0)),sold=m.reduce((a,v)=>a+v,0),before=r.cons3y-r.months.reduce((a,v)=>a+(+v||0),0)-(+r.curMonth||0);
   let since=0;m.forEach((v,i)=>{if(v>0)since=i+1});const act=m.filter(v=>v>0).length,isNew=before<.5&&since>=3&&act>=3;
   const rate=Math.max(r.cons3y/win,isNew?sold/since:0),st=r.free>0?r.free:Math.max(0,r.stock||0);
   const want=!(r.cons3y===0&&sold===0)&&rate>0&&st/rate>24;
   if(want)slow++;if(isNew)fresh++;if(want!==!!r.slow3y)bad.push(r.pn)}
  return {base:`${BASE.m}/${BASE.y} ${BASE.src}`,n:ALL.length,it,slow,fresh,bad}});

 /* ========== 1 · דוח של ינואר ========== */
 const p=await open(fileJan,new Date(2027,0,5,10)),J=await read(p),j=J.it;
 ok('הדוח מזוהה כדוח של ינואר: חודש הבסיס דצמבר 2026, מהנתונים',J.base==='12/2026 data',J.base);
 ok('24 יח׳ בשנתיים = 1 בחודש (לא 0.67)',Math.abs(j['JN-OK'].r3-1)<1e-9,j['JN-OK'].r3);
 ok('20 במלאי = 20 חודשי כיסוי → לא «מלאי איטי»',!j['JN-OK'].slow&&j['JN-OK'].cat!=='מלאי איטי'&&j['JN-OK'].age==='active',`${j['JN-OK'].cat} · כיסוי ${j['JN-OK'].c3}`);
 ok('בדיוק 24 חודשי כיסוי — עדיין לא איטי',!j['JN-EDGE'].slow,j['JN-EDGE'].c3);
 ok('30 חודשי כיסוי — איטי, ומעל 24 חודשים יש 6 יח׳ (לא 14)',j['JN-SLOW'].cat==='מלאי איטי'&&j['JN-SLOW'].over===6,`${j['JN-SLOW'].cat} · ${j['JN-SLOW'].over}`);
 ok('כל פריטי הדוח: «איטי» זהה לחישוב נפרד על 24 חודשים',J.bad.length===0&&J.slow>20,`${J.slow} איטיים מתוך ${J.n} · שונים ${J.bad.length} ${J.bad.slice(0,4)}`);
 ok('PD שכל הצריכה שלו מחודש אחד — מסומן «הזמנה חד-פעמית» גם בינואר',j['JN-PD1'].one===true,j['JN-PD1'].one);
 ok('PD שנמכר גם בינואר הקודם (מחוץ לחלון), או בשנה שלפניה — לא חד-פעמי',!j['JN-PD2'].one&&!j['JN-PD3'].one,`${j['JN-PD2'].one} · ${j['JN-PD3'].one}`);
 /* דעיכה: 2 מתוך 3 היחידות של השנה שנגמרה נמכרו בינואר שלה, שמחוץ לחלון — חודש אחד, ואחריו 11 חודשי החלון */
 {const seq=[2,0,0,0,0,0,0,0,1,0,0,0],a=1-Math.pow(.5,1/4);let L=seq[0];for(const v of seq)L=(1-a)*L+a*v;
  ok('הקצב העדכני בינואר: מחוץ לחלון יש חודש אחד, ינואר הקודם',j['JN-DECAY'].dec&&j['JN-DECAY'].rr!=null&&Math.abs(j['JN-DECAY'].rr-L)<1e-9,`${j['JN-DECAY'].rr} · צפוי ${L.toFixed(4)}`)}
 ok('«צר.השנה» בלי מכירה בחודש הנוכחי סותרת את עצמה — לא קובעים דעיכה',!j['JN-CONTRA'].dec,j['JN-CONTRA'].dec);
 {const t=await p.evaluate(()=>{const r=ALL.find(x=>x.pn==='JN-OK');return [tpYearsTxt(r),(a=>{const s=ANCHOR;ANCHOR=new Date(2026,10,1);try{return tpYearsTxt(r)}finally{ANCHOR=s}})()]});
  ok('השנים בכרטיס: בדוח של ינואר העמודה הראשונה היא 2027',/2027 — 0 · 2026 — 18 · 2025 — 6/.test(t[0]),t[0]);
  ok('ובדוח של דצמבר (בסיס נובמבר) היא 2026, כמו קודם',/2026 — 0 · 2025 — 18 · 2024 — 6/.test(t[1]),t[1])}
 /* חלון 3 השנים בכל חודש בסיס: רק דצמבר השתנה */
 {const w=await p.evaluate(()=>{const s=ANCHOR,row=ALL_RAW.rows.find(r=>CLEAN(r[mapCols(ALL_RAW.hdr).pn])==='JN-OK'),o=[];
   try{for(let k=0;k<12;k++){ANCHOR=new Date(2026,k,1);o.push(Math.round(24/build([row],ALL_RAW.hdr)[0].rate3y))}}finally{ANCHOR=s}return o});
  ok('מספר החודשים בחלון לפי חודש הבסיס: ינואר 25 … נובמבר 35, ודצמבר 24',w.join()==='25,26,27,28,29,30,31,32,33,34,35,24',w.join())}
 await p.close();

 /* ========== 2 · פריט חדש ========== */
 const q=await open(fileNew),K=await read(q),w=K.it;
 const win=await q.evaluate(()=>24+(ANCHOR.getMonth()+1)%12);
 ok('פריט חדש, 30 בחודש ו-200 במלאי: לא «מלאי איטי»',!w['NW-FAST'].slow&&w['NW-FAST'].cat!=='מלאי איטי'&&w['NW-FAST'].age==='active',w['NW-FAST'].cat);
 ok('קצב 3 השנים והכיסוי לפיו — אותם מספרים כמו קודם',Math.abs(w['NW-FAST'].r3-150/win)<1e-9&&Math.abs(w['NW-FAST'].c3-200/(150/win))<1e-9,`${w['NW-FAST'].r3.toFixed(2)} · ${w['NW-FAST'].c3.toFixed(1)}`);
 ok('הוא נכנס לרשימת העדכון ולקובץ ה-SAP, ולא לקובץ המלאי האיטי',w['NW-FAST'].list&&w['NW-FAST'].file&&!w['NW-FAST'].slowFile,JSON.stringify([w['NW-FAST'].list,w['NW-FAST'].file,w['NW-FAST'].slowFile]));
 ok('יחידה בחודש ו-30 במלאי = 30 חודשים מהמכירה הראשונה → איטי, ומעל 24 חודשים יש 6 יח׳',w['NW-SLOW'].cat==='מלאי איטי'&&w['NW-SLOW'].over===6,`${w['NW-SLOW'].cat} · ${w['NW-SLOW'].over}`);
 ok('הנימוק אומר את החלון שלפיו נקבע: 3 יח׳ ב-3 חודשים, כיסוי 30',/3 יח׳ בלבד ב-3 החודשים מהמכירה הראשונה · כיסוי 30 חודשים/.test(w['NW-SLOW'].why)&&!/3 שנים/.test(w['NW-SLOW'].why+w['NW-SLOW'].act),w['NW-SLOW'].why.slice(0,120));
 ok('אותו פריט עם 20 במלאי — 20 חודשים, לא איטי',!w['NW-FEW'].slow&&w['NW-FEW'].cat!=='מלאי איטי',w['NW-FEW'].cat);
 ok('נמכר גם לפני החלון — לא פריט חדש, ונשאר איטי',w['NW-OLD'].cat==='מלאי איטי'&&/ב-3 שנים/.test(w['NW-OLD'].why),w['NW-OLD'].cat);
 ok('שני חודשי צריכה בלבד — עוד אין על מה למדוד, ונשאר כמו קודם',w['NW-2M'].cat==='מלאי איטי',w['NW-2M'].cat);
 ok('שלושה חודשים — מספיק',!w['NW-3M'].slow&&w['NW-3M'].cat!=='מלאי איטי',w['NW-3M'].cat);
 ok('חודשים ריקים אחרי המכירה הראשונה נספרים: 120 יח׳ ב-9 חודשים, 170 במלאי = 13 חודשים',!w['NW-GAP'].slow&&w['NW-GAP'].cat!=='מלאי איטי',w['NW-GAP'].cat);
 ok('כשהחודש הנוכחי גדול מכל השאר — נשאר הקצב הגבוה מהשניים',w['NW-CUR'].slow&&w['NW-CUR'].cat==='מלאי איטי'&&/ב-3 שנים/.test(w['NW-CUR'].why),w['NW-CUR'].why.slice(0,90));
 ok('כל פריטי הדוח: «איטי» זהה לחישוב נפרד',K.bad.length===0&&K.slow>20&&K.fresh>=5,`${K.slow} איטיים · ${K.fresh} חדשים · שונים ${K.bad.length} ${K.bad.slice(0,4)}`);
 /* בלי עמודת שנה אי אפשר לדעת אם הפריט חדש, ואין קצב 3 שנים: כמו קודם */
 {const r=await q.evaluate(()=>{const h=ALL_RAW.hdr.slice(),m=mapCols(h);h[m.y2]='עמודה אחרת';const row=ALL_RAW.rows.find(x=>CLEAN(x[m.pn])==='NW-SLOW'),x=build([row],h)[0];return [x.has3y,x.slow3y,x.cov3y]});
  ok('בלי אחת מעמודות השנים — אין סיווג איטי, כמו קודם',r[0]===false&&r[1]===false&&r[2]===null,JSON.stringify(r))}
 ok('אין שגיאות JS',!errs.length,errs[0]);
 await b.close();fs.rmSync(DIR,{recursive:true,force:true});
 console.log(out.join('\n'));console.log(`\n${out.length-bad}/${out.length}`);process.exit(bad?1:0)})().catch(e=>{console.log(out.join('\n'));console.error(e);process.exit(1)});
