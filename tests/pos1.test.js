/* ============ POS1 — כל רשימה זוכרת איפה עזבת אותה (צעד 2 בהצעת «לטיפול היום», 3.12) ============
   מתוך ההצעה: «הכרטיס נשאר; נסגר במעבר תור, והסינון והמיקום נשמרים כשחוזרים לתור».
   · מעבר בין הרשימות סוגר את הכרטיס.
   · חזרה לרשימה: אותה שורה בראש החלון (אותו מק״ט ואותו היסט), השורה שעמדת עליה מסומנת, ו-Enter פותח אותה.
   · ביקור ראשון ברשימה ודוח חדש מתחילים מראש הרשימה. היה: הגלילה של המסך הקודם, ורשימה חדשה נפתחה באמצע.
   · חיצי המסילה במקלדת חוזרים לשורה שעמדת עליה.
   · פריט שיצא מהרשימה בינתיים מחזיר לראש, בלי שגיאה.
   · ללא שינוי: שבבי הרשימה מתאפסים ביציאה (UX4, CRIT-7), והמונים לא זזים. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx'),XL2=path.join(SD,'zmrp-demo-day2.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1366,height:768}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML+'?nobrief=1');await p.evaluate(()=>localStorage.clear());await p.reload();
 const load=async f=>{await p.setInputFiles('#f',f);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(400)};
 await load(XL);
 /* עזרים בתוך הדף: השורה שבראש החלון, השורה המסומנת, ומעבר דרך הטאבים כמו משתמש */
 await p.evaluate(()=>{
  window.__w=ms=>new Promise(r=>setTimeout(r,ms));
  window.__box=()=>document.querySelector('#tbl').closest('.rows');
  window.__top=()=>{const s=VL.tbl,bt=s.box.getBoundingClientRect().top;
   for(const tr of s.nodes){if(tr.dataset.i==null)continue;const r=tr.getBoundingClientRect();
    if(r.bottom>bt)return {pn:s.view[+tr.dataset.i].pn,off:Math.round(r.top-bt)}}return null};
  window.__sel=()=>{const s=VL.tbl;return s&&s.sel>=0&&s.view[s.sel]?s.view[s.sel].pn:null};
  window.__selTr=()=>{const tr=document.querySelector('#tbl tbody tr.sel[data-i]');return tr?VL.tbl.view[+tr.dataset.i].pn:null};
  window.__tab=async k=>{document.querySelector(`#qtabs [data-qtab="${k}"]`).click();await __w(400)};
  window.__pickVisible=async()=>{const bt=__box().getBoundingClientRect().top;
   const tr=[...document.querySelectorAll('#tbl tbody tr[data-i]')].find(x=>x.getBoundingClientRect().top>bt+90);
   tr.click();await __w(300);return VL.tbl.view[+tr.dataset.i].pn};
  window.__key=async k=>{document.body.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));await __w(450)};
  window.__dopen=()=>document.body.classList.contains('dopen')});
 const navs=()=>p.evaluate(()=>['home','follow','month','cap'].map(k=>navCount(k).n).join(','));
 const nav0=await navs();

 /* 1 · «חריגים»: גלילה, שורה נבחרת, כרטיס פתוח. מעבר ל«עודפים» — ביקור ראשון */
 const A=await p.evaluate(async()=>{setMode('home');await __w(300);__box().scrollTop=1500;await __w(300);
  const pn=await __pickVisible();const top=__top(),dopen=__dopen();
  await __tab('cap');
  return {pn,top,dopen,n:currentRows().length,capDopen:__dopen(),capTop:__box().scrollTop,mode}});
 ok('נקודת מוצא: ב«חריגים» הכרטיס פתוח על שורה באמצע הרשימה',A.dopen&&!!A.pn&&A.top&&A.top.pn,JSON.stringify(A.top));
 ok('מעבר לרשימה אחרת סוגר את הכרטיס',A.mode==='cap'&&!A.capDopen,A.mode);
 ok('ביקור ראשון ב«עודפים»: מראש הרשימה (היה: הגלילה של «חריגים»)',A.n>40&&A.capTop===0,`${A.n} שורות · scrollTop ${A.capTop}`);

 /* 2 · גם ב«עודפים» גוללים ובוחרים, וחוזרים ל«חריגים» */
 const B=await p.evaluate(async()=>{__box().scrollTop=700;await __w(300);const pn=await __pickVisible();const top=__top();
  await __tab('home');
  return {pn,top,h:{top:__top(),sel:__sel(),selTr:__selTr(),dopen:__dopen()}}});
 ok('חזרה ל«חריגים»: אותה שורה בראש החלון, באותו מקום',B.h.top&&B.h.top.pn===A.top.pn&&Math.abs(B.h.top.off-A.top.off)<=2,
  `לפני ${JSON.stringify(A.top)} · אחרי ${JSON.stringify(B.h.top)}`);
 ok('והשורה שעמדת עליה מסומנת',B.h.sel===A.pn&&B.h.selTr===A.pn,`${B.h.sel===A.pn} · ${B.h.selTr===A.pn}`);
 ok('הכרטיס לא נפתח מעצמו בחזרה',!B.h.dopen,String(B.h.dopen));
 const E=await p.evaluate(async()=>{await __key('Enter');const r={dopen:__dopen(),pn:CURRENT_DETAIL&&CURRENT_DETAIL.pn};closeDetail();await __w(200);return r});
 ok('Enter פותח את השורה שעמדת עליה, ולא את הראשונה',E.dopen&&E.pn===A.pn,String(E.pn===A.pn));
 const C=await p.evaluate(async()=>{await __tab('cap');return {top:__top(),sel:__sel()}});
 ok('וחזרה ל«עודפים»: גם שם המיקום והשורה',C.top&&C.top.pn===B.top.pn&&Math.abs(C.top.off-B.top.off)<=2&&C.sel===B.pn,
  `לפני ${JSON.stringify(B.top)} · אחרי ${JSON.stringify(C.top)}`);

 /* 3 · חיצי המסילה במקלדת: עם הכרטיס פתוח, ואחרי סגירה ב-✕ */
 const K=await p.evaluate(async()=>{const go=async()=>{await __key('ArrowLeft');const away=mode;await __key('ArrowRight');
   return {away,back:mode,dopen:__dopen(),cd:CURRENT_DETAIL&&CURRENT_DETAIL.pn}};
  await __tab('home');const pn=await __pickVisible();const a=await go();
  document.getElementById('dclose').click();await __w(200);CURRENT_DETAIL=null;const b=await go();
  closeDetail();return {pn,a,b}});
 ok('חיצי המסילה, כרטיס פתוח: יציאה וחזרה פותחות את השורה שעמדת עליה',K.a.away!=='home'&&K.a.back==='home'&&K.a.dopen&&K.a.cd===K.pn,`${K.a.away} → ${K.a.back} · ${K.a.cd===K.pn}`);
 ok('וגם אחרי שהכרטיס נסגר ב-✕',K.b.back==='home'&&K.b.dopen&&K.b.cd===K.pn,`${K.b.away} → ${K.b.back} · ${K.b.cd===K.pn}`);
 /* מי שגלל הרחק מהשורה חוזר למקום שגלל אליו. השורה עצמה עדיין זכורה, ו-Enter פותח אותה */
 const F=await p.evaluate(async()=>{await __tab('home');__box().scrollTop=400;await __w(300);const pn=await __pickVisible();
  __box().scrollTop=2400;await __w(300);const top=__top();await __tab('cap');await __tab('home');
  const back=__top(),sel=__sel();await __key('Enter');const r={pn,top,back,sel,cd:CURRENT_DETAIL&&CURRENT_DETAIL.pn};closeDetail();await __w(150);return r});
 ok('גללת הרחק מהשורה: החזרה היא למקום שגללת אליו, לא לשורה',F.back&&F.top&&F.back.pn===F.top.pn&&Math.abs(F.back.off-F.top.off)<=2,
  `לפני ${JSON.stringify(F.top)} · אחרי ${JSON.stringify(F.back)}`);
 ok('והשורה עדיין זכורה: Enter גולל אליה ופותח אותה',F.sel===F.pn&&F.cd===F.pn,`${F.sel===F.pn} · ${F.cd===F.pn}`);

 /* 4 · פריט שיצא מהרשימה בינתיים: חיפוש שמשאיר שורה אחרת. אין עוגן, ולכן מראש הרשימה */
 const G=await p.evaluate(async()=>{await __tab('home');__box().scrollTop=1500;await __w(300);const anc=__top().pn;
  const other=currentRows().find(r=>r.pn!==anc);await __tab('follow');
  const q=document.getElementById('q');q.value=String(other.pn);q.dispatchEvent(new Event('input',{bubbles:true}));await __w(900);
  await __tab('home');const r={n:currentRows().length,st:__box().scrollTop,sel:__sel()};
  document.getElementById('fclr').click();await __w(400);return r});
 ok('פריט שיצא מהרשימה: מראש הרשימה, בלי סימון ובלי שגיאה',G.n===1&&G.st===0&&G.sel===null,JSON.stringify(G));

 /* 5 · ללא שינוי: שבב «סיבה» מתאפס ביציאה (UX4), והמונים לא זזו */
 const M=await p.evaluate(async()=>{await __tab('month');const all=currentRows().length;
  const b=[...document.querySelectorAll('#mrRow [data-mr]')].find(x=>x.dataset.mr&&!x.disabled);b.click();await __w(300);
  const n1=currentRows().length,k=MREASON;await __tab('home');await __tab('month');
  return {all,n1,k,mr:MREASON,n2:currentRows().length,nav:navCount('month').n}});
 ok('ללא שינוי: שבב «סיבה» מתאפס כשיוצאים מהמסך (UX4)',M.k&&M.n1<M.all&&M.mr===''&&M.n2===M.all&&M.n2===M.nav,JSON.stringify(M));
 ok('המונים בטאבים לא זזו מכל המעברים',await navs()===nav0,nav0);

 /* 6 · דוח חדש: הזיכרון מתנקה והרשימה נפתחת מראשה */
 await p.evaluate(async()=>{await __tab('home');__box().scrollTop=1500;await __w(300);await __tab('cap');__box().scrollTop=700;await __w(300)});
 await load(XL2);
 const L=await p.evaluate(async()=>{const mem=typeof QMEM==='undefined'?-1:Object.keys(QMEM).length,st=__box().scrollTop,m=mode;
  await __tab(m==='home'?'cap':'home');const st2=__box().scrollTop;return {mem,st,m,st2}});
 ok('דוח חדש: אין זיכרון מהדוח הקודם, והרשימה נפתחת מראשה',L.mem===0&&L.st===0,JSON.stringify(L));
 ok('ורשימה שגללת בדוח הקודם נפתחת גם היא מראשה',L.st2===0,String(L.st2));

 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(`\n${out.length-bad}/${out.length}`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
