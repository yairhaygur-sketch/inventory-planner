/* ============ TODAY1 — הרשימה נפתחת מיד אחרי טעינה, עם ארבעה טאבים דקים (אושר 3.12: «מהראשון כן») ============
   · אחרי טעינת דוח: תור «חריגים לטיפול» פתוח, בלי מסך הלוחות.
   · מעל הרשימה ארבעה טאבים לפי פעולה; המונה בכל טאב = navCount (אותו מונה כמו בלוחות).
   · לחיצה מחליפה את הרשימה באותו מסך; הטאב הפעיל מסומן; המסילה ממשיכה לעבוד.
   · בטלפון אין יעד; בתצוגת התנועות הטאבים מוסתרים. תצוגה בלבד. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1366,height:768}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML);await p.evaluate(()=>localStorage.clear());await p.reload();
 const pre=await p.evaluate(()=>document.getElementById('qtabs').hidden);
 ok('לפני טעינה: אין טאבים',pre===true,String(pre));
 await p.setInputFiles('#f',XL);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(400);
 const A=await p.evaluate(()=>{const tb=[...document.querySelectorAll('#qtabs [data-qtab]')];
  return {doors:!document.getElementById('doorsHome').hidden,mode,rows:document.querySelectorAll('#tbl tbody tr[data-i]').length,
   keys:tb.map(x=>x.dataset.qtab),txt:tb.map(x=>x.querySelector('.t').textContent),
   nums:tb.map(x=>[+x.querySelector('.n').textContent.replace(/\D/g,''),navCount(x.dataset.qtab).n]),on:tb.filter(x=>x.classList.contains('on')).map(x=>x.dataset.qtab)}});
 ok('אחרי טעינה: תור «חריגים לטיפול» פתוח, יש שורות, ואין מסך לוחות',!A.doors&&A.mode==='home'&&A.rows>0,JSON.stringify({d:A.doors,m:A.mode,r:A.rows}));
 /* FIX4 §2 (4.12, אושר): «לעקוב אחרי רכש» ← «לזרז ספקים» — הטאב פותח את תור הזירוזים; «רכש פתוח» נשאר תצוגה נפרדת */
 ok('ארבעה טאבים לפי פעולה, בסדר הזה',JSON.stringify(A.txt)==='["לטפל בחריגים","לזרז ספקים","לעדכן פרמטרים","לבדוק עודפים"]'&&JSON.stringify(A.keys)==='["home","follow","month","cap"]',A.txt.join(' | '));
 ok('המונה בכל טאב = navCount',A.nums.every(([a,c])=>a===c),JSON.stringify(A.nums));
 ok('הטאב הפעיל: «לטפל בחריגים»',JSON.stringify(A.on)==='["home"]',A.on.join(','));
 for(const k of ['follow','month','cap','home']){await p.click(`[data-qtab="${k}"]`);await p.waitForTimeout(150);
  const B=await p.evaluate(()=>({mode,on:[...document.querySelectorAll('#qtabs .qtab.on')].map(x=>x.dataset.qtab),rail:(document.querySelector('#tabs .tab.sel')||{}).dataset||{}}));
  ok(`לחיצה על «${k}» → אותה רשימה כמו במסילה, והטאב מסומן`,B.mode===k&&B.on.length===1&&B.on[0]===k,JSON.stringify({m:B.mode,on:B.on}))}
 /* תת-מסלול באותו תחום שומר את הטאב */
 const C=await p.evaluate(()=>{const sub=(SUBNAV.cap||[]).map(x=>x[0]).find(x=>x!=='@'&&x!=='cap'&&MODESET[x]);if(!sub)return {skip:true};setMode(sub);
  return {sub,on:[...document.querySelectorAll('#qtabs .qtab.on')].map(x=>x.dataset.qtab)}});
 ok('תת-מסלול בתוך «מלאי עודף ומת» — הטאב «לבדוק עודפים» נשאר מסומן',C.skip||JSON.stringify(C.on)==='["cap"]',JSON.stringify(C));
 /* מסך שאינו אחד הארבעה — אף טאב לא מסומן, והטאבים נשארים */
 const D=await p.evaluate(()=>{setMode('catalog');return {hid:document.getElementById('qtabs').hidden,on:document.querySelectorAll('#qtabs .qtab.on').length}});
 ok('בקטלוג: הטאבים נשארים, אף אחד לא מסומן',!D.hid&&D.on===0,JSON.stringify(D));
 /* גובה וגלישה */
 for(const w of [1366,1440,1920]){await p.setViewportSize({width:w,height:800});await p.evaluate(()=>setMode('home'));
  const E=await p.evaluate(()=>{const q=document.getElementById('qtabs');return {h:Math.round(q.getBoundingClientRect().height),over:q.scrollWidth-q.clientWidth}});
  ok(`${w} · הטאבים דקים (≤36px) ולא גולשים`,E.h>0&&E.h<=36&&E.over<=0,JSON.stringify(E))}
 /* מקלדת: הטאבים הם כפתורים — Tab מגיע אליהם ו-Enter מפעיל */
 await p.focus('[data-qtab="month"]');await p.keyboard.press('Enter');await p.waitForTimeout(150);
 ok('Enter על טאב ממוקד מחליף רשימה',await p.evaluate(()=>mode)==='month');
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(bad?`\n${bad} FAIL`:'\nכל הבדיקות עברו');process.exit(bad?1:0)})();
