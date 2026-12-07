/* ============ CRIT-5/6/7 — מצב, מסכים ריקים, סינון, כרטיס, «מאז הדוח הקודם» (אושר 2.12) ============
   · שבב מצב הדוח קצר («900 פריטים» כשהמשוואה מסתדרת) ואינו גולש.
   · מסך ריק נותן פעולה: «טען דוח ETA» / «נקה סינון». «הזמנות רכש באיחור» בלי ETA — «—», לא 0.
   · Esc ומעבר מסך סוגרים את מגירת הסינון במחשב.
   · בכרטיס: «לקוח» אינו אדום (רק «פער»), והכותרת נעוצה בגלילה.
   · «מאז הדוח הקודם» בראש «חריגים לטיפול»: רק כשיש העלאה קודמת; סינון תצוגה בלבד. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname;
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1366,height:768}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML+'?nobrief=1');await p.evaluate(()=>localStorage.clear());await p.reload();
 const load=async f=>{await p.setInputFiles('#f',path.join(SD,f));await p.waitForTimeout(400);
  await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000})};
 await load('zmrp-demo.xlsx');
 /* העלאה ראשונה: אין «קודם» */
 const F=await p.evaluate(()=>{setMode('home');return {hidden:document.getElementById('mrRow').hidden,n:document.querySelectorAll('#mrRow [data-chg]').length}});
 ok('העלאה ראשונה: אין שורת «מאז הדוח הקודם»',F.hidden&&F.n===0,JSON.stringify(F));
 /* שבב המצב */
 await p.waitForTimeout(300);
 const Z=await p.evaluate(()=>{const z=document.getElementById('zchip'),top=document.querySelector('.top');
  return {t:z.textContent,over:Math.round(top.scrollWidth-top.clientWidth),cut:z.scrollWidth>z.clientWidth+1}});
 ok('שבב המצב: «900 פריטים», בלי «מהכותרת/מהנתונים», בלי גלישה',/900 פריטים/.test(Z.t)&&!/מהכותרת|מהנתונים/.test(Z.t)&&Z.over===0,`${Z.t} · ${Z.over}`);
 /* מסך ריק: «הזמנות רכש באיחור» בלי ETA */
 const E=await p.evaluate(()=>{setMode('line');const bd=document.querySelector('#railsub [data-nav="stale"] .bdg');
  const nav={txt:bd.textContent.trim(),cnt:bd.dataset.count,title:bd.title};setMode('stale');
  const e=document.querySelector('#tbl td.empty');return {nav,eta:!!ETA,txt:e?e.textContent:'',btn:!!(e&&e.querySelector('label.emptyact[for="fe"]'))}});
 ok('בלי ETA: המונה של «הזמנות רכש באיחור» הוא «—» עם הסבר (data-count נשאר)',!E.eta&&E.nav.txt==='—'&&E.nav.cnt==='0'&&/אין דוח ETA/.test(E.nav.title),JSON.stringify(E.nav));
 ok('המסך הריק נותן «טען דוח ETA»',E.btn&&/לא נטען דוח ETA/.test(E.txt),E.txt.slice(0,60));
 /* Esc סוגר את הסינון; מעבר מסך במסילה סוגר אותו */
 const open=()=>p.evaluate(()=>{if(LAYOUT.hidden.includes('filters'))document.getElementById('filtBtn').click();return !LAYOUT.hidden.includes('filters')});
 await p.evaluate(()=>setMode('catalog'));const o1=await open();
 await p.evaluate(()=>document.activeElement&&document.activeElement.blur());await p.keyboard.press('Escape');
 const c1=await p.evaluate(()=>LAYOUT.hidden.includes('filters'));
 ok('Esc סוגר את מגירת הסינון במחשב',o1&&c1,`${o1} · ${c1}`);
 const o2=await open();await p.evaluate(()=>document.querySelector('#tabs .navtab[data-nav="month"]').click());
 const c2=await p.evaluate(()=>LAYOUT.hidden.includes('filters'));
 ok('מעבר מסך במסילה סוגר את מגירת הסינון',o2&&c2,`${o2} · ${c2}`);
 /* כרטיס: לקוח בדיו, פער באדום; כותרת נעוצה */
 const K=await p.evaluate(async()=>{setMode('today');detail(currentRows()[0]);await new Promise(r=>setTimeout(r,250));
  const c=document.querySelector('#detail .cs.c b'),g=document.querySelector('#detail .cs.g b');
  const body=getComputedStyle(document.body);const h=document.querySelector('#detail .ohead'),sc=h.closest('.wbody');
  const y0=h.getBoundingClientRect().top;sc.scrollTop=600;await new Promise(r=>setTimeout(r,80));
  const tabs=document.getElementById('dtabs').getBoundingClientRect();
  return {c:c&&getComputedStyle(c).color,g:g&&getComputedStyle(g).color,ink:body.getPropertyValue('--ink').trim(),
   y0,y1:h.getBoundingClientRect().top,st:sc.scrollTop,hb:h.getBoundingClientRect().bottom,tt:tabs.top}});
 const hex=c=>c&&('#'+c.match(/\d+/g).slice(0,3).map(x=>(+x).toString(16).padStart(2,'0')).join('')).toLowerCase();
 ok('כרטיס: «לקוח» בדיו, «פער» לא',hex(K.c)===K.ink.toLowerCase()&&hex(K.g)!==K.ink.toLowerCase(),`${K.c} · ${K.g}`);
 ok('כרטיס: הכותרת נעוצה בגלילה, והלשוניות מתחתיה ולא עליה',K.st>100&&Math.abs(K.y1-K.y0)<2&&K.tt>=K.hb-1,JSON.stringify(K));
 /* העלאה שנייה: «מאז הדוח הקודם» */
 await p.evaluate(()=>closeDetail());await load('zmrp-demo-day2.xlsx');
 const H=await p.evaluate(()=>{setMode('home');const row=document.getElementById('mrRow');
  const want=decisionList(track).filter(r=>r.hNew).length,nav0=navCount('home').n,all=currentRows().length;
  const btn=row.querySelector('[data-chg="new"]');const n=btn?+btn.querySelector('b').textContent.replace(/\D/g,''):-1;if(btn)btn.click();
  const got=currentRows(),nav1=navCount('home').n;const back=(row.querySelector('[data-chg=""]').click(),currentRows().length);
  setMode('today');setMode('home');const reset=CHG;
  return {vis:!row.hidden,n,want,got:got.length,allNew:got.every(r=>r.hNew),nav0,nav1,all,back,reset}});
 ok('העלאה שנייה: השורה מופיעה, «נכנסו לתור» = הפריטים החדשים',H.vis&&H.n===H.want&&H.want>0,JSON.stringify(H));
 ok('לחיצה מצמצמת לחדשים בלבד; «הכל» מחזיר',H.got===H.want&&H.allNew&&H.back===H.all,`${H.got} · ${H.back}/${H.all}`);
 ok('המונה במסילה לא זז, והסינון מתאפס במעבר מסך',H.nav0===H.nav1&&H.reset==='',`${H.nav0} · ${H.nav1} · «${H.reset}»`);
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(`\n${out.length-bad}/${out.length}`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
