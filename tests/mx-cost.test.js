/* ============ MX_COST — חודשי הביטחון גם לפי מה שעולה להחזיק (אושר 2.1.2027) ============
   1 · המדד: כמה עולה חודש מלאי אחד של הפריט, בשקלים = ממוצע × מחיר FOB × שער.
   2 · פחות מ-200 ₪ — עוד 3 חודשים על מדרגת התדירות; 200 עד 1,000 — עוד חודש; מ-1,000 — כמו קודם.
   3 · השער בא מהדוח עצמו: מחיר מכירה (בשקלים) ÷ כפלן ÷ מחיר FOB, החציון של כל מטבע, מ-3 פריטים לפחות.
   4 · בלי שער או בלי מחיר: לפי התדירות בלבד. על מטבע בלי שער יש אזהרה.
   5 · פריטים נדירים, חודשים שנרשמו ידנית וכל סכום כסף אחר — בלי שינוי.
   כל הנתונים כאן מומצאים, וגם השערים: דולר 4, אירו 5. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os');const X=require('xlsx');
const SD=__dirname;
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;
const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
const rep=n=>Array(11).fill(n),K={USD:4,EUR:5,ILS:1,GBP:6,SEK:.4};
/* זמן האספקה בכל השורות: 120 יום = 4 חודשים. ליד כל פריט: עלות חודש → חודשי ביטחון → מלאי ביטחון / נקודת הזמנה */
const MC={
 'MC-LIGHT':{m:rep(10),p:2,c:'USD'},        /* 80 ₪ → 6 → 60 / 100 */
 'MC-MID':{m:rep(10),p:10,c:'USD'},         /* 400 ₪ → 4 → 40 / 80 */
 'MC-HEAVY':{m:rep(10),p:50,c:'USD'},       /* 2,000 ₪ → 3 → 30 / 70 */
 'MC-MANY':{m:rep(100),p:3,c:'USD'},        /* יחידה זולה, אבל 1,200 ₪ בחודש → 3 → 300 / 700 */
 'MC-FEW':{m:rep(1),p:90,c:'USD'},          /* יחידה יקרה, אבל 360 ₪ בחודש → 4 → 4 / 8 */
 'MC-EUR':{m:rep(10),p:3.9,c:'EUR'},        /* 195 ₪ → 6 → 60 / 100. בשער של הדולר זה היה 156 */
 'MC-EUR2':{m:rep(10),p:4.5,c:'EUR'},       /* 225 ₪ → 4 → 40 / 80. בשער של הדולר זה היה 180, כלומר 6 */
 'MC-199':{m:rep(10),p:19.99,c:'ILS'},      /* 199.9 → 6 */
 'MC-200':{m:rep(10),p:20,c:'ILS'},         /* 200 בדיוק → 4 */
 'MC-999':{m:rep(10),p:99.99,c:'ILS'},      /* 999.9 → 4 */
 'MC-1000':{m:rep(10),p:100,c:'ILS'},       /* 1,000 בדיוק → 3 */
 'MC-GBP1':{m:rep(10),p:3,c:'GBP'},'MC-GBP2':{m:rep(10),p:3,c:'GBP'},'MC-GBP3':{m:rep(10),p:3,c:'GBP'}, /* 180 ₪ → 6. שלושה פריטים מספיקים לשער */
 'MC-SEK1':{m:rep(10),p:10,c:'SEK'},'MC-SEK2':{m:rep(10),p:10,c:'SEK'},                                 /* רק שניים — אין שער → 3 */
 'MC-NOPX':{m:rep(10),p:0,c:'USD'},         /* בלי מחיר → 3 */
 'MC-NEW':{m:[20,20,20,20,20,0,0,0,0,0,0],p:1,c:'ILS',before:0},  /* פריט חדש, 5 מתוך 5 · 20 ₪ → 6 → 120 / 200 */
 'MC-RARE':{m:[0,4,0,0,2,0,0,0,3,0,0],p:1,c:'USD'},
 'MC-EXCESS':{m:rep(10),p:2,c:'USD',free:900,ss:5,rop:20},
 'MC-PD':{m:rep(10),p:2,c:'USD',mrp:'PD',ss:0,rop:0},
 'MC-04':{m:rep(10),p:2,c:'USD',st:'04'},
 'MC-NOLT':{m:rep(10),p:2,c:'USD',lt:0}};
