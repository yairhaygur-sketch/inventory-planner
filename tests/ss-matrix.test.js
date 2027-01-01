/* ============ SS_FREQ — מלאי ביטחון לפי תדירות, וחודשי ביטחון ידניים (אושר 1.1.2027) ============
   1 · כמה חודשים הפריט נצרך מתוך 11 קובע כמה חודשי צריכה מחזיקים: 11→3 · 10→2.75 · 9→2.5 ·
       8→2.25 · 7→2 · 6→1.75. 5 ומטה — בלי המטריצה, כמו קודם.
   2 · הממוצע: הגבוה מבין 6 החודשים האחרונים ו-3 האחרונים, בלי לחתוך חודש גבוה.
   3 · לעולם לא פחות ממה שהחישוב הרגיל נותן.
   4 · פריט חדש נמדד מהמכירה הראשונה.
   5 · חודשים שנרשמו ידנית גוברים על הכול.
   ROP = ממוצע × זמן אספקה + מלאי הביטחון. כל הנתונים כאן מומצאים. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os');const X=require('xlsx');
const SD=__dirname;
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;
const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
/* הדוח הסינתטי ועוד שורות מומצאות: כל פריט MX הוא מצב אחד */
const rep=n=>Array(11).fill(n);
const MXROWS={
 'MX-STEADY':{m:rep(100),ss:120,rop:500,free:420,po:200},
 'MX-FOLLOW':{m:rep(100),ss:120,rop:500,free:150,po:900},
 'MX-RISE':{m:[140,140,140,100,100,100,100,100,100,100,100],ss:120,rop:500,min:10,free:0,stock:0,po:900,cust:40},
 'MX-EXCESS':{m:rep(10),ss:5,rop:20,free:900},
 'MX-CLOCK':{m:[16,14,15,10,10,10,9,10,10,10,10],ss:5,rop:20,free:160},
 'MX-OLD':{m:[0,0,0,0,0,0,0,1,0,1,1],ss:2,rop:5,free:60,y:[3,30,30]},
 'MX-ZERO':{m:[0,1,0,0,0,0,0,1,0,0,0],ss:1,rop:5,free:60,y:[2,2,2]},
 'MX-DROP':{m:[10,12,8,10,10,20,30,30,30,30,30],ss:5,rop:20,free:90},
 'MX-THIN':{m:rep(100),ss:290,rop:690,free:800},
 'MX-RARE':{m:[0,4,0,0,2,0,0,0,3,0,0],ss:0,rop:2,free:30},
 'MX-NEW':{m:[20,20,0,20,20,0,0,0,0,0,0],ss:5,rop:60,free:90,before:0},
 'MX-WILD':{m:[300,0,10,0,200,10,0,5,0,250,5],ss:50,rop:300,free:700},
 'MX-FALL':{m:[40,38,36,38,40,60,100,100,100,100,100],ss:20,rop:100,free:900},
 'MX-PD':{m:rep(100),mrp:'PD',ss:0,rop:0,free:50},
 'MX-NOLT':{m:rep(100),lt:0,ss:10,rop:20,free:420},
 'MX-04':{m:rep(100),st:'04',ss:10,rop:20,free:420}};
const makeReport=()=>{const wb=X.readFile(path.join(SD,'zmrp-demo.xlsx'),{cellDates:true}),n=wb.SheetNames[0];
 const a=X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''}),hi=a.findIndex(r=>r.some(c=>String(c).trim()==='צר.חודש-1'));
 const h=a[hi].map(c=>String(c).trim()),ix=t=>h.indexOf(t);
 const tpl=a.slice(hi+1).find(r=>String(r[ix('תיאור')]).trim()==='פעיל'&&+r[ix('צר.חודש-1')]>0);
 for(const pn in MXROWS){const o=MXROWS[pn],r=tpl.slice(),t=o.m.reduce((x,y)=>x+y,0);o.m.forEach((v,i)=>r[ix('צר.חודש-'+(i+1))]=v);
  const set={'סוג MRP':o.mrp||'ZM','סטטוס חומר':o.st||'01','תיאור':'פעיל','מק"ט מוביל':pn,'תיאור חומר':'פריט לדוגמה','תיאור חומר2':'SAMPLE ITEM','שם ספק':'ספק לדוגמה',
   'רמת שרות':80,'מלאי בטחון':o.ss,'נק.הז.מחדש':o.rop,'אספ.מתוכנ.':o.lt==null?120:o.lt,'זמ.עב.קבלת':0,'מל.בט.מינ.':o.min||0,'מחיר FOB':3,'מטבע FOB':'USD',
   'סה"כ מלאי':o.stock==null?o.free:o.stock,'מלאי פנוי':o.free,'מלאי מרלוג':o.stock==null?o.free:o.stock,'הז. רכש':o.po||0,'בהעברה':0,'אספקות פת.':0,'כמות בהז.פ':o.cust||0,
   'צר.השנה':o.y?o.y[0]:t,'צר.שנה-1':o.y?o.y[1]:o.before===0?0:t,'צר.שנה-2':o.y?o.y[2]:o.before===0?0:t,'צר.החודש':0};
  for(const k in set)if(ix(k)>=0)r[ix(k)]=set[k];a.splice(hi+1,0,r)}
 const o=X.utils.book_new();X.utils.book_append_sheet(o,X.utils.aoa_to_sheet(a,{cellDates:true}),n);
 const f=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'mx-')),'mx.xlsx');X.writeFile(o,f);return f};
