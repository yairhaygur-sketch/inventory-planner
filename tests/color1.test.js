/* ============ COLOR1 — אדום רק כשלקוח ממתין בלי כיסוי (צעד 3 בהצעת «לטיפול היום», 4.12) ============
   מתוך ההצעה: «אדום רק כשלקוח ממתין בלי כיסוי; כתום לסיכון עתידי; אפור לנתון חסר».
   · מספר פער ברשימה (.stake.qty, .stake.short, .neg) צבוע לפי ההכרעה של המנוע על השורה:
     חומרה 3 אדום, חומרה 2 כתום, אחרת דיו. כמו תווית הסיווג וגלולת הדירוג.
     חומרה 3 כוללת גם «אוזל החודש» עם פנוי 0, גם בלי לקוח שממתין בלי כיסוי. המעתד בחר אדום (4.12).
   · בכל המסכים: אין אדום בשורה שאינה בחומרה 3 (נסרקות כל השורות, לא רק החלון).
   · «מלאי עודף»: הדירוג מעל קו ה-80% וקו ה-80% עצמו — לא אדומים.
   · «לקוח ממתין ואין מלאי»: אדום רק כשיש בקבוצה פריט בחומרה 3.
   · כרטיס: «פער» לפי הפריט, ו«▲ להעלות» כתום. «חסר» בזמן האספקה אפור.
   · ללא שינוי: תור החריגים («חוסר חזוי» אפור, WHY1), המסילה, תוויות הסיווג, וגלולת הדירוג בחומרה 3. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1366,height:768}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML+'?nobrief=1');await p.evaluate(()=>localStorage.clear());await p.reload();
 await p.setInputFiles('#f',XL);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(400);
 await p.evaluate(()=>{
  window.__w=ms=>new Promise(r=>setTimeout(r,ms));
  /* צבע של טוקן, כפי שהדפדפן מחשב אותו */
  window.__tok=v=>{const d=document.createElement('i');d.style.color=`var(${v})`;document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c};
  window.__T=()=>({red:__tok('--critical'),org:__tok('--high'),ink:__tok('--ink')})});

 /* 1 · כל המסכים, כל השורות: מספר פער אדום רק בחומרה 3, כתום בחומרה 2, דיו אחרת */
 const S=await p.evaluate(async()=>{const T=__T(),res={},bad=[];
  for(const m of Object.keys(MODESET)){try{setMode(m)}catch(_){continue}await __w(250);
   const s=VL.tbl;if(!s||!s.tb.isConnected||cur==='moves')continue;const agenda=s.tb.parentNode.dataset.track==='agenda';
   const box=s.box,seen=new Set();const c={red:0,org:0,ink:0,other:0};
   for(let y=0;y<=box.scrollHeight&&seen.size<s.view.length;y+=Math.max(200,box.clientHeight-40)){box.scrollTop=y;vdraw(s);
    for(const tr of s.nodes){if(!tr||tr.dataset.i==null||seen.has(tr.dataset.i))continue;seen.add(tr.dataset.i);const r=s.view[+tr.dataset.i],sev=r.sev||0;
     for(const el of tr.querySelectorAll('.stake.qty:not(.nil),.stake.short,.neg')){const col=getComputedStyle(el).color;
      const k=col===T.red?'red':col===T.org?'org':col===T.ink?'ink':'other';c[k]++;
      if(agenda)continue;   /* בתור החריגים «חוסר חזוי» אפור לפי WHY1 — נבדק בנפרד */
      const want=sev>=3?'red':sev===2?'org':'ink';if(k!==want)bad.push(`${m}:${(el.closest('td')||{}).dataset?.ck}:sev${sev}:${k}`)}}}
   box.scrollTop=0;res[m]={n:seen.size,...c}}
  return {res,bad:bad.slice(0,8),nbad:bad.length}});
 const sum=k=>Object.values(S.res).reduce((t,x)=>t+(x[k]||0),0);
 ok('בכל המסכים ובכל השורות: מספר פער אדום רק בחומרה 3, כתום בחומרה 2, דיו בשאר',S.nbad===0,S.nbad?S.bad.join(' | '):`${Object.keys(S.res).length} מסכים`);
 ok('…והבדיקה אינה ריקה: יש אדום, יש כתום ויש דיו',sum('red')>0&&sum('org')>0&&sum('ink')>0,`אדום ${sum('red')} · כתום ${sum('org')} · דיו ${sum('ink')}`);
 ok('אין צבע אחר מלבד שלושת הטוקנים (חוץ מ«חוסר חזוי» האפור בתור החריגים)',Object.entries(S.res).every(([m,x])=>!x.other||m==='home'),JSON.stringify(Object.fromEntries(Object.entries(S.res).filter(([,x])=>x.other))));

 /* 2 · «מלאי עודף»: דירוג מעל קו ה-80% וקו ה-80% — לא אדומים, ועדיין בולטים */
 const C=await p.evaluate(async()=>{const T=__T();setMode('cap');await __w(300);
  const hi=document.querySelector('#tbl tbody .rank.hi'),lo=document.querySelector('#tbl tbody tr.below .rank'),cut=document.querySelector('#tbl tbody tr.cutrow td');
  const cs=e=>e&&getComputedStyle(e);
  return {T,hi:hi&&cs(hi).color,hiBg:hi&&cs(hi).backgroundColor,lo:lo&&cs(lo).color,cut:cut&&cs(cut).color,cutB:cut&&cs(cut).borderTopColor,cutBg:cut&&cs(cut).backgroundImage}});
 ok('«מלאי עודף»: הדירוג מעל קו ה-80% בדיו, לא באדום',!!C.hi&&C.hi===C.T.ink&&C.hi!==C.T.red,`${C.hi} · רקע ${C.hiBg}`);
 ok('…ועדיין שונה מהדירוג שמתחת לקו',!C.lo||C.lo!==C.hi,`${C.hi} מול ${C.lo}`);
 ok('קו ה-80%: לא אדום (טקסט, גבול ורקע)',!!C.cut&&C.cut!==C.T.red&&C.cutB!==C.T.red&&!/191, 40, 29|252, 235, 233/.test(C.cutBg||''),`${C.cut} · ${C.cutB}`);

 /* 3 · «לקוח ממתין ואין מלאי»: אדום רק כשיש בקבוצה חומרה 3 */
 const G=await p.evaluate(async()=>{const T=__T(),gcol=()=>{const g=document.querySelector('#tbl tbody tr.grp[data-g="t1"] .gn');return g&&getComputedStyle(g).color};
  setMode('follow');await __w(300);const fRows=groupRows(currentRows()).t1,f=gcol(),f3=fRows.some(r=>r.sev>=3);
  setMode('today');await __w(300);const t=gcol(),t3=groupRows(currentRows()).t1.some(r=>r.sev>=3);
  return {T,f,f3,fn:fRows.length,t,t3}});
 ok('«לעקוב אחרי רכש»: «לקוח ממתין ואין מלאי» בלי חומרה 3 — כתום, לא אדום',G.f!=null&&(G.f3?G.f===G.T.red:G.f===G.T.org),JSON.stringify({f:G.f,f3:G.f3,n:G.fn}));
 ok('«חוסרים ולקוחות»: אותה קבוצה עם לקוחות בחומרה 3 — אדומה כמו קודם',G.t3&&G.t===G.T.red,JSON.stringify({t:G.t,t3:G.t3}));

 /* 4 · כרטיס: «פער» לפי הפריט, «▲ להעלות» כתום */
 const K=await p.evaluate(async()=>{const T=__T(),out={T};
  for(const s of [3,2,1]){const it=QF.all.find(r=>(r.sev||0)===s&&(r.miss||0)>0);if(!it)continue;detail(it);await __w(250);
   const g=document.querySelector('#detail .cstrip .cs.g b');out['s'+s]=g&&getComputedStyle(g).color;
   const up=document.querySelector('#detail .fixbox .dlt.up');if(up)out.up=getComputedStyle(up).color;closeDetail();await __w(80)}
  return out});
 ok('כרטיס, חומרה 3: «פער» אדום',K.s3===K.T.red,K.s3);
 ok('כרטיס, חומרה 2: «פער» כתום',!K.s2||K.s2===K.T.org,K.s2);
 /* בפיקסצ׳ר אין פריט בחומרה 0–1 עם פער, ולכן התבנית נבדקת על שורה מדומה, בתוך הכרטיס עצמו */
 const K1=await p.evaluate(async()=>{const T=__T(),it=QF.all.find(r=>(r.sev||0)===3&&(r.miss||0)>0);detail(it);await __w(250);
  const host=document.querySelector('#detail .cstrip').parentNode,d=document.createElement('div');host.appendChild(d);const res={T};
  for(const sev of [0,1,2,3]){d.innerHTML=coverStrip({sev,miss:5,cust:0,free:0,po:0,transferKnown:true,transfer:0});
   const g=d.querySelector('.cs.g b');res['s'+sev]=g&&getComputedStyle(g).color}
  d.remove();closeDetail();return res});
 ok('כרטיס, חומרה 0–1 עם פער (שורה מדומה): «פער» בדיו; 2 כתום; 3 אדום',K1.s0===K1.T.ink&&K1.s1===K1.T.ink&&K1.s2===K1.T.org&&K1.s3===K1.T.red,JSON.stringify([K1.s0,K1.s1,K1.s2,K1.s3]));
 ok('כרטיס: «▲ להעלות» כתום, לא אדום',!K.up||(K.up===K.T.org&&K.up!==K.T.red),K.up);

 /* 5 · «חסר» בזמן האספקה — אפור (נתון חסר); נבדק על שורה אמיתית אם יש, ועל התבנית תמיד */
 const L=await p.evaluate(()=>{const T=__T();const r=QF.all.find(x=>!x.ltD)||{ltD:0};const h=SCOL.lt.cell(r);const d=document.createElement('table');
  d.innerHTML='<tbody><tr class="sev3" data-i="0">'+h+'</tr></tbody>';document.getElementById('tbl').appendChild(d.tBodies[0]);
  const e=document.querySelector('#tbl tbody:last-child .stake');const c=e&&getComputedStyle(e).color;e&&e.closest('tbody').remove();
  return {html:h.includes('stake na'),c,ink3:__tok('--ink-3'),red:T.red}});
 ok('«חסר» בזמן האספקה: אפור, גם בשורה בחומרה 3',L.html&&L.c===L.ink3&&L.c!==L.red,`${L.c}`);

 /* 6 · ללא שינוי בתור החריגים */
 const H=await p.evaluate(async()=>{const T=__T();setMode('home');await __w(300);
  const m=document.querySelector('#tbl tbody td[data-ck="miss"] .stake.qty:not(.nil)'),rk=document.querySelector('#tbl tbody tr.sev3 .rank'),g=document.querySelector('#tbl tbody tr.grp .gn');
  return {T,m:m&&getComputedStyle(m).color,ink2:__tok('--ink-2'),rk:rk&&getComputedStyle(rk).color,g:g&&getComputedStyle(g).color}});
 ok('ללא שינוי: «חוסר חזוי» בתור החריגים אפור (WHY1)',H.m===H.ink2,H.m);
 ok('ללא שינוי: גלולת הדירוג וכותרת «לקוח ממתין ואין מולו שום רכש» אדומות',H.rk===H.T.red&&H.g===H.T.red,`${H.rk} · ${H.g}`);

 /* 7 · ניגודיות: כתום ואדום על לבן ועל הרקע שלהם, בבהיר ובכהה */
 const R=await p.evaluate(()=>{const lum=c=>{const v=c.match(/\d+(\.\d+)?/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
  const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  const one=()=>({org:cr(__tok('--high'),__tok('--surface')),orgBg:cr(__tok('--high'),__tok('--high-bg')),red:cr(__tok('--critical'),__tok('--surface')),ink3:cr(__tok('--ink-3'),__tok('--surface'))});
  const light=one();document.body.classList.add('dark');const dark=one();document.body.classList.remove('dark');return {light,dark}});
 const fx=o=>Object.entries(o).map(([k,v])=>k+' '+v.toFixed(1)).join(' · ');
 ok('ניגודיות ≥4.5 בבהיר: כתום, כתום על רקע כתום, אדום, אפור',Object.values(R.light).every(v=>v>=4.5),fx(R.light));
 ok('ניגודיות ≥4.5 בכהה',Object.values(R.dark).every(v=>v>=4.5),fx(R.dark));

 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(`\n${out.length-bad}/${out.length}`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