/* הדוח הסינתטי, ועוד שלוש העמודות שיש בדוח האמיתי ואין בו. fx=false — בלי העמודות */
const makeReport=(fx=true)=>{const wb=X.readFile(path.join(SD,'zmrp-demo.xlsx'),{cellDates:true}),n=wb.SheetNames[0];
 const a=X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''}),hi=a.findIndex(r=>r.some(c=>String(c).trim()==='צר.חודש-1'));
 const h=a[hi].map(c=>String(c).trim()),ix=t=>h.indexOf(t);
 const tpl=a.slice(hi+1).find(r=>String(r[ix('תיאור')]).trim()==='פעיל'&&+r[ix('צר.חודש-1')]>0);
 for(const pn in MC){const o=MC[pn],r=tpl.slice(),t=o.m.reduce((x,y)=>x+y,0),free=o.free==null?o.m[0]*5+5:o.free;
  o.m.forEach((v,i)=>r[ix('צר.חודש-'+(i+1))]=v);
  const set={'סוג MRP':o.mrp||'ZM','סטטוס חומר':o.st||'01','תיאור':'פעיל','מק"ט מוביל':pn,'תיאור חומר':'פריט לדוגמה','תיאור חומר2':'SAMPLE ITEM','שם ספק':'ספק לדוגמה',
   'רמת שרות':80,'מלאי בטחון':o.ss==null?1:o.ss,'נק.הז.מחדש':o.rop==null?2:o.rop,'אספ.מתוכנ.':o.lt==null?120:o.lt,'זמ.עב.קבלת':0,'מל.בט.מינ.':0,'מחיר FOB':o.p,'מטבע FOB':o.c,
   'סה"כ מלאי':free,'מלאי פנוי':free,'מלאי מרלוג':free,'הז. רכש':0,'בהעברה':0,'אספקות פת.':0,'כמות בהז.פ':0,
   'צר.השנה':t,'צר.שנה-1':o.before===0?0:t,'צר.שנה-2':o.before===0?0:t,'צר.החודש':0};
  for(const k in set)if(ix(k)>=0)r[ix(k)]=set[k];a.splice(hi+1,0,r)}
 if(fx){const px=ix('מחיר FOB'),cu=ix('מטבע FOB');a[hi].push('מטבע','מחיר מכירה','כפלן');
  a.slice(hi+1).forEach((r,i)=>{const p=+r[px]||0,mult=[1,1.5,2.25][i%3],own=/^MC-/.test(String(r[ix('מק"ט מוביל')]));
   while(r.length<h.length)r.push('');
   /* כל פריט עשירי עם מחיר מכירה שגוי לגמרי: החציון לא זז ממנו */
   r.push('ILS',!own&&i%10===3?1:+(p*(K[r[cu]]||1)*mult).toFixed(2),mult)})}
 const o=X.utils.book_new();X.utils.book_append_sheet(o,X.utils.aoa_to_sheet(a,{cellDates:true}),n);
 const f=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'mc-')),'mc.xlsx');X.writeFile(o,f);return f};
