/* ============ WHY1 — «למה דחוף» ו«מה לעשות» צמודים בשורה (אושר 3.12) ============
   · «חריגים לטיפול»: מק״ט · דגם · תיאור · למה דחוף · הפעולה הבאה · ואז המספרים.
   · «למה דחוף» = השורה הראשונה ב-r.why, מה שהמנוע כבר כתב (אותה שורה שבראש הכרטיס) — בלי חישוב חדש.
     במסך בלבד (noX): לא נכנסת לאקסל.
   · «סיווג» ירד מברירת המחדל כאן (כותרת הקבוצה אומרת אותו) ונשאר בבורר העמודות.
   · DUPCOL (12.12, בקשת המעתד): שתי העמודות אוחדו לאחת — «הפעולה הבאה», ואחריה באפור באותה שורה
     «למה דחוף» (אותו משפט). «למה דחוף» כעמודה נפרדת ירדה מברירת המחדל ונשארה בבורר; כשמחזירים
     אותה, הסיבה יוצאת מתא הפעולה כדי שלא תופיע פעמיים.
   · שינוי מאושר בגיליון «התצוגה» של המסך הזה בלבד: בלי «סיווג», ו«הפעולה הבאה» אחרי «תיאור».
   · «חוסר חזוי» בתור הזה — אפור ולא אדום, כדי שלא יתחרה בהמלצה. במסכים אחרים — כמו שהיה. */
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
 const A=await p.evaluate(()=>{setMode('home');const t=document.getElementById('tbl');
  const ths=[...t.querySelectorAll('thead th[data-ck]')].map(x=>x.dataset.ck);
  const rows=[...t.querySelectorAll('tbody tr[data-i]')];
  const view=LAST_VIEW&&LAST_VIEW.length?LAST_VIEW:currentRows();
  const mism=rows.filter(tr=>{const r=view[+tr.dataset.i],s=tr.querySelector('td.act1 .why2');const w=(r.why||[]).find(x=>x&&x[1]);return w?(!s||s.textContent!==' · '+w[1]):!!s}).length;
  const first=rows.filter(tr=>{const a=tr.querySelector('td.act1 .a1'),s=a&&a.querySelector('.why2');return !a||(s&&a.firstChild===s)}).length;
  const ttl=rows.filter(tr=>{const r=view[+tr.dataset.i],td=tr.querySelector('td.act1');const w=(r.why||[]).find(x=>x&&x[1]);return w&&!td.title.endsWith('למה: '+w[1])}).length;
  const vx=viewExportRows();
  return {ths,n:rows.length,mism,first,ttl,hdr:vx.aoa[0],noX:!!SCOL.why.noX,pick:colChoices('agenda'),track:t.dataset.track}});
 ok('«חריגים לטיפול»: מק״ט · דגם · תיאור · הפעולה הבאה (ובה «למה דחוף») — ואחריהם המספרים, בלי עמודה כפולה',JSON.stringify(A.ths.slice(0,4))==='["pn","model","desc","act"]'&&!A.ths.includes('why')&&!A.ths.includes('cat'),A.ths.join(','));
 ok(`«למה דחוף» = השורה הראשונה שהמנוע כתב לפריט, באפור אחרי הפעולה — בכל ${A.n} השורות שבחלון`,A.n>0&&A.mism===0&&A.first===0,A.mism+' לא תואמות · '+A.first+' לפני הפעולה');
 ok('…והמשפט המלא בבועית: הפעולה, ואחריה «למה:»',A.ttl===0,A.ttl+' בלי');
 /* מי שמחזיר את «למה דחוף» מהבורר — הסיבה יוצאת מתא הפעולה, ולא מופיעה פעמיים */
 const R=await p.evaluate(()=>{const d=SCOL_DEF.agenda.slice();d.splice(d.indexOf('act'),0,'why');colSaveSet('agenda',d);setMode('home');
  const t=document.getElementById('tbl'),o={why:t.querySelectorAll('tbody td.why1').length,dup:t.querySelectorAll('tbody td.act1 .why2').length};
  colSaveSet('agenda',SCOL_DEF.agenda.slice());setMode('home');o.back=t.querySelectorAll('tbody td.act1 .why2').length;return o});
 ok('«למה דחוף» שהוחזרה מהבורר — עמודה משלה, והסיבה יוצאת מתא הפעולה (לא פעמיים)',R.why>0&&R.dup===0&&R.back>0,JSON.stringify(R));
 ok('«למה דחוף» במסך בלבד — לא בגיליון «התצוגה»',A.noX&&!A.hdr.includes('למה דחוף'),A.hdr.join(' | '));
 ok('גיליון «התצוגה» (שינוי מאושר): בלי «סיווג», «הפעולה הבאה» אחרי «תיאור»',
  JSON.stringify(A.hdr)==='["מק״ט","דגם","תיאור","הפעולה הבאה","מלאי","דרישת לקוח","בדרך (למידע)","חוסר חזוי","שווי","ותק"]',A.hdr.join(' | '));
 ok('«סיווג» ו«למה דחוף» מוצעים בבורר העמודות',A.pick.includes('cat')&&A.pick.includes('why'),'');
 /* «חוסר חזוי» — אפור בתור החריגים, אדום כמו קודם במסך אחר */
 const C=await p.evaluate(()=>{const tok=v=>{const d=document.createElement('i');d.style.color=getComputedStyle(document.documentElement).getPropertyValue(v);document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c};
  const red=tok('--critical');const col=()=>{const s=document.querySelector('#tbl tbody td[data-ck="miss"] .stake.qty:not(.nil)');return s?[getComputedStyle(s).color,getComputedStyle(s).fontWeight]:null};
  setMode('home');const h=col();setMode('today');const o=col();setMode('home');return {red,h,o}});
 ok('«חוסר חזוי» בתור החריגים — לא אדום ולא מודגש',C.h&&C.h[0]!==C.red&&+C.h[1]<600,JSON.stringify(C));
 ok('…ובמסך «חוסרים ולקוחות» — כמו שהיה (אדום)',!C.o||C.o[0]===C.red,JSON.stringify(C.o));
 /* רוחבים: בלי גלישה, והמשפט נכנס בשלמותו בשורות של הקבוצה הראשונה */
 for(const [w,h] of [[1366,768],[1440,900],[1920,1080]]){await p.setViewportSize({width:w,height:h});
  const W=await p.evaluate(()=>{setMode('home');const box=document.querySelector('#w_queue .rows');const cells=[...document.querySelectorAll('#tbl tbody td.act1 .a1')];
   const hs=[...new Set([...document.querySelectorAll('#tbl tbody tr[data-i]')].map(r=>Math.round(r.getBoundingClientRect().height)))];
   return {over:box.scrollWidth-box.clientWidth,cut:cells.filter(s=>s.scrollWidth>s.clientWidth+1||s.scrollHeight>s.clientHeight+1).length,n:cells.length,hs}});
  ok(`${w} · הטבלה לא גולשת, הפעולה ו«למה דחוף» נכנסים בשלמותם, והשורות 28px`,W.hs.join()==='28'&&W.over<=0&&W.n>0&&W.cut===0,JSON.stringify(W));
  await p.click('#tbl tbody tr[data-i] td[data-ck="desc"]');await p.waitForTimeout(400);
  const D=await p.evaluate(()=>{const box=document.querySelector('#w_queue .rows');return {push:document.body.classList.contains('push'),over:box.scrollWidth-box.clientWidth}});
  ok(`${w} · עם כרטיס פתוח — הטבלה לא גולשת`,D.over<=0,JSON.stringify(D));
  await p.keyboard.press('Escape');await p.waitForTimeout(200)}
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(bad?`\n${bad} FAIL`:'\nכל הבדיקות עברו');process.exit(bad?1:0)})();
