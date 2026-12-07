/* ============ FIX4 §2 + §3 (בקשת המעתד 4.12, אושר) — הדשבורד הראשי ============
   §2 · הטאב העליון שפותח את תור הזירוזים נקרא «לזרז ספקים» (היה «לעקוב אחרי רכש»). «רכש פתוח» נשאר תצוגה
        נפרדת עם המונה שלו. תור זירוזים ריק בלי דוח ETA — שתי שורות נפרדות: «אין פריטים לזירוז», ו«לא ניתן
        לבדוק איחורים בלי דוח ETA». שום דבר שנקרא «0 איחורים». כללי הספירה לא השתנו.
   §3 · מעבר לטאב, לתור או למסך אחר סוגר את כרטיס המק״ט ומאפס את הבחירה. החיפוש והסינון נשארים.
   תרחישי הקבלה, על ההדגמה המובנית: 0 לזירוז ו-23 ברכש פתוח; DEMO-1007 בחריגים ← «לזרז ספקים». */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,ETAX=path.join(SD,'zmrp-demo-eta.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});const errs=[];
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.join(SD,'..','index.html')+'?nobrief=1');await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});await p.reload();
 await p.waitForFunction(()=>typeof XLSX!=='undefined'&&XLSX.read,null,{timeout:60000});
 await p.evaluate(()=>demoStart());
 await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length&&!LOADJOB&&DEMO,null,{timeout:120000});await p.waitForTimeout(500);
 const T=s=>(s||'').replace(/\s+/g,' ').trim();

 /* ======================= §2 ======================= */
 const A=await p.evaluate(()=>{const tb=[...document.querySelectorAll('#qtabs [data-qtab]')];
  return {txt:tb.map(x=>x.querySelector('.t').textContent),keys:tb.map(x=>x.dataset.qtab),nums:tb.map(x=>[+x.querySelector('.n').textContent.replace(/\D/g,''),navCount(x.dataset.qtab).n]),
   rail:(document.querySelector('#tabs [data-nav="line"]')||{}).innerText||'',line:navCount('line').n,follow:navCount('follow').n}});
 ok('§2 הטאב העליון נקרא «לזרז ספקים» (במקום «לעקוב אחרי רכש»), באותו מקום ואותו תור',JSON.stringify(A.txt)==='["לטפל בחריגים","לזרז ספקים","לעדכן פרמטרים","לבדוק עודפים"]'&&A.keys[1]==='follow',A.txt.join(' | '));
 ok('§2 ההדגמה: 0 לזירוז בטאב, ו-23 ב«מעקב רכש» (רכש פתוח) במסילה — שני מונים נפרדים, כל אחד = navCount',
  A.nums.every(([a,c])=>a===c)&&A.follow===0&&A.line===23&&/23/.test(A.rail)&&/מעקב רכש/.test(A.rail),JSON.stringify({nums:A.nums,rail:T(A.rail)}));
 await p.click('#qtabs [data-qtab="follow"]');await p.waitForTimeout(300);
 const B=await p.evaluate(()=>{const td=document.querySelector('#tbl td.empty'),e1=td&&td.querySelector('.fe1'),e2=td&&td.querySelector('.fe2');
  const r1=e1&&e1.getBoundingClientRect(),r2=e2&&e2.getBoundingClientRect();
  return {mode,sub:[...document.querySelectorAll('#railsub [data-nav]')].map(x=>[x.dataset.nav,x.innerText]),
   all:td?td.innerText:'',e1:e1?e1.textContent:'',e2:e2?e2.textContent:'',btn:!!(e2&&e2.querySelector('label[for="fe"]')),btnW:e2&&e2.querySelector('label[for="fe"]')?Math.round(e2.querySelector('label[for="fe"]').getBoundingClientRect().width):0,tdW:td?Math.round(td.getBoundingClientRect().width):0,
   apart:!!(r1&&r2&&r2.top>=r1.bottom),disp:[e1&&getComputedStyle(e1).display,e2&&getComputedStyle(e2).display],grp:document.querySelectorAll('#tbl tr.grp').length,
   rows:document.querySelectorAll('#tbl tbody tr[data-i]').length}});
 const sub=Object.fromEntries(B.sub.map(([k,v])=>[k,T(v)]));
 ok('§2 בתת-הניווט: «הזמנות רכש פתוחות 23», «זירוז ספקים 0», ו«הזמנות רכש באיחור —» (בלי ETA — לא 0)',
  sub.line==='הזמנות רכש פתוחות 23'&&sub.follow==='זירוז ספקים 0'&&sub.stale==='הזמנות רכש באיחור —',JSON.stringify(sub));
 ok('§2 תור זירוזים ריק בלי ETA: «אין פריטים לזירוז» בשורה אחת, ו«לא ניתן לבדוק איחורים בלי דוח ETA» בשורה נפרדת מתחתיה',
  B.mode==='follow'&&!B.rows&&B.e1==='אין פריטים לזירוז'&&B.e2.startsWith('לא ניתן לבדוק איחורים בלי דוח ETA')&&B.apart&&B.disp.join()==='block,block',JSON.stringify({e1:B.e1,e2:B.e2.slice(0,60),apart:B.apart}));
 ok('§2 …עם כפתור לטעינת דוח ETA (כפתור, לא פס לכל הרוחב), ובלי שום ניסוח של «0 איחורים» או קבוצות ריקות',B.btn&&B.btnW>0&&B.btnW<200&&B.btnW<B.tdW/4&&!/0 איחורים|אין איחורים|אין הזמנות באיחור/.test(B.all)&&B.grp===0,T(B.all)+` · כפתור ${B.btnW}px מתוך ${B.tdW}px`);
 /* «רכש פתוח» — תצוגה נפרדת, 23 שורות */
 await p.click('#railsub [data-nav="line"]');await p.waitForTimeout(300);
 const L=await p.evaluate(()=>({mode,v:navSt().view.length,on:[...document.querySelectorAll('#qtabs .qtab.on')].map(x=>x.dataset.qtab)}));
 ok('§2 «הזמנות רכש פתוחות» נפתחת לחוד — 23 שורות',L.mode==='line'&&L.v===23,JSON.stringify(L));
 /* עם דוח ETA: אותו תור ריק, שורה אחת בלבד, ו«באיחור» הוא מספר אמיתי */
 await p.click('#railsub [data-nav="follow"]');await p.waitForTimeout(200);
 await p.setInputFiles('#fe',ETAX);await p.waitForFunction(()=>!!ETA,null,{timeout:60000});await p.waitForTimeout(400);
 const E=await p.evaluate(()=>{const td=document.querySelector('#tbl td.empty');
  return {mode,follow:navCount('follow').n,e1:td&&td.querySelector('.fe1')?td.querySelector('.fe1').textContent:'',e2:!!(td&&td.querySelector('.fe2')),
   stale:(document.querySelector('#railsub [data-nav="stale"]')||{}).innerText||'',st:localStorage.getItem('planner_eta_v1')}});
 ok('§2 עם דוח ETA ובלי פריטים לזירוז: רק «אין פריטים לזירוז», ו«הזמנות רכש באיחור» מקבל מספר',E.mode==='follow'&&E.follow===0&&E.e1==='אין פריטים לזירוז'&&!E.e2&&/הזמנות רכש באיחור \d/.test(T(E.stale)),JSON.stringify({e1:E.e1,e2:E.e2,stale:T(E.stale)}));
 ok('§2 (ההדגמה לא שמרה את דוח ה-ETA)',E.st===null);
 await p.evaluate(()=>{ETA=null;etaChip();render()});

 /* ======================= §3 ======================= */
 const D=()=>p.evaluate(()=>{const d=document.getElementById('detail'),T=s=>(s||'').replace(/\s+/g,' ').trim();
  return {mode,dopen:document.body.classList.contains('dopen'),cd:CURRENT_DETAIL?CURRENT_DETAIL.pn:null,sel:selIndex(),
   opos:[...d.querySelectorAll('.opos')].map(e=>e.textContent),txt:T(d.textContent).slice(0,40),live:[...d.querySelectorAll('[aria-live]')].map(e=>T(e.textContent)).join('|')}});
 const openPn=async pn=>{const i=await p.evaluate(pn=>navSt().view.findIndex(x=>x&&x.pn===pn),pn);
  await p.click(`#tbl tr[data-i="${i}"] td:nth-child(3)`);await p.waitForTimeout(350);return i};
 await p.click('#qtabs [data-qtab="home"]');await p.waitForTimeout(300);
 await openPn('DEMO-1007');const D0=await D();
 ok('§3 בחריגים: לחיצה על DEMO-1007 פותחת את הכרטיס, «1 מתוך 24»',D0.dopen&&D0.cd==='DEMO-1007'&&D0.opos.join()==='1 מתוך 24',JSON.stringify(D0));
 await p.click('#qtabs [data-qtab="follow"]');await p.waitForTimeout(400);const D1=await D();
 ok('§3 מעבר ל«לזרז ספקים»: הכרטיס נסגר, הבחירה מתאפסת, ואין «1 מתוך 24» (גם לא לקורא מסך)',
  D1.mode==='follow'&&!D1.dopen&&!D1.cd&&D1.sel===-1&&!D1.opos.length&&D1.txt==='בחר מק״ט מהרשימה'&&!/מתוך/.test(D1.live),JSON.stringify(D1));
 await p.evaluate(()=>document.getElementById('darkToggle').click());await p.waitForTimeout(300);const D2=await D();
 await p.evaluate(()=>document.getElementById('darkToggle').click());await p.waitForTimeout(200);
 ok('§3 החלפת מצב כהה אחרי המעבר אינה פותחת את הכרטיס הישן מחדש',!D2.dopen&&!D2.cd&&!D2.opos.length,JSON.stringify(D2));
 /* מעבר במסילה ובתת-הניווט — אותו דבר; כרטיס בתור החדש מונה את התור החדש */
 await p.click('#railsub [data-nav="line"]');await p.waitForTimeout(300);
 await p.click('#tbl tr[data-i="0"] td:nth-child(3)');await p.waitForTimeout(350);const D3=await D();
 ok('§3 כרטיס בתור החדש: «1 מתוך 23» — המספר של רכש פתוח',D3.dopen&&D3.opos.join()==='1 מתוך 23',JSON.stringify(D3.opos));
 await p.click('#railsub [data-nav="follow"]');await p.waitForTimeout(300);const D4=await D();
 ok('§3 מעבר בתת-הניווט («זירוז ספקים»): הכרטיס נסגר ומתאפס',!D4.dopen&&!D4.cd&&!D4.opos.length&&D4.txt==='בחר מק״ט מהרשימה',JSON.stringify(D4));
 await p.click('#tabs [data-nav="home"]');await p.waitForTimeout(300);await openPn('DEMO-1007');
 await p.click('#tabs [data-nav="cap"]');await p.waitForTimeout(300);const D5=await D();
 ok('§3 מעבר במסילה («מלאי עודף ומת»): הכרטיס נסגר ומתאפס',D5.mode==='cap'&&!D5.dopen&&!D5.cd&&!D5.opos.length,JSON.stringify(D5));
 /* החיפוש והסינון נשארים; חזרה לתור — הכרטיס סגור, המיקום (POS1) נזכר */
 await p.click('#qtabs [data-qtab="home"]');await p.waitForTimeout(300);
 await p.evaluate(()=>{setQuery('DEMO-100');closeSug()});await p.waitForTimeout(300);
 const n0=await p.evaluate(()=>navSt().view.length);
 await openPn('DEMO-1007');const D6=await D();
 await p.click('#qtabs [data-qtab="month"]');await p.waitForTimeout(300);const D7=await D();
 const q7=await p.evaluate(()=>({v:qEl('q').value,sq:!!SQ}));
 await p.click('#qtabs [data-qtab="home"]');await p.waitForTimeout(300);const D8=await D();
 const n8=await p.evaluate(()=>({n:navSt().view.length,v:qEl('q').value,at:navSt().view.findIndex(x=>x&&x.pn==='DEMO-1007')}));
 ok('§3 עם חיפוש פעיל: הכרטיס נסגר במעבר, והחיפוש נשאר — באותו ערך ובאותה רשימה בחזרה',
  D6.dopen&&!D7.dopen&&!D7.cd&&!D7.opos.length&&q7.v==='DEMO-100'&&q7.sq&&n8.v==='DEMO-100'&&n8.n===n0&&n0>0&&n0<24,JSON.stringify({n0,q7,n8}));
 ok('§3 בחזרה לחריגים: הכרטיס סגור, והשורה שעמדת עליה נזכרת (POS1)',!D8.dopen&&!D8.cd&&!D8.opos.length&&D8.sel===n8.at&&n8.at>=0,JSON.stringify({sel:D8.sel,at:n8.at}));
 await p.evaluate(()=>setQuery(''));
 /* באותו תור — כמו קודם: ✕ / Esc סוגרים, והשורה נשארת מסומנת */
 await openPn('DEMO-1007');await p.keyboard.press('Escape');await p.waitForTimeout(250);const D9=await D();
 ok('§3 באותו תור — Esc סוגר את הכרטיס כמו קודם',!D9.dopen,JSON.stringify(D9));

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,3).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.log(out.join('\n'));console.error(e);process.exit(1)});
