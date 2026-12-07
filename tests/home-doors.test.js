/* ============ HOME_DOORS — מסך «ככה נראה היום» (אושר 2.12, «ארבע דלתות», בהדרגה) ============
   · TODAY1 (3.12, אושר): אחרי טעינה נפתחת הרשימה («חריגים לטיפול») עם טאבים דקים; מסך הלוחות
     נפתח בלחיצה על «Inventory Planner», או בכל טעינה למי שסימן זאת בו. לא ב-?nobrief ולא בתצוגת 4 הנושאים.
   · ארבעה לוחות; המספר בכל לוח = navCount של אותו תחום (המונה במסילה).
   · לחיצה על לוח → אותה רשימה קיימת, והמסך נסגר. «ישר לרשימה» ו-Esc סוגרים.
   · לחיצה על «Inventory Planner» פותחת אותו שוב; «לפתוח תמיד ישר לרשימה» נשמר.
   · המסכים שמאחוריו לא השתנו. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const errs=[];
 const open=async q=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HTML+(q||''));await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});await p.reload();
  await p.setInputFiles('#f',XL);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(300);return p};
 /* ?nobrief — אין מסך פתיחה (הבדיקות האחרות נשענות על זה) */
 {const p=await open('?nobrief=1');
  ok('?nobrief: אין מסך פתיחה',await p.evaluate(()=>document.getElementById('doorsHome').hidden));await p.close()}
 /* טעינה רגילה */
 const p=await open('');
 const L=await p.evaluate(()=>({doors:!document.getElementById('doorsHome').hidden,mode,tabs:!document.getElementById('qtabs').hidden}));
 ok('TODAY1 · אחרי טעינה: הרשימה פתוחה («חריגים לטיפול») עם הטאבים, בלי מסך הלוחות',!L.doors&&L.mode==='home'&&L.tabs,JSON.stringify(L));
 await p.click('.top .brand');await p.waitForTimeout(150);
 const A=await p.evaluate(()=>{const el=document.getElementById('doorsHome');const ds=[...el.querySelectorAll('[data-door]')];
  return {vis:!el.hidden,keys:ds.map(d=>d.dataset.door),nums:ds.map(d=>[d.dataset.door,+d.querySelector('.dh-n').textContent.replace(/\D/g,''),navCount(d.dataset.door).n]),
   big:ds[0]&&ds[0].classList.contains('d1'),cover:(()=>{const r=el.getBoundingClientRect();return r.width>=innerWidth-2&&r.bottom>=innerHeight-2})()}});
 ok('בלחיצה על «Inventory Planner»: המסך פתוח ומכסה את אזור העבודה',A.vis&&A.cover,JSON.stringify(A));
 ok('ארבעה לוחות: חריגים · זירוז ספקים · פרמטרים · עודף — הראשון הגדול',JSON.stringify(A.keys)==='["home","follow","month","cap"]'&&A.big,A.keys.join(','));
 ok('המספר בכל לוח = המונה במסילה (navCount)',A.nums.every(([,a,c])=>a===c),JSON.stringify(A.nums));
 /* לחיצה על לוח */
 const B=await p.evaluate(()=>{document.querySelector('[data-door="month"]').click();return {hid:document.getElementById('doorsHome').hidden,mode}});
 ok('לחיצה על «פרמטרים» → מסך פרמטרי תכנון, והמסך נסגר',B.hid&&B.mode==='month',JSON.stringify(B));
 /* פתיחה מחדש בלחיצה על שם הכלי, וסגירה ב-Esc */
 await p.click('.top .brand');await p.waitForTimeout(150);
 const C1=await p.evaluate(()=>!document.getElementById('doorsHome').hidden);
 await p.keyboard.press('Escape');
 const C2=await p.evaluate(()=>({hid:document.getElementById('doorsHome').hidden,mode}));
 ok('לחיצה על «Inventory Planner» פותחת שוב; Esc סוגר ולא מחליף מסך',C1&&C2.hid&&C2.mode==='month',JSON.stringify(C2));
 /* «ישר לרשימה» */
 await p.click('.top .brand');await p.click('#dhSkip');
 ok('«ישר לרשימה» סוגר',await p.evaluate(()=>document.getElementById('doorsHome').hidden));
 /* העדפה (TODAY1 — הפוכה): לפתוח את מסך הלוחות בכל טעינה */
 await p.click('.top .brand');await p.check('#dhPref');await p.click('#dhSkip');
 await p.setInputFiles('#f',XL);await p.waitForTimeout(400);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(300);
 const D=await p.evaluate(()=>({hid:document.getElementById('doorsHome').hidden,pref:localStorage.getItem('planner_doors_onload_v1')}));
 ok('«לפתוח את המסך הזה בכל טעינה» נשמר — טעינה נוספת פותחת את המסך',!D.hid&&D.pref==='1',JSON.stringify(D));
 await p.keyboard.press('Escape');await p.click('.top .brand');
 ok('…והלחיצה על שם הכלי עדיין פותחת אותו',await p.evaluate(()=>!document.getElementById('doorsHome').hidden));
 await p.close();
 /* תצוגת 4 הנושאים — בלי מסך פתיחה */
 {const q=await open('?topics');
  ok('תצוגת 4 הנושאים: אין מסך פתיחה',await q.evaluate(()=>document.getElementById('doorsHome').hidden));await q.close()}
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(`\n${out.length-bad}/${out.length}`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