(async()=>{
 const file=makeReport();
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const errs=[];
 const open=async(q='?nobrief=1')=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+path.join(SD,'..','index.html')+q);await p.setInputFiles('#f',file);
  await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length>0&&!LOADJOB,null,{timeout:180000});return p};
 const p=await open();

 /* ---------- המטריצה בחישוב ---------- */
 const A=await p.evaluate(()=>{
  const hdr=ALL_RAW.hdr,m=mapCols(hdr),tpl=ALL_RAW.rows[0],An=ANCHOR.getMonth()+1,sum=a=>a.reduce((x,y)=>x+y,0);
  const mk=(pn,o)=>{const r=tpl.slice();const set=(i,v)=>{if(i>=0)r[i]=v};const mm=Array.from({length:11},(_,k)=>o.m[k]||0);
   set(m.pn,pn);set(m.status,o.st||'01');set(m.statusTxt,'פעיל');set(m.mrp,o.mrp||'ZM');set(m.srv,80);
   set(m.ss,o.ss||0);set(m.rop,o.rop||0);set(m.ssMin,0);set(m.lt,o.lt==null?30:o.lt);set(m.ltAdd,0);
   set(m.price,100);set(m.currency,'USD');set(m.free,200);set(m.stock,200);set(m.po,0);
   if(m.openDel>=0)set(m.openDel,0);if(m.transfer>=0)set(m.transfer,0);if(m.cust>=0)set(m.cust,0);
   m.months.forEach((ix,k)=>set(ix,mm[k]));if(m.curMonth>=0)set(m.curMonth,o.cur||0);
   const inY=sum(mm.slice(0,Math.min(An,11))),prev=sum(mm.slice(Math.min(An,11)));
   const y=o.y||[inY+(o.cur||0),prev+(o.before==null?500:o.before),0];
   [m.y0,m.y1,m.y2].forEach((ix,k)=>set(ix,y[k]));return r};
  const one=(o,h)=>{const x=build([mk('MX-T',o)],h||hdr)[0];
   return {t:x.mxT??null,mm:x.mxM??null,a:x.mxA??null,o1:x.mxOldSS??null,o2:x.mxOldROP??null,ss:x.sugSS,rop:x.sugROP,stat:x.ssStat,low:x.lowFloor,src:x.ssSrc,rate:x.rate,dLT:x.dLT,ltM:x.ltM,
    rr:ropRate(x),ropT:x.sugROPT,ropU:x.sugROPU,sharp:!!x.sharpDrop,r3:!!x.rateFrom3y,ltBad:!!x.ltBad,rateW:x.rateW??null,d12:x.d12}};
  const c=(n,v)=>Array.from({length:11},(_,i)=>i<n?v:0);
  const hdrNo=hdr.slice();hdrNo[m.y2]='עמודה אחרת';
  const R={An,K:typeof MX_MON==='undefined'?null:MX_MON};
  for(const n of [11,10,9,8,7,6,5,4])R['c'+n]=one({m:c(n,100)});
  R.round=one({m:c(10,7)});
  R.peak=one({m:[10,10,10,10,10,100,10,10,10,10,10]});
  R.last3=one({m:[30,30,30,10,10,10,10,10,10,10,10]});
  R.neg=one({m:[100,100,-50,100,100,100,100,100,100,100,100]});
  R.flat4=one({m:c(11,100),lt:120});
  R.floor=one({m:c(6,100),lt:120});
  R.new5=one({m:c(5,20),before:0});
  R.newJan=one({m:c(5,20),y:[4,100,0],cur:4});
  R.newGap=one({m:[20,0,20,20,20],before:0});
  R.old5=one({m:c(5,20),before:50});
  R.new2=one({m:c(2,20),before:0});
  R.new5no3=one({m:c(5,20),before:0},hdrNo);
  R.sharp=one({m:[0,0,0,50,50,50,50,50,50,50,50]});
  R.rare=one({m:[1,0,0,1,0,0,1]});
  R.s04=one({m:c(11,100),st:'04'});
  R.pd=one({m:c(11,100),mrp:'PD'});
  R.nolt=one({m:c(11,100),lt:0,ss:7,rop:9});
  R.down=one({m:[60,60,60,100,100,100,100,100,100,100,100],lt:120});
  R.up=one({m:[140,140,140,100,100,100,100,100,100,100,100],lt:120});
  const mx=ALL.filter(x=>x.mxT!=null),ce=v=>Math.ceil(+v.toFixed(6));
  R.rep={n:mx.length,tiers:[...new Set(mx.map(x=>x.mxT))].sort((a,b)=>a-b).join(),
   low:mx.filter(x=>x.sugSSBase<x.mxOldSS||x.sugROPBase<x.mxOldROP).length,
   formula:mx.filter(x=>x.sugSSBase!==Math.max(x.mxOldSS,ce(x.mxM*x.mxA))||x.sugROPBase!==Math.max(x.mxOldROP,ce(x.mxA*x.ltM+x.sugSSBase))).length,
   order:ALL.filter(x=>x.sugSS>x.sugROP).length,
   out:mx.filter(x=>x.isOD||x.noStock||x.ltBad||x.rateFrom3y||x.sharpDrop||x.d12<=3).length,
   plain:ALL.filter(x=>x.mxT==null&&Object.keys(x).some(k=>/^mx/.test(k))).length};
  return R});
 const near=(a,c)=>Math.abs(a-c)<1e-9,sr=x=>x?`${x.ss}/${x.rop}`:'אין';
 ok('המדרגות שאושרו: 11→3 · 10→2.75 · 9→2.5 · 8→2.25 · 7→2 · 6→1.75',!!A.K&&JSON.stringify(A.K)===JSON.stringify({6:1.75,7:2,8:2.25,9:2.5,10:2.75,11:3}),A.K&&JSON.stringify(A.K));
 for(const [n,ss] of [[11,300],[10,275],[9,250],[8,225],[7,200],[6,175]])
  ok(`נצרך ב-${n} מתוך 11, 100 בחודש, אספקה של חודש: מלאי ביטחון ${ss}, נקודת הזמנה ${100+ss}`,A['c'+n].t===n&&A['c'+n].ss===ss&&A['c'+n].rop===100+ss&&A['c'+n].src==='freq',sr(A['c'+n]));
 for(const n of [5,4])ok(`נצרך ב-${n} מתוך 11: כמו קודם, בלי המטריצה`,A['c'+n].t===null&&A['c'+n].ss===Math.max(A['c'+n].stat,A['c'+n].low)&&A['c'+n].rop===Math.max(A['c'+n].ss,Math.ceil(A['c'+n].dLT+A['c'+n].ss))&&A['c'+n].src!=='freq',sr(A['c'+n]));
 ok('עיגול כלפי מעלה: 7 בחודש × 2.75 = 19.25 → 20',A.round.ss===20&&A.round.rop===27,sr(A.round));
 ok('חודש גבוה אינו נחתך: הממוצע של 6 החודשים הוא 25, אף שהקצב המנוקה נמוך ממנו',near(A.peak.a,25)&&A.peak.rate<15&&A.peak.ss===75,`ממוצע ${A.peak.a} · קצב ${A.peak.rate.toFixed(2)} · ${sr(A.peak)}`);
 ok('3 החודשים האחרונים גבוהים יותר: הם הממוצע',near(A.last3.a,30)&&A.last3.ss===90&&A.last3.rop===120,sr(A.last3));
 ok('חודש של החזרות (מינוס) הוא חודש בלי צריכה',A.neg.t===10&&near(A.neg.a,500/6)&&A.neg.ss===230,`מדרגה ${A.neg.t} · ${sr(A.neg)}`);
 ok('נקודת ההזמנה = ממוצע × זמן אספקה + מלאי הביטחון (100 × 4 + 300)',A.flat4.ss===300&&A.flat4.rop===700&&near(A.flat4.dLT,400)&&near(A.flat4.rr,100),sr(A.flat4));
 ok('לעולם לא פחות מהחישוב הרגיל, והמקור נשאר החישוב הרגיל',A.floor.t===6&&A.floor.o1>175&&A.floor.ss===A.floor.o1&&A.floor.rop===Math.max(A.floor.o2,400+A.floor.ss)&&A.floor.src==='stat',`${sr(A.floor)} · רגיל ${A.floor.o1}/${A.floor.o2}`);
 ok('פריט חדש, נצרך בכל 5 החודשים מאז המכירה הראשונה: 3 חודשים',A.new5.t===11&&near(A.new5.a,20)&&A.new5.ss===60&&A.new5.rop===80,sr(A.new5));
 ok('פריט חדש בדוח של ינואר (הצריכה יושבת בעמודת השנה הקודמת): אותו דבר',A.newJan.t===11&&A.newJan.ss===60,sr(A.newJan));
 ok('פריט חדש עם חודש ריק: 4 מתוך 5 → מדרגה 9',A.newGap.t===9&&near(A.newGap.a,16)&&A.newGap.ss===40,`מדרגה ${A.newGap.t} · ${sr(A.newGap)}`);
 ok('אותה צריכה, אבל הפריט נמכר גם לפני כן: אינו חדש, כמו קודם',A.old5.t===null,sr(A.old5));
 ok('פריט חדש עם חודשיים בלבד: מעט מדי, כמו קודם',A.new2.t===null,sr(A.new2));
 ok('בלי שלוש עמודות השנים אי אפשר לדעת שהפריט חדש: כמו קודם',A.new5no3.t===null);
 ok('ירידה חדה: כמו קודם',A.sharp.sharp&&A.sharp.t===null);
 ok('3 יחידות או פחות בשנה: כמו קודם',A.rare.d12<=3&&A.rare.t===null);
 ok('סטטוס 04 ופריט PD: בלי מטריצה ובלי המלצה',A.s04.t===null&&A.s04.ss===0&&A.s04.rop===0&&A.pd.t===null&&A.pd.ss===0&&A.pd.rop===0,`${sr(A.s04)} · ${sr(A.pd)}`);
 ok('בלי זמן אספקה: בלי מטריצה, הערכים של SAP נשארים',A.nolt.ltBad&&A.nolt.t===null&&A.nolt.ss===7&&A.nolt.rop===9,sr(A.nolt));
 ok('«אם הירידה תימשך» נגזר מאותו ממוצע, ולא מעל ההמלצה',A.down.t===11&&A.down.ropT<A.down.rop&&A.down.ropT>=A.down.ss,`${A.down.ropT} מול ${A.down.rop}`);
 ok('«אם העלייה תימשך» נגזר מאותו ממוצע, ולא מתחת להמלצה',A.up.t===11&&A.up.ropU>A.up.rop,`${A.up.ropU} מול ${A.up.rop}`);
 ok('בדוח: כל פריט במטריצה לפי הנוסחה, ולא פחות מהחישוב הרגיל',A.rep.n>0&&A.rep.formula===0&&A.rep.low===0,`${A.rep.n} פריטים · מדרגות ${A.rep.tiers}`);
 ok('בדוח: מלאי הביטחון המוצע לעולם אינו מעל נקודת ההזמנה',A.rep.order===0);
 ok('בדוח: אין במטריצה PD, 04/14, בלי זמן אספקה, ירידה חדה או 3 יחידות',A.rep.out===0);
 ok('פריט מחוץ למטריצה אינו מקבל שום שדה חדש',A.rep.plain===0);

 /* ---------- חודשי ביטחון ידניים ---------- */
 /* השמירה בדפדפן נעשית תחת נעילה, רגע אחרי הרישום */
 const M=await p.evaluate(async()=>{const g=pn=>ALL.find(x=>x.pn===pn),R={};if(typeof setSsMon!=='function')return null;
  const disk=()=>JSON.parse(localStorage.getItem('planner_ssmon_v1')||'{}'),until=async f=>{for(let i=0;i<100&&!f();i++)await new Promise(r=>setTimeout(r,20));return !!f()};
  const F=['sugSS','sugROP','sugSSBase','sugROPBase','ssSrc','ssSrcBase','ssMinEff','ssMinEffBase','lowFloor','lowFloorBase','dLT','rateROP','rateW','rateDecay','rateRecent','rop3yCalc','ss3yCalc','sugROPT','sugROPU','rateT','rateU',
   'mxT','mxM','mxA','mxOldSS','mxOldROP','mxMan','staleFloor','ssStatOnly','cat','paramFix','thinGap','sev'];
  const snap=x=>JSON.stringify(F.map(f=>f in x?[f,x[f]]:f)),pick=x=>({ss:x.sugSS,rop:x.sugROP,man:x.mxMan??null,src:x.ssSrc,cat:x.cat,fix:!!x.paramFix,thin:!!x.thinGap&&x.cat==='הפרש קטן מכדי לתקן',held:!!x.holdRaw,a:x.mxA??null,sap:[x.ss,x.rop],file:sapMassUsable(x)||sapSlowUsable(x)||sapTierUsable(x)});
  const s=g('MX-STEADY'),b0=snap(s);R.auto=pick(s);
  R.ret=setSsMon(s,1);R.one=pick(s);setSsMon(s,0);R.zero=pick(s);setSsMon(s,2.6);R.q=pick(s);setSsMon(s,40);R.cap=pick(s);
  setSsMon(s,1);await until(()=>(disk()['MX-STEADY']||{}).m===1);R.stored=disk();R.inState=STATE_KEYS.includes('planner_ssmon_v1')&&!!stateBlob().keys.planner_ssmon_v1;
  const raw=ALL_RAW.rows.find(r=>CLEAN(r[mapCols(ALL_RAW.hdr).pn])==='MX-STEADY');const keep=DIAG,kr=Object.assign({},ROWS);R.rebuilt=pick(build([raw],ALL_RAW.hdr)[0]);DIAG=keep;Object.assign(ROWS,kr);
  setSsMon(s,null);R.back=snap(s)===b0;R.gone=await until(()=>!disk()['MX-STEADY']);
  const r=g('MX-RARE'),r0=snap(r);R.rare0=pick(r);setSsMon(r,3);R.rare=pick(r);R.rareAvg=Math.max(r.months.slice(0,6).reduce((a,v)=>a+v,0)/6,r.months.slice(0,3).reduce((a,v)=>a+v,0)/3);setSsMon(r,null);R.rareBack=snap(r)===r0;
  const t=g('MX-THIN');R.thin0=pick(t);setSsMon(t,3);R.thin=pick(t);setSsMon(t,null);
  const e=g('MX-EXCESS');R.ex0=pick(e);setSsMon(e,3);R.ex=pick(e);setSsMon(e,null);R.ex1=pick(e);
  R.no=['MX-PD','MX-NOLT','MX-04'].map(k=>{const x=g(k),q=snap(x),v=setSsMon(x,2);return v===false&&snap(x)===q});
  await until(()=>!Object.keys(disk()).length);R.noStore=disk();
  return R});
 ok('אפשר לקבוע חודשי ביטחון לפריט',!!M);
 if(M){
  ok('בלי רישום ידני: 300 / 700 לפי המדרגה',M.auto.ss===300&&M.auto.rop===700&&M.auto.man===null,`${M.auto.ss}/${M.auto.rop}`);
  ok('חודש אחד ידני גובר גם כלפי מטה: 100 / 500',M.ret!==false&&M.one.ss===100&&M.one.rop===500&&M.one.man===1&&M.one.src==='man',`${M.one.ss}/${M.one.rop}`);
  ok('0 חודשים: בלי מלאי ביטחון, נקודת ההזמנה מכסה את זמן האספקה',M.zero.ss===0&&M.zero.rop===400&&M.zero.man===0,`${M.zero.ss}/${M.zero.rop}`);
  ok('ערך שאינו ברבע חודש מתעגל לרבע הקרוב, והתקרה היא 12',M.q.man===2.5&&M.q.ss===250&&M.cap.man===12&&M.cap.ss===1200,`${M.q.man} · ${M.cap.man}`);
  ok('הרישום נשמר לפי המק״ט, ונכלל בגיבוי',!!M.stored['MX-STEADY']&&M.stored['MX-STEADY'].m===1&&M.inState,JSON.stringify(Object.keys(M.stored)));
  ok('דוח חדש: הרישום הידני ממשיך לחול',M.rebuilt.man===1&&M.rebuilt.ss===100&&M.rebuilt.rop===500,`${M.rebuilt.ss}/${M.rebuilt.rop}`);
  ok('ביטול הרישום מחזיר את הפריט בדיוק למצב האוטומטי',M.back&&M.gone);
  ok('גם פריט נדיר מקבל חודשים ידניים, וחוזר כמו שהיה',M.rare.man===3&&M.rare.ss===Math.ceil(+(3*M.rareAvg).toFixed(6))&&M.rare.src==='man'&&M.rareBack,`${M.rare0.ss}/${M.rare0.rop} → ${M.rare.ss}/${M.rare.rop}`);
  ok('הפרש קטן: באוטומטי לא נכנס לקובץ, וברישום ידני כן',M.thin0.thin&&!M.thin0.file&&!M.thin.thin&&M.thin.file,`${M.thin0.cat} → ${M.thin.cat}`);
  ok('עודף של יותר משנה: האוטומטי מושהה, והידני לא',M.ex0.held&&!M.ex.held&&M.ex.ss===30&&M.ex.rop===70&&M.ex1.held,`${M.ex0.cat} · ${M.ex.ss}/${M.ex.rop}`);
  ok('PD, סטטוס 04 ופריט בלי זמן אספקה: אין רישום ידני',M.no.every(Boolean)&&!Object.keys(M.noStore).length,M.no.join());
  /* שתי לשוניות על אותו דוח */
  const p2=await open(),val=q=>q.evaluate(()=>{const x=ALL.find(r=>r.pn==='MX-STEADY');return [x.sugSS,x.sugROP,x.mxMan??''].join('/')});
  await p2.evaluate(()=>setSsMon(ALL.find(r=>r.pn==='MX-STEADY'),2));
  const sync=await p.waitForFunction(()=>ALL.find(r=>r.pn==='MX-STEADY').mxMan===2,null,{timeout:5000}).then(()=>true,()=>false);
  ok('רישום בלשונית אחת מגיע גם ללשונית השנייה',sync,`${await val(p)} מול ${await val(p2)}`);
  await p2.close();const p3=await open();
  ok('פתיחה מחדש של הכלי: הרישום עדיין חל',await val(p3)==='200/600/2',await val(p3));
  await p3.evaluate(()=>setSsMon(ALL.find(r=>r.pn==='MX-STEADY'),null));
  await p.waitForFunction(()=>ALL.find(r=>r.pn==='MX-STEADY').mxMan==null,null,{timeout:5000}).catch(()=>{});
  ok('וגם הביטול מגיע לשתיהן',await val(p)==='300/700/'&&await val(p3)==='300/700/',await val(p));await p3.close();
 }

 /* ---------- השורה בכרטיס הפריט: הכלי המלא ---------- */
 const line=async(q,root)=>q.evaluate(root=>{const d=document.querySelector(root),l=d&&d.querySelector('.mxl');if(!l)return null;
  const i=l.querySelector('input'),b=l.querySelector('button');return {t:l.textContent.replace(/\s+/g,' ').trim(),v:i?i.value:null,ph:i?i.placeholder:null,lab:i&&i.labels&&i.labels[0]?i.labels[0].textContent.trim():'',btn:b?b.textContent.trim():'',foc:!!i&&document.activeElement===i}},root);
 const show=(q,pn)=>q.evaluate(pn=>detail(ALL.find(x=>x.pn===pn)),pn),nums=(q,pn)=>q.evaluate(pn=>{const x=ALL.find(r=>r.pn===pn);return [x.sugSS,x.sugROP,x.mxMan??''].join('/')},pn);
 const C={};for(const k of ['STEADY','RARE','NEW','WILD','PD','NOLT','04']){await show(p,'MX-'+k);C[k]=await line(p,'#detail')}
 ok('בכרטיס: נצרך ב-11 מתוך 11 חודשים, חודשי ביטחון 3',!!C.STEADY&&C.STEADY.t.includes('נצרך ב-11 מתוך 11 חודשים')&&C.STEADY.v==='3'&&C.STEADY.lab.includes('חודשי ביטחון'),C.STEADY&&C.STEADY.t);
 ok('בכרטיס: פריט חדש נספר מהמכירה הראשונה',!!C.NEW&&C.NEW.t.includes('נצרך ב-4 מתוך 5 חודשים (פריט חדש)')&&C.NEW.v==='2.5',C.NEW&&C.NEW.t);
 ok('בכרטיס: פריט נדיר — השדה ריק, ולפי החישוב הרגיל',!!C.RARE&&C.RARE.v===''&&C.RARE.t.includes('נצרך ב-3 מתוך 11 חודשים')&&C.RARE.t.includes('לפי החישוב הרגיל'),C.RARE&&C.RARE.t);
 ok('בכרטיס: כשהחישוב הרגיל גבוה מהמדרגה, זה נאמר',!!C.WILD&&C.WILD.v!==''&&/החישוב הרגיל גבוה יותר/.test(C.WILD.t),C.WILD&&C.WILD.t);
 ok('PD, סטטוס 04 ובלי זמן אספקה: אין שורה בכרטיס',!!C.STEADY&&C.PD===null&&C.NOLT===null&&C['04']===null);
 if(C.STEADY){
  const box='#detail .mxl input';
  await show(p,'MX-STEADY');await p.fill(box,'1');await p.press(box,'Enter');await p.waitForTimeout(80);
  const c1=await line(p,'#detail'),n1=await nums(p,'MX-STEADY');
  ok('רישום 1 ו-Enter: הכרטיס מתעדכן ל-100 / 500, והמיקוד נשאר בשדה',n1==='100/500/1'&&c1.v==='1'&&c1.foc&&/נרשם ידנית/.test(c1.t),`${n1} · ${c1.t}`);
  ok('אחרי רישום ידני יש חזרה לאוטומטי, עם מספר החודשים שלו',c1.btn==='חזרה לאוטומטי (3)',c1.btn);
  await p.fill(box,'2,5');await p.press(box,'Enter');await p.waitForTimeout(80);
  ok('אפשר לרשום גם עם פסיק: 2,5',await nums(p,'MX-STEADY')==='250/650/2.5',await nums(p,'MX-STEADY'));
  await p.fill(box,'300');await p.press(box,'Enter');await p.waitForTimeout(80);const big=[await nums(p,'MX-STEADY'),(await line(p,'#detail')).v];
  await p.fill(box,'אבג');await p.press(box,'Enter');await p.waitForTimeout(80);const txt=[await nums(p,'MX-STEADY'),(await line(p,'#detail')).v];
  ok('מספר מעל 12, או טקסט: לא נרשם, והשדה חוזר לקודם',big.join()==='250/650/2.5,2.5'&&txt.join()==='250/650/2.5,2.5',big.join(' · ')+' | '+txt.join(' · '));
  await p.click('#detail .mxl button');await p.waitForTimeout(80);const c0=await line(p,'#detail');
  ok('חזרה לאוטומטי: 300 / 700',await nums(p,'MX-STEADY')==='300/700/'&&c0.v==='3'&&c0.btn==='',c0.t);
  await p.fill(box,'2');await p.press(box,'Enter');await p.waitForTimeout(80);await p.fill(box,'');await p.press(box,'Enter');await p.waitForTimeout(80);
  ok('מחיקת המספר מחזירה לאוטומטי',await nums(p,'MX-STEADY')==='300/700/',await nums(p,'MX-STEADY'));
  /* כתיבה ואז לחיצה ישר על כפתור: גם הרישום וגם הלחיצה */
  await p.fill(box,'2');await p.click('#detail [data-dmark]');await p.waitForTimeout(150);
  const both=await p.evaluate(()=>{const x=ALL.find(r=>r.pn==='MX-STEADY');return {m:x.mxMan??null,done:!!(x.mark&&x.mark.t==='handled')}});
  ok('כתיבה ואז לחיצה ישר על «סמן כטופל»: שתי הפעולות נקלטות',both.m===2&&both.done,JSON.stringify(both));
  await p.evaluate(()=>{const x=ALL.find(r=>r.pn==='MX-STEADY');setMark(x,'','');setSsMon(x,null)});
  /* השורה הגדולה: קודם הערך היום, ואחריו המוצע — מימין לשמאל */
  await p.evaluate(()=>{const x=ALL.find(r=>r.pn==='MX-STEADY');detail(x)});
  const arr=await p.evaluate(()=>{const q=document.querySelector('#detail .dcq'),b=[...q.querySelectorAll('bdi')].map(x=>({t:x.textContent,x:x.getBoundingClientRect().left}));return {t:q.textContent,b}});
  ok('בשורה הגדולה הערך היום מימין והמוצע משמאל',arr.t.startsWith('ROP 500 ← 700')&&arr.b.length===2&&arr.b[0].t==='ROP 500'&&arr.b[1].t==='700'&&arr.b[0].x>arr.b[1].x,JSON.stringify(arr));
 }

 /* ---------- «מאחורי החישוב» ---------- */
 const why=(q,pn)=>q.evaluate(pn=>{explain(ALL.find(x=>x.pn===pn));const t=document.getElementById('mbody').innerText.replace(/\s+/g,' ');document.getElementById('modalwrap').classList.remove('open');return t},pn);
 const e0=await why(p,'MX-STEADY'),eR=await why(p,'MX-RARE');
 ok('מאחורי החישוב: שורת חודשי הביטחון, והסכום הסופי',/④ חודשי ביטחון לפי תדירות/.test(e0)&&e0.includes('3 × 100 = 300')&&/SS סופי = max\( ① , ② , ③ , ④ \)/.test(e0)&&e0.includes('⌈400 + 300⌉ = 700'),(e0.match(/④.{0,70}/)||[''])[0]);
 ok('מאחורי החישוב: פריט נדיר — ההסבר כמו קודם',!/④/.test(eR)&&/SS סופי = max\( ① , ② , ③ \)/.test(eR));
 /* המינימום שב-SAP אינו קובע בפריט עם צריכה. בפריט של המטריצה לא כתוב שמלאי הביטחון «סטטיסטי»; בשאר — כמו קודם */
 const few=await p.evaluate(()=>(ALL.find(r=>r.ssStatOnly&&r.ssMin>0&&r.mxA==null)||{}).pn),eF=await why(p,'MX-RISE'),eO=few?await why(p,few):'',floor=t=>(/② רצפת ssMin מ-SAP (.*?) ③/.exec(t)||[])[1]||'';
 ok('מאחורי החישוב: «רצפה מ-SAP אינה קובעת» — בפריט של המטריצה בלי «סטטיסטי», ובשאר כמו קודם',/^10 ב-SAP → 0 · פריט עם צריכה: הרצפה מ-SAP אינה קובעת/.test(floor(eF))&&/פריט עם צריכה: מלאי הביטחון סטטיסטי, הרצפה מ-SAP אינה קובעת/.test(floor(eO)),`${floor(eF)} | ${floor(eO)}`);
 /* השהיית עודף: החלון מראה את מה שחושב, ואומר שלא מעלים — ולא «כלל SS ≤ ROP» */
 const eH=await why(p,'MX-EXCESS');
 ok('מאחורי החישוב: פריט בעודף — החישוב המלא, ושורה שאומרת שלא מעלים לעת עתה',eH.includes('3 × 10 = 30')&&eH.includes('⌈40 + 30⌉ = 70')&&/לא מעלים לעת עתה/.test(eH)&&eH.includes('ROP מוצע = 20')&&!/כלל SS ≤ ROP/.test(eH)&&!/נוכחות מינימלית/.test(eH),(eH.match(/לא מעלים.{0,90}/)||[''])[0]);
 await p.evaluate(()=>typeof setSsMon==='function'&&setSsMon(ALL.find(r=>r.pn==='MX-STEADY'),1));const eM=await why(p,'MX-STEADY');
 ok('מאחורי החישוב: רישום ידני, ומה היה בלעדיו',/חודשי ביטחון שנרשמו ידנית/.test(eM)&&eM.includes('1 × 100 = 100')&&eM.includes('⌈400 + 100⌉ = 500')&&/בלי הרישום הידני/.test(eM)&&eM.includes('300 / 700'),(eM.match(/חודשי ביטחון שנרשמו.{0,60}/)||[''])[0]);
 await p.evaluate(()=>typeof setSsMon==='function'&&setSsMon(ALL.find(r=>r.pn==='MX-STEADY'),null));

 /* ---------- הטקסטים של המנוע: אותם מספרים כמו ההמלצה ---------- */
 const W=await p.evaluate(()=>{const g=pn=>ALL.find(x=>x.pn===pn),R={};
  R.clock=ALL.filter(r=>r.mxA!=null).flatMap(r=>(r.why||[]).map(w=>/ROP מוצע (\d+) = ביקוש בזמן אספקה ([\d.]+) יח׳.*ועוד מלאי ביטחון (\d+)/.exec(w[1])).filter(Boolean).map(m=>({pn:r.pn,d:+m[1]-Math.ceil(+m[2]+ +m[3]),old:r.mxOldROP===+m[1]}))).filter(x=>!x.old);
  const say=(pn,m)=>{const r=g(pn),c0=r.cat;setSsMon(r,m);const o={cat:r.cat,c0,ss:r.sugSS,rop:r.sugROP,sap:r.rop,act:(r.act||[]).join(' | '),why:(r.why||[]).map(w=>w[1]).join(' | ')};setSsMon(r,null);return o};
  R.fall=say('MX-DROP',3);R.old=say('MX-OLD',6);R.zero=say('MX-ZERO',12);R.zero.rate=g('MX-ZERO').rate;return R});
 ok('«שני שעונים»: הביקוש בזמן האספקה ועוד מלאי הביטחון נותנים את ההמלצה',W.clock.some(x=>x.pn==='MX-CLOCK')&&W.clock.every(x=>Math.abs(x.d)<=1),JSON.stringify(W.clock.slice(0,3)));
 ok('ירידה בביקוש, ונרשמו חודשים ידנית: הפעולה היא המספר שנרשם, ולא «לא מעלים»',W.fall.cat==='ירידה בביקוש'&&W.fall.rop>W.fall.sap&&W.fall.act.includes(`לעדכן נקודת הזמנה מ-${W.fall.sap} ל-${W.fall.rop}`)&&!/לא מעלים/.test(W.fall.act),`${W.fall.cat} · ${W.fall.act}`);
 ok('מלאי איטי, ונרשמו חודשים ידנית: ההסבר אומר מאיפה המספר',W.old.cat==='מלאי איטי'&&W.old.ss>0&&/חודשי הביטחון שנרשמו ידנית/.test(W.old.why)&&!/רצפת ssMin שהוגדרה/.test(W.old.why),`${W.old.cat} · ${W.old.ss}/${W.old.rop} · ${W.old.why.slice(-150)}`);
 ok('מלאי איטי בלי קצב, ונרשמו חודשים: «שני שעונים» מהממוצע שממנו יצאה ההמלצה, ולא «אין קצב מדיד»',W.zero.rate===0&&/ROP מוצע \d+ = ביקוש בזמן אספקה [\d.]+ יח׳/.test(W.zero.why)&&!/אין קצב מדיד/.test(W.zero.why),`${W.zero.cat} · קצב ${W.zero.rate} · ${W.zero.ss}/${W.zero.rop} · ${(/שני שעונים[^|]*/.exec(W.zero.why)||['אין'])[0].slice(0,220)}`);

 /* ---------- קובץ העדכון ל-SAP ----------
    הרשימה של «פרמטרי תכנון» לא משתנה. פריט שכבר בטיפול אחר (מעקב אספקה, אוזל החודש…) ונקודת
    ההזמנה שלו חייבת לעלות נשאר ברשימה ההיא — ונכנס לקובץ. */
 const S=await p.evaluate(async()=>{const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),g=pn=>ALL.find(x=>x.pn===pn),R={};
  const cap=[],wf=XLSX.writeFile;XLSX.writeFile=(wb,name)=>cap.push({name,rows:XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1}).slice(1)});
  const file=(kind,only)=>{cap.length=0;doSapMass(kind,only);return cap.length?cap[0].rows:[]},pns=L=>L.map(r=>r[0]),cnt=(L,pn)=>pns(L).filter(x=>x===pn).length;
  const txt=s=>{const e=document.querySelector(s);return e?e.textContent.replace(/\s+/g,' ').trim():''},shut=()=>document.getElementById('modalwrap').classList.remove('open');
  const f=g('MX-FOLLOW');R.cls=[f.cat,!!f.paramFix,f.rop,f.sugROP];
  setMode('month');await raf();R.due=[sapDueN(),sapPlan(undefined,sapViewRows(),sapViewRows()).rows];R.txt=[txt('#phdSub'),...[...document.querySelectorAll('[title]')].map(e=>e.title)].filter(t=>/בדיוק השורות/.test(t));R.sub=txt('#phdSub');
  const L=currentRows(),base=QF.all.filter(sapMassUsable);R.list={n:L.length,same:L.length===base.length&&base.every(r=>L.includes(r)),steady:L.includes(g('MX-STEADY')),follow:L.includes(f),nav:navCount('month').n};
  const F=file();R.file={n:F.length,uniq:new Set(pns(F)).size,hasList:L.every(r=>cnt(F,r.pn)===1),row:F.find(r=>r[0]==='MX-FOLLOW')||null,out:['MX-EXCESS','MX-THIN','MX-PD','MX-NOLT','MX-04','MX-RARE'].filter(k=>cnt(F,k)>0&&!L.includes(g(k)))};
  const inL=new Set(L);R.extra=pns(F).map(g).filter(x=>!inL.has(x)).map(x=>({pn:x.pn,cat:x.cat,rop:x.rop+'→'+x.sugROP,lt:ltPlan(x),man:x.mxMan??null,ok:x.mxA!=null&&x.sugROP>x.rop&&!SAP_CAP_CATS.has(x.cat)&&!x.mark&&x.cat!=='הפרש קטן מכדי לתקן'&&ltPlan(x)>0}));
  document.getElementById('sapXls').click();R.prev={n:txt('#sapIn'),out:txt('#sapOut'),src:txt('.sapsrc'),go:txt('#sapGo')};shut();
  for(const k of ['ropUp','ropDown']){MREASON=k;render();R[k]=cnt(file(),'MX-FOLLOW')}MREASON='';render();
  setQuery('MX-STEADY');await raf();R.q1=pns(file());
  setQuery('MX-FOLLOW');await raf();R.q2={list:currentRows().length,file:pns(file()),off:document.getElementById('sapXls').getAttribute('aria-disabled')};
  document.getElementById('sapXls').click();R.q2.src=txt('.sapsrc');shut();clearQuery();await raf();
  SAPSEL.clear();SAPSEL.add('MX-STEADY');R.sel=pns(file(undefined,sapSelRows()));SAPSEL.clear();sapBarSync();
  setMode('catalog');await raf();R.cat={n:cnt(file(),'MX-FOLLOW'),other:sapPlan(undefined,currentRows(),currentRows()).why.other||0};
  document.getElementById('sapXls').click();R.cat.src=txt('.sapsrc');R.cat.shown=+txt('#sapIn').replace(/\D/g,'');R.cat.file=file().length;shut();
  setMark(f,'handled','');setMode('month');await raf();R.done=cnt(file(),'MX-FOLLOW');setMark(f,'','');render();await raf();R.undone=cnt(file(),'MX-FOLLOW');
  /* מנוטרל, ומוחרג בקובץ המוחרגים: מחוץ לקובץ עד שזה מתבטל */
  setMark(f,'neutral','');setMode('month');await raf();R.neu=[f.cat,cnt(file(),'MX-FOLLOW')];setMark(f,'','');
  {const ws=XLSX.utils.aoa_to_sheet([['מק״ט','סיבה'],['MX-FOLLOW','בדיקה']]);exclSet(exclParse({SheetNames:['a'],Sheets:{a:ws}}),'בדיקה')}
  setMode('month');await raf();R.exc=[f.cat,cnt(file(),'MX-FOLLOW')];exclRemove(exclKey('MX-FOLLOW'));setMode('month');await raf();R.exc.push(cnt(file(),'MX-FOLLOW'));
  R.snap=paramSnap(ALL)['MX-FOLLOW']||null;
  /* חודשים ידניים: הפריט נכנס לקובץ שמתאים לסיווג שלו */
  const e=g('MX-EXCESS');setMode('catalog');await raf();R.exAuto=[cnt(file(),'MX-EXCESS'),cnt(file('slow'),'MX-EXCESS')];
  if(typeof setSsMon==='function'){setSsMon(e,3);setSsMon(f,1);R.exMan={cat:e.cat,mass:cnt(file(),'MX-EXCESS'),slow:file('slow').find(r=>r[0]==='MX-EXCESS')||null};R.foMan={cat:f.cat,row:file().find(r=>r[0]==='MX-FOLLOW')||null};
   setSsMon(f,1.2);setSsMon(e,null);setSsMon(f,null)}
  detail(f);R.chip=txt('#detail .pstrip .pf');XLSX.writeFile=wf;return R});
 ok('פריט הבדיקה «בטיפול אחר»: לא ברשימת הפרמטרים, ונקודת ההזמנה שלו חייבת לעלות',S.cls[0]==='מעקב אספקה'&&!S.cls[1]&&S.cls[3]>S.cls[2],S.cls.join(' · '));
 ok('הרשימה של «פרמטרי תכנון» והמונה שלה לא משתנים',S.list.same&&S.list.steady&&!S.list.follow&&S.list.nav===S.list.n,`${S.list.n} שורות`);
 ok('«N לעדכון ב-SAP» הוא השורות בקובץ, והמסך לא אומר שהרשימה היא כל הקובץ',S.due[0]===S.due[1]&&S.due[1]===S.file.n&&S.file.n>S.list.n&&!S.txt.length&&/בקובץ SAP/.test(S.sub),`${S.due.join(' מול ')} · ${S.sub}`);
 ok('הקובץ: כל הרשימה, וגם הפריט שבטיפול אחר — עם ההמלצה שלו',S.file.hasList&&!!S.file.row&&S.file.row[2]===300&&S.file.row[4]===700&&S.file.row[7]===120&&S.file.n>S.list.n,`רשימה ${S.list.n} · קובץ ${S.file.n} · ${S.file.row}`);
 ok('בלי כפילויות, ובלי עודף, הפרש קטן, PD, 04 ופריט בלי זמן אספקה',S.file.uniq===S.file.n&&S.file.out.length===0,S.file.out.join());
 ok('כל שורה שנוספה: מהמטריצה, נקודת ההזמנה עולה, ולא עודף / איטי / מסומן',S.extra.length>0&&S.extra.every(x=>x.ok),`${S.extra.length} שורות${S.extra.some(x=>!x.ok)?' · '+JSON.stringify(S.extra.filter(x=>!x.ok).slice(0,3)):''}`);
 ok('התצוגה לפני ההורדה: המספר הוא השורות בקובץ, והתוספת מוסברת בשורה אחת',+S.prev.n.replace(/\D/g,'')===S.file.n&&S.prev.out==='0'&&S.prev.src.includes(`ועוד ${S.file.n-S.list.n} פריטים מרשימות אחרות`)&&S.prev.go.includes(String(S.file.n)),S.prev.src);
 ok('סינון לפי סיבה: «ROP נמוכה מהמומלץ» כולל אותו, «ROP גבוהה מהמומלץ» לא',S.ropUp===1&&S.ropDown===0,`${S.ropUp} · ${S.ropDown}`);
 ok('חיפוש מצמצם גם את התוספת',S.q1.join()==='MX-STEADY'&&S.q2.list===0&&S.q2.file.join()==='MX-FOLLOW',`${S.q1} | ${S.q2.file}`);
 ok('כשהרשימה ריקה ויש תוספת — הכפתור פעיל, והתצוגה אומרת מה בקובץ',S.q2.off==='false'&&/ועוד פריט אחד מרשימה אחרת/.test(S.q2.src),`${S.q2.off} · ${S.q2.src}`);
 ok('«קובץ SAP לנבחרים»: רק מה שנבחר',S.sel.join()==='MX-STEADY',S.sel.join());
 ok('בקטלוג: פעם אחת, בלי שורת תוספת, וכל פריט שלא נכנס — עם סיבה מזוהה',S.cat.n===1&&S.cat.other===0&&!/ועוד/.test(S.cat.src)&&S.cat.shown===S.cat.file,`${S.cat.shown} = ${S.cat.file}`);
 ok('סומן «טופל»: יוצא מהקובץ, וחוזר כשהסימון מתבטל',S.done===0&&S.undone===1,`${S.done} · ${S.undone}`);
 ok('מנוטרל, או מוחרג בקובץ המוחרגים: לא בקובץ, וחוזר כשההחרגה מתבטלת',S.neu[1]===0&&S.neu[0]!=='מעקב אספקה'&&S.exc[0]==='מוחרג'&&S.exc[1]===0&&S.exc[2]===1,`${S.neu.join(' · ')} | ${S.exc.join(' · ')}`);
 ok('«בקרת יישום» זוכרת גם אותו — כדי לראות בדוח הבא אם העדכון נקלט',!!S.snap&&S.snap.slice(0,4).join()==='500,120,700,300',S.snap&&S.snap.join());
 ok('עודף: באוטומטי באף קובץ; ברישום ידני — בקובץ «מלאי איטי», לפי הסיווג שלו',S.exAuto.join()==='0,0'&&!!S.exMan&&S.exMan.mass===0&&!!S.exMan.slow&&S.exMan.slow[2]===30&&S.exMan.slow[4]===70,S.exMan&&`${S.exMan.cat} · ${S.exMan.slow}`);
 ok('רישום ידני בפריט שבטיפול אחר: בקובץ נכתב מה שנרשם',!!S.foMan&&S.foMan.cat==='מעקב אספקה'&&!!S.foMan.row&&S.foMan.row[2]===100&&S.foMan.row[4]===500,S.foMan&&String(S.foMan.row));
 ok('בכרטיס של הפריט: «בקובץ העדכון»',/^⇪ בקובץ העדכון$/.test(S.chip),S.chip);

 /* ---------- הכרטיס של 4 הנושאים ---------- */
 const t4=await open('?topics');const tshow=pn=>t4.evaluate(pn=>{const r=ALL.find(x=>x.pn===pn);TP.view='';TP.tab='all';tpRender();tpdShow(r)},pn);
 await tshow('MX-STEADY');const d0=await line(t4,'#tpd');
 ok('4 הנושאים: אותה שורה בכרטיס',!!d0&&d0.t.includes('נצרך ב-11 מתוך 11 חודשים')&&d0.v==='3',d0&&d0.t);
 if(d0){const box='#tpd .mxl input';
  await t4.fill(box,'1');await t4.press(box,'Enter');await t4.waitForTimeout(80);const d1=await line(t4,'#tpd'),n1=await nums(t4,'MX-STEADY');
  const open1=await t4.evaluate(()=>!!TP.open&&TP.open.pn);
  ok('4 הנושאים: הרישום מעדכן את הכרטיס, והמיקוד נשאר',n1==='100/500/1'&&d1.v==='1'&&d1.foc&&open1==='MX-STEADY',`${n1} · ${d1.t}`);
  await t4.fill(box,'2');await t4.click('#tpd [data-tpd="close"]');await t4.waitForTimeout(150);
  ok('4 הנושאים: כתיבה ואז סגירת הכרטיס — הרישום נקלט והכרטיס נסגר',await nums(t4,'MX-STEADY')==='200/600/2'&&await t4.evaluate(()=>TP.open===null),await nums(t4,'MX-STEADY'));
  await tshow('MX-STEADY');await t4.click('#tpd .mxl button');await t4.waitForTimeout(80);
  ok('4 הנושאים: חזרה לאוטומטי',await nums(t4,'MX-STEADY')==='300/700/',await nums(t4,'MX-STEADY'))}
 const tr=await t4.evaluate(()=>{const r=ALL.find(x=>x.pn==='MX-RISE');TP.view='';TP.tab='trend';tpRender();tpdShow(r);
  return {cat:r.cat,fix:!!r.paramFix,rise:riseGap(r),rec:tpN(tpRec(r).rop),act:tpTopicAct('trend',r),cell:TOPICS.trend.cols.find(c=>c.k==='imp').h(r),card:document.querySelector('#tpd').textContent.replace(/\s+/g,' ')}});
 ok('4 הנושאים: פריט בטיפול אחר שנכנס לקובץ — לא נכתב עליו «לא בקובץ»',!tr.fix&&tr.rise>0&&/נכנסת לקובץ העדכון ל-SAP/.test(tr.cell)&&/המלצה \(נכנסת לקובץ SAP\)/.test(tr.card)&&!/חישוב המנוע, לא בקובץ/.test(tr.card),`${tr.cat} · ${(tr.cell.match(/title="[^"]{0,70}/)||[''])[0]}`);
 ok('4 הנושאים: המינימום מ-SAP «לא קובע», ובלי «סטטיסטי» בפריט של המטריצה',/10 \(לא קובע — פריט עם צריכה\)/.test(tr.card),(/מלאי ביטחון מינימלי.{0,70}/.exec(tr.card)||[''])[0]);
 ok('4 הנושאים: גם משפט «מה לעשות» אומר שההמלצה בקובץ',tr.act.includes(`ההמלצה לקובץ SAP: ${tr.rec}`)&&!/לא בקובץ העדכון/.test(tr.act),tr.act);
 await t4.close();

 /* ---------- הדגמה: הרישומים האמיתיים לא נראים בה, ולא נוגעים בהם ---------- */
 await p.evaluate(()=>setSsMon(ALL.find(x=>x.pn==='MX-STEADY'),1.5));
 await p.waitForFunction(()=>/MX-STEADY/.test(localStorage.getItem(SSMON_KEY)||''),null,{timeout:5000});const s0=await p.evaluate(()=>localStorage.getItem(SSMON_KEY));
 await p.evaluate(()=>demoStart());await p.waitForFunction(()=>DEMO&&QF&&QF.all&&QF.all.some(r=>/^DEMO-/.test(r.pn))&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(300);
 const dm=await p.evaluate(()=>{const o={real:Object.keys(SSMON).length},r=ALL.find(ssMonCan);setSsMon(r,2);o.man=ALL.find(x=>x.pn===r.pn).mxMan;o.ls=localStorage.getItem(SSMON_KEY);demoExit();o.back=Object.values(SSMON).map(v=>v.pn+':'+v.m).join();return o});
 ok('הדגמה: נפתחת בלי הרישומים האמיתיים, ומה שנרשם בה לא נשמר',dm.real===0&&dm.man===2&&dm.ls===s0,JSON.stringify(dm).slice(0,200));
 ok('ביציאה מההדגמה הרישומים האמיתיים חוזרים',dm.back==='MX-STEADY:1.5',dm.back);

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