(async()=>{
 const file=makeReport(),fileNo=makeReport(false);
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const errs=[];
 const open=async(f=file,q='?nobrief=1')=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+path.join(SD,'..','index.html')+q);await p.setInputFiles('#f',f);
  await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length>0&&!LOADJOB,null,{timeout:180000});return p};
 const grab=q=>q.evaluate(()=>Object.fromEntries(ALL.filter(x=>/^MC-/.test(x.pn)).map(x=>[x.pn,{ss:x.sugSS,rop:x.sugROP,t:x.mxT??null,m:x.mxM??null,c:x.mxC??null,held:!!x.holdRaw,keys:Object.keys(x).filter(k=>/^mx/.test(k)).length}])));
 const warn=q=>q.evaluate(()=>DIAG.warn.filter(w=>/שער/.test(w)).join(' | '));
 const p=await open(),w1=await warn(p),A=await grab(p),sr=x=>x?`${x.ss}/${x.rop} · ${x.m} ח׳ · ${x.c==null?'בלי עלות':'₪'+(+x.c.toFixed(2))}`:'אין';
 const is=(pn,ss,rop,m,c)=>{const x=A[pn];return !!x&&x.ss===ss&&x.rop===rop&&x.m===m&&(c==null?x.c===null:x.c!=null&&Math.abs(x.c-c)<c*.002)};

 /* ---------- השער מהדוח ---------- */
 const F=await p.evaluate(()=>{if(typeof fxOf!=='function')return null;const keep=DIAG;
  const h=['מק"ט מוביל','מטבע','מטבע FOB','מחיר מכירה','כפלן','מחיר FOB'],fx=(L,hd=h)=>fxOf(L.map((r,i)=>['P'+i,...r]),mapCols(hd));
  const u=(r,n=3,cur='ILS')=>Array.from({length:n},(_,i)=>[cur,'USD',10*(i+1)*r*1.5,1.5,10*(i+1)]);
  const R={rep:ALL_RAW.fx,three:fx(u(4)),two:fx(u(4,2)),wild:fx([...u(4),['ILS','USD',9000,1.5,1]]),
   /* מחירים שאינם נגזרים ממחיר FOB: כל פריט נותן «שער» אחר */
   mess:fx([1,2,3,4,5,6,7].flatMap(r=>u(r,1))),half:fx([...u(4,4),...u(9,1),...u(2,1),...u(6,1)]),
   zero:fx([...u(4),['ILS','USD',0,1.5,10],['ILS','USD',60,0,10],['ILS','USD',60,1.5,0],['ILS','USD','','','']]),
   cur:fx([...u(4),...u(1,9,'USD'),...u(7,9,'')]),name:fx(u(4),['מק"ט מוביל','מטבע','מטבע FOB','עמודה אחרת','כפלן','מחיר FOB'])};
  DIAG=keep;return R});
 const near=(a,c)=>a!=null&&Math.abs(a-c)<c*.002;
 ok('השער נגזר מהדוח: דולר 4, אירו 5, לירה שטרלינג 6 — אף שבכל פריט עשירי המחיר שגוי',!!F&&near(F.rep.USD,4)&&near(F.rep.EUR,5)&&near(F.rep.GBP,6),F&&JSON.stringify(F.rep));
 ok('שלושה פריטים מספיקים לשער, ושניים לא',!!F&&near(F.three.USD,4)&&F.two.USD===undefined&&F.rep.SEK===undefined,F&&`${F.three.USD} · ${F.two.USD}`);
 ok('מחירי מכירה שאינם מסכימים ביניהם: אין שער. כשרובם מסכימים — יש',!!F&&F.mess.USD===undefined&&near(F.half.USD,4),F&&`${F.mess.USD} · ${F.half.USD}`);
 ok('מחיר חריג אחד אינו משנה את השער',!!F&&near(F.wild.USD,4),F&&F.wild.USD);
 ok('שורה בלי מחיר מכירה, בלי כפלן או בלי מחיר FOB אינה נספרת',!!F&&near(F.zero.USD,4),F&&F.zero.USD);
 ok('מחיר מכירה שאינו בשקלים, או בלי מטבע, אינו נספר',!!F&&near(F.cur.USD,4),F&&F.cur.USD);
 ok('בלי עמודת מחיר מכירה אין שער',!!F&&!Object.keys(F.name).length,F&&JSON.stringify(F.name));

 /* ---------- הטבלה שאושרה: תדירות × עלות חודש ---------- */
 const T=await p.evaluate(()=>{const hdr=ALL_RAW.hdr,m=mapCols(hdr),tpl=ALL_RAW.rows[0],R={};
  const mk=(n,price)=>{const r=tpl.slice(),set=(i,v)=>{if(i>=0)r[i]=v};set(m.pn,'MC-T');set(m.status,'01');set(m.statusTxt,'פעיל');set(m.mrp,'ZM');set(m.srv,80);set(m.ss,0);set(m.rop,0);set(m.ssMin,0);set(m.lt,30);set(m.ltAdd,0);
   set(m.price,price);set(m.currency,'ILS');set(m.free,200);set(m.stock,200);for(const k of ['po','openDel','transfer','cust'])set(m[k],0);m.months.forEach((ix,k)=>set(ix,k<n?100:0));set(m.curMonth,0);[m.y0,m.y1,m.y2].forEach(ix=>set(ix,500));return r};
  for(const n of [11,10,9,8,7,6,5])R[n]=[1,5,50].map(pr=>{const x=build([mk(n,pr)],hdr)[0];return [x.mxM??null,x.sugSS,x.sugROP]});return R});
 const TBL={11:[6,4,3],10:[5.75,3.75,2.75],9:[5.5,3.5,2.5],8:[5.25,3.25,2.25],7:[5,3,2],6:[4.75,2.75,1.75]};
 for(const n of [11,10,9,8,7,6])ok(`נצרך ב-${n} מתוך 11: ${TBL[n].join(' / ')} חודשים, כשחודש מלאי עולה ₪100 / ₪500 / ₪5,000`,TBL[n].every((v,i)=>T[n][i][0]===v&&T[n][i][1]===v*100&&T[n][i][2]===100+v*100),T[n].map(x=>x[0]+':'+x[1]+'/'+x[2]).join(' · '));
 ok('נצרך ב-5 מתוך 11: בלי המטריצה, והמחיר אינו משנה',T[5].every(x=>x[0]===null&&x[1]===T[5][0][1]&&x[2]===T[5][0][2]),T[5].map(x=>x.join('/')).join(' · '));

 /* ---------- פריטים בדוח ---------- */
 ok('חודש מלאי עולה ₪80: 3 + 3 = 6 חודשים, 60 / 100',is('MC-LIGHT',60,100,6,80),sr(A['MC-LIGHT']));
 ok('חודש מלאי עולה ₪400: 3 + 1 = 4 חודשים, 40 / 80',is('MC-MID',40,80,4,400),sr(A['MC-MID']));
 ok('חודש מלאי עולה ₪2,000: 3 חודשים כמו קודם, 30 / 70',is('MC-HEAVY',30,70,3,2000),sr(A['MC-HEAVY']));
 ok('יחידה זולה שנצרכת הרבה: קובעת עלות החודש (₪1,200) ולא המחיר ליחידה',is('MC-MANY',300,700,3,1200),sr(A['MC-MANY']));
 ok('יחידה יקרה שנצרכת מעט: ₪360 בחודש, 4 חודשים',is('MC-FEW',4,8,4,360),sr(A['MC-FEW']));
 ok('אירו לפי השער של האירו: ₪195 → 6, ₪225 → 4',is('MC-EUR',60,100,6,195)&&is('MC-EUR2',40,80,4,225),sr(A['MC-EUR'])+' | '+sr(A['MC-EUR2']));
 ok('הגבולות: 199.9 → 6 · 200 → 4 · 999.9 → 4 · 1,000 → 3',is('MC-199',60,100,6,199.9)&&is('MC-200',40,80,4,200)&&is('MC-999',40,80,4,999.9)&&is('MC-1000',30,70,3,1000),['199','200','999','1000'].map(k=>A['MC-'+k].m).join(' · '));
 ok('מטבע שיש לו שלושה פריטים בדוח מקבל שער: ₪180 → 6',is('MC-GBP1',60,100,6,180),sr(A['MC-GBP1']));
 ok('מטבע בלי שער: לפי התדירות בלבד, 30 / 70',is('MC-SEK1',30,70,3,null)&&is('MC-SEK2',30,70,3,null),sr(A['MC-SEK1']));
 ok('פריט בלי מחיר: לפי התדירות בלבד, 30 / 70',is('MC-NOPX',30,70,3,null),sr(A['MC-NOPX']));
 ok('פריט חדש: הממוצע מהמכירה הראשונה, ₪20 → 6 חודשים, 120 / 200',is('MC-NEW',120,200,6,20),sr(A['MC-NEW']));
 ok('פריט נדיר, PD, סטטוס 04 ופריט בלי זמן אספקה: בלי המטריצה ובלי שדה חדש',['RARE','PD','04','NOLT'].every(k=>A['MC-'+k].t===null&&A['MC-'+k].c===null&&A['MC-'+k].keys===0),['RARE','PD','04','NOLT'].map(k=>sr(A['MC-'+k])).join(' | '));
 const G=await p.evaluate(K=>{const mx=ALL.filter(x=>x.mxT!=null),ce=v=>Math.ceil(+v.toFixed(6)),o={n:mx.length,bad:[],low:0,ss:0,ord:ALL.filter(x=>x.sugSS>x.sugROP).length,add:[0,0,0]};
  for(const x of mx){const c=x.price>0&&x.currency!=='SEK'?x.price*K[x.currency]*x.mxA:null,near=c!=null&&[200,1000].some(t=>Math.abs(c-t)<t*.002),w=c==null?0:c<200?3:c<1000?1:0,g=x.mxM-MX_MON[x.mxT];
   if(!near&&g!==w)o.bad.push(x.pn);o.add[g===3?0:g===1?1:2]++;if(x.sugSSBase<x.mxOldSS||x.sugROPBase<x.mxOldROP||g<0)o.low++;
   if(x.sugSSBase!==Math.max(x.mxOldSS,ce(x.mxM*x.mxA)))o.ss++}
  return o},K);
 ok('בכל הדוח: החודשים לפי התדירות ועלות החודש, ואף פריט לא יורד',G.n>20&&!G.bad.length&&!G.low&&!G.ss&&G.add.every(v=>v>0),`${G.n} פריטים · +3: ${G.add[0]} · +1: ${G.add[1]} · +0: ${G.add[2]}${G.bad.length?' · שגויים '+G.bad.slice(0,4):''}`);
 ok('בכל הדוח: מלאי הביטחון המוצע אינו מעל נקודת ההזמנה',G.ord===0);

 /* ---------- אזהרה על מטבע בלי שער, ולא נפילה בשקט ---------- */
 ok('אזהרה אחת: אין שער ל-SEK, שני פריטים. בלי דולר ואירו',/SEK/.test(w1)&&/2 פריטים/.test(w1)&&!/USD|EUR|GBP|ILS/.test(w1)&&!/\|/.test(w1),w1);
 const pn=await open(fileNo),w2=await warn(pn),B=await grab(pn);
 ok('דוח בלי העמודות: האזהרה אומרת על אילו מטבעות, ולא מזכירה מחיר מכירה',/USD/.test(w2)&&/EUR/.test(w2)&&!/ILS/.test(w2)&&!/מכירה/.test(w2),w2);
 ok('דוח בלי העמודות: דולר ואירו לפי התדירות בלבד, ושקל לפי העלות',B['MC-LIGHT'].ss===30&&B['MC-LIGHT'].rop===70&&B['MC-LIGHT'].c===null&&B['MC-EUR'].ss===30&&B['MC-199'].ss===60&&B['MC-200'].ss===40,`${sr(B['MC-LIGHT'])} | ${sr(B['MC-199'])}`);
 await pn.close();

 /* ---------- השער נשאר של כל הדוח, גם כשמחשבים רק חלק מהשורות ---------- */
 const S=await p.evaluate(()=>{const R={},g=k=>ALL.find(x=>x.pn===k),v=x=>x.sugSS+'/'+x.sugROP,s=profSimAll().map.get('MC-PD');R.sim=s?s.ss+'/'+s.rop:null;
  const fx=JSON.stringify(ALL_RAW.fx);bmRerun();R.re=[v(g('MC-LIGHT')),v(g('MC-EUR')),JSON.stringify(ALL_RAW.fx)===fx];return R});
 ok('סימולציה של PD ← ZM-C: אותו כלל, עם השער של הדוח — 60 / 100',S.sim==='60/100',S.sim);
 ok('החלפת חודש בסיס: אותו שער ואותן המלצות',S.re[0]==='60/100'&&S.re[1]==='60/100'&&S.re[2],S.re.join(' · '));

 /* ---------- הכרטיס: הכלי המלא ---------- */
 const line=(q,root)=>q.evaluate(root=>{const d=document.querySelector(root),l=d&&d.querySelector('.mxl');if(!l)return null;
  const i=l.querySelector('input'),b=l.querySelector('button');return {t:l.textContent.replace(/\s+/g,' ').trim(),v:i?i.value:null,btn:b?b.textContent.trim():''}},root);
 const show=(q,k)=>q.evaluate(k=>detail(ALL.find(x=>x.pn===k)),'MC-'+k),C={};for(const k of ['LIGHT','MID','HEAVY','FEW','SEK1','NOPX','RARE']){await show(p,k);C[k]=await line(p,'#detail')}
 const has=(k,c,v)=>!!C[k]&&C[k].v===v&&(c?C[k].t.includes(`חודש מלאי עולה ${c}`):!/עולה/.test(C[k].t));
 ok('בכרטיס: כמה חודשים נצרך, כמה עולה חודש מלאי, וחודשי הביטחון',has('LIGHT','₪80','6')&&C.LIGHT.t.startsWith('נצרך ב-11 מתוך 11 חודשים'),C.LIGHT&&`${C.LIGHT.t} [${C.LIGHT.v}]`);
 ok('בכרטיס: ₪400 → 4 · ₪2,000 → 3 · ₪360 → 4',has('MID','₪400','4')&&has('HEAVY','₪2,000','3')&&has('FEW','₪360','4'),['MID','HEAVY','FEW'].map(k=>C[k]&&`${C[k].t} [${C[k].v}]`).join(' | '));
 ok('בכרטיס: בלי שער, בלי מחיר ובפריט נדיר — אין עלות, והחודשים כמו קודם',has('SEK1','','3')&&has('NOPX','','3')&&has('RARE','',''),['SEK1','NOPX','RARE'].map(k=>C[k]&&`${C[k].t} [${C[k].v}]`).join(' | '));
 /* חודשים ידניים גוברים על הכול, והחזרה היא למספר שכולל את העלות */
 await show(p,'LIGHT');await p.fill('#detail .mxl input','2');await p.press('#detail .mxl input','Enter');await p.waitForTimeout(80);
 const man=await line(p,'#detail'),n1=(await grab(p))['MC-LIGHT'];await p.click('#detail .mxl button');await p.waitForTimeout(80);const n2=(await grab(p))['MC-LIGHT'];
 ok('2 חודשים ידניים: 20 / 60, והחזרה לאוטומטי היא ל-6',n1.ss===20&&n1.rop===60&&man.v==='2'&&man.btn==='חזרה לאוטומטי (6)'&&man.t.includes('חודש מלאי עולה ₪80')&&n2.ss===60&&n2.rop===100,`${n1.ss}/${n1.rop} · ${man.t} · ${n2.ss}/${n2.rop}`);

 /* ---------- «מאחורי החישוב» ---------- */
 const why=k=>p.evaluate(k=>{explain(ALL.find(x=>x.pn===k));const t=document.getElementById('mbody').innerText.replace(/\s+/g,' ');document.getElementById('modalwrap').classList.remove('open');return t},'MC-'+k);
 const E={};for(const k of ['LIGHT','MID','HEAVY','200','SEK1','EXCESS'])E[k]=await why(k);
 const cut=t=>(/חודש מלאי אחד.{0,170}/.exec(t)||/④.{0,90}/.exec(t)||[''])[0];
 ok('מאחורי החישוב: איך יצאה עלות החודש, ולמה 6 חודשים',E.LIGHT.includes('10 × $2 × 4 = ₪80')&&/④ חודשי ביטחון לפי תדירות · נצרך ב-11 מתוך 11 חודשים: 3, ועוד 3 לפי העלות/.test(E.LIGHT)&&E.LIGHT.includes('6 × 10 = 60')&&E.LIGHT.includes('⌈40 + 60⌉ = 100'),cut(E.LIGHT));
 ok('מאחורי החישוב: ₪400 → ועוד 1',E.MID.includes('10 × $10 × 4 = ₪400')&&/: 3, ועוד 1 לפי העלות/.test(E.MID)&&E.MID.includes('4 × 10 = 40'),cut(E.MID));
 ok('מאחורי החישוב: מ-₪1,000 אין תוספת',E.HEAVY.includes('10 × $50 × 4 = ₪2,000')&&!/ועוד \d/.test(E.HEAVY)&&E.HEAVY.includes('3 × 10 = 30'),cut(E.HEAVY));
 ok('מאחורי החישוב: פריט בשקלים — בלי שער',E['200'].includes('10 × ₪20 = ₪200'),cut(E['200']));
 ok('מאחורי החישוב: בלי שער אין שורת עלות',!/חודש מלאי אחד/.test(E.SEK1)&&E.SEK1.includes('3 × 10 = 30'),cut(E.SEK1));
 ok('פריט בעודף: החישוב המלא, וההעלאה עדיין מושהית',A['MC-EXCESS'].held&&A['MC-EXCESS'].rop===20&&E.EXCESS.includes('6 × 10 = 60')&&/לא מעלים לעת עתה/.test(E.EXCESS),sr(A['MC-EXCESS']));

 /* ---------- קובץ ה-SAP: המספרים של ההמלצה ---------- */
 const Z=await p.evaluate(async()=>{const cap=[],wf=XLSX.writeFile;XLSX.writeFile=wb=>cap.push(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1}));
  setMode('month');await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));doSapMass();XLSX.writeFile=wf;const a=cap[0]||[];return {h:a[0],r:a.filter(r=>/^MC-(LIGHT|MID|HEAVY)$/.test(r[0]))}});
 const zr=k=>(Z.r.find(r=>r[0]==='MC-'+k)||[]);
 ok('קובץ SAP: 60 / 100 · 40 / 80 · 30 / 70',zr('LIGHT')[2]===60&&zr('LIGHT')[4]===100&&zr('MID')[2]===40&&zr('MID')[4]===80&&zr('HEAVY')[2]===30&&zr('HEAVY')[4]===70,Z.r.map(r=>r.slice(0,5).join('/')).join(' · '));
 ok('קובץ SAP: בלי עמודת שער, עלות או מחיר',Array.isArray(Z.h)&&!Z.h.some(x=>/שער|עלות|מחיר|כפלן/.test(String(x))),(Z.h||[]).join(', ').slice(0,120));

 /* ---------- 4 הנושאים ---------- */
 const t4=await open(file,'?topics');await t4.evaluate(()=>{const r=ALL.find(x=>x.pn==='MC-LIGHT');TP.view='';TP.tab='all';tpRender();tpdShow(r)});
 const L4=await line(t4,'#tpd');
 ok('4 הנושאים: אותה שורה ואותם מספרים',!!L4&&L4.t.includes('חודש מלאי עולה ₪80')&&L4.v==='6'&&(await grab(t4))['MC-LIGHT'].ss===60,L4&&`${L4.t} [${L4.v}]`);
 await t4.close();

 /* ---------- ההדגמה ---------- */
 await p.evaluate(()=>demoStart());await p.waitForFunction(()=>DEMO&&QF&&QF.all&&QF.all.some(r=>/^DEMO-/.test(r.pn))&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(200);
 const dm=await p.evaluate(()=>{const mx=ALL.filter(x=>x.mxM!=null);return {n:mx.length,c:mx.filter(x=>x.mxC!=null).length,cur:[...new Set(mx.filter(x=>x.mxC!=null).map(x=>x.currency))].sort().join(),w:DIAG.warn.filter(w=>/שער/.test(w)).length}});
 ok('ההדגמה: עלות חודש בשלושת המטבעות, בלי אזהרה',dm.n>0&&dm.c===dm.n&&dm.cur==='EUR,ILS,USD'&&dm.w===0,JSON.stringify(dm));

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
