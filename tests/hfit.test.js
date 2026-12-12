/* ============ HFIT (4.12) — טבלה רחבה מהמסך מוותרת קודם על מה שלא נראה (תצוגה בלבד) ============
   בדוח האמיתי, ב-main, שלושה מסכים רחבים מהקופסה שלהם ב-1366: «חריגים לטיפול» 184px,
   «שינוי פרופיל MRP» 326px, «זירוז ספקים» 29px. בהדגמה — «חריגים לטיפול» ב-1280 (74px).
   1 · איפה שהטבלה נכנסת — שום דבר לא משתנה: 25 המסכים ב-1366, 1440 ו-1920, בלי גלישה ובלי hfit.
   2 · ב-1280 כפתורי השורה («העתק», «סמן כטופל») יוצאים מהזרימה, כמו במסך של 1240, והטבלה
       נכנסת. כל העמודות גלויות, המק״ט והמספרים לא נחתכים, השורות 28px, הכפתורים לחיצים
       בריחוף, ותג הדגמים ⧉ בתוך תא המק״ט ולא עליו.
   3 · כרטיס הפריט: אין גלישה כשהוא פתוח וגם לא אחרי שנסגר. גרירת רוחב עמודה: הרוחב של המשתמש
       קובע, והכפתורים לא נחתכים גם אחרי ציור מחדש.
   4 · שלב 2. משפטי ההדגמה קצרים, ולכן מזריקים לזיכרון הדף ב-1366 תיאור ו«למה דחוף» ארוכים
       (ב-main זה גולש 100px). רק עמודות הטקסט מתקצרות, עם «…» והטקסט המלא בבועית, ולא מתחת
       ל-120px. ושינוי רוחב החלון: ב-1920 הכול חוזר לטבעי, וב-1366 הטבלה שוב נכנסת.
   DUPCOL (12.12): «למה דחוף» אוחדה לתא «הפעולה הבאה», ובפריסת ברירת המחדל «חריגים לטיפול» כבר
   נכנס ב-1280 וב-1366 גם עם הטקסט הארוך — בלי hfit. נבדק כאן במפורש. כדי שהמנגנון עצמו ימשיך
   להיבדק באותו תרחיש, סעיפים 2–4 מחזירים את «למה דחוף» כעמודה נפרדת דרך הבורר (LEGACY) —
   פריסה שהמשתמש עדיין יכול לבחור, והיא הפריסה שהבדיקות האלה נכתבו עליה. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname;
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
const DESC='Demo מודול בקרה ראשי לדגם תעשייתי מתקדם';
const WHY='הזמנת לקוח פתוחה מול מלאי אפס, בלי הזמנת רכש ובלי תאריך הגעה, והלקוח ממתין כבר שלושה שבועות';
const HF=['desc','cDesc','why','profWhy','act','fix','sup'];
/* «למה דחוף» כעמודה נפרדת לפני «הפעולה הבאה» — הפריסה שלפני DUPCOL, דרך הבורר */
const LEGACY=p=>p.evaluate(()=>{const d=SCOL_DEF.agenda.slice();d.splice(d.indexOf('act'),0,'why');colSaveSet('agenda',d);setMode('home')});
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});const errs=[];
 const open=async W=>{const ctx=await b.newContext({viewport:{width:W,height:900}});
  await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(W+': '+e.message));
  await p.goto('file://'+path.join(SD,'..','index.html')+'?nobrief=1');await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});await p.reload();
  await p.waitForFunction(()=>typeof XLSX!=='undefined'&&XLSX.read,null,{timeout:60000});
  await p.evaluate(()=>demoStart());
  await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length&&!LOADJOB&&DEMO,null,{timeout:120000});await p.waitForTimeout(500);
  return {ctx,p}};
 /* מצב הטבלה: גלישה, hfit, התקרות, ומה נחתך. בלי להדפיס טקסט */
 const state=p=>p.evaluate(HF=>{const t=document.getElementById('tbl'),box=t.closest('.rows');const ths=[...t.querySelectorAll('thead th')];
  const rows=[...t.querySelectorAll('tbody tr[data-i]')].filter(r=>r.getBoundingClientRect().height>0);
  const caps=[...(((document.getElementById('hfitCss')||{}).textContent||'').matchAll(/nth-child\((\d+)\)\{max-width:(\d+)px/g))].map(x=>[ths[+x[1]-1].dataset.ck,+x[2]]);
  const bx=box.getBoundingClientRect();
  let pnCut=0,numCut=0,xdN=0,xdBad=0,noTitle=0;
  for(const tr of rows){const pn=tr.querySelector(':scope>td:has(>.obj)'),ob=pn&&pn.querySelector(':scope>.obj');
   if(ob){const a=ob.getBoundingClientRect(),c=pn.getBoundingClientRect();
    if(ob.scrollWidth>ob.clientWidth+1||a.left<c.left-1||a.right>c.right+1)pnCut++;
    const xd=pn.querySelector('.xd');
    if(xd){xdN++;const d=xd.getBoundingClientRect();if(d.left<c.left-1||d.right>c.right+1||(d.left<a.right-1&&d.right>a.left+1))xdBad++}}
   for(const td of tr.querySelectorAll('td.num'))if(td.scrollWidth>td.clientWidth+1)numCut++;
   ths.forEach((th,i)=>{const td=tr.children[i];
    if(td&&HF.includes(th.dataset.ck)&&td.scrollWidth>td.clientWidth+1&&!(td.title||'').trim())noTitle++})}
  return {mode:cur,hov:box.scrollWidth-box.clientWidth,hfit:t.classList.contains('hfit'),fixed:t.style.tableLayout==='fixed',caps,n:rows.length,
   hs:[...new Set(rows.map(r=>Math.round(r.getBoundingClientRect().height)))],pnCut,numCut,xdN,xdBad,noTitle,
   out:ths.filter(th=>{const a=th.getBoundingClientRect();return a.width>0&&(a.left<bx.left-1||a.right>bx.right+1)}).map(th=>th.dataset.ck||'#'),
   w:Object.fromEntries(ths.map(th=>[th.dataset.ck||'#',Math.round(th.getBoundingClientRect().width)]))}},HF);
 /* ריחוף על שורה k: כל כפתורי השורה גלויים, וכל אחד מהם הוא מה שנמצא מתחת לעכבר במרכזו (לחיץ) */
 const hover=async(p,k)=>{const c=await p.evaluate(k=>{const tr=document.querySelectorAll('#tbl tbody tr[data-i]')[k];
   const a=tr.querySelector(':scope>td:has(>.obj)').getBoundingClientRect();return {x:a.left+a.width/2,y:a.top+a.height/2}},k);
  await p.mouse.move(c.x,c.y);await p.waitForTimeout(300);
  const r=await p.evaluate(k=>{const tr=document.querySelectorAll('#tbl tbody tr[data-i]')[k];
   return [...tr.querySelectorAll('.ract>*')].map(e=>{const a=e.getBoundingClientRect(),h=document.elementFromPoint(a.left+a.width/2,a.top+a.height/2);
    return {w:Math.round(a.width),op:getComputedStyle(e.closest('.ract')).opacity,top:!!h&&(h===e||e.contains(h))}})},k);
  await p.mouse.move(2,2);await p.waitForTimeout(200);return r};
 const brief=s=>JSON.stringify({hov:s.hov,hfit:s.hfit,fixed:s.fixed,caps:s.caps,n:s.n,hs:s.hs,pnCut:s.pnCut,numCut:s.numCut,xd:s.xdBad+'/'+s.xdN,noTitle:s.noTitle,out:s.out});

 /* ======================= 1 · איפה שהטבלה נכנסת — שום דבר לא משתנה ======================= */
 for(const W of [1366,1440,1920]){const {ctx,p}=await open(W);
  const R=[];for(const m of await p.evaluate(()=>Object.keys(MODESET))){await p.evaluate(m=>{try{setMode(m)}catch(_){}},m);await p.waitForTimeout(250);
   R.push(await p.evaluate(()=>{const t=document.getElementById(cur==='moves'?'movtbl':'tbl');if(!t||!t.getBoundingClientRect().height)return null;
    const box=t.closest('.rows')||t.parentElement;return [cur,box.scrollWidth-box.clientWidth,t.classList.contains('hfit')]}))}
  const M=R.filter(Boolean);
  ok(W+' · '+R.length+' המסכים: אף טבלה לא גולשת ואף אחת לא ב-hfit, כי איפה שהטבלה נכנסת שום דבר לא משתנה',
   R.length>=25&&M.length>=20&&M.every(([m,h,f])=>h<=0&&!f),JSON.stringify(M.filter(([m,h,f])=>h>0||f)));

  /* ======================= 4 · שלב 2: טקסט ארוך ב-1366 ======================= */
  if(W===1366){
   await p.evaluate(({D,Y})=>{setMode('home');for(const r of navSt().view){r.desc=D;r.why=[['x',Y]]}render()},{D:DESC,Y:WHY});await p.waitForTimeout(500);
   const J0=await state(p);
   ok('1366 · DUPCOL: אותו טקסט ארוך בפריסת ברירת המחדל (הסיבה בתוך תא הפעולה) — הטבלה נכנסת בלי hfit, השורות 28px, ולכל תא שנחתך יש בועית',
    J0.n>0&&J0.hov<=1&&!J0.hfit&&J0.out.length===0&&J0.hs.join()==='28'&&J0.noTitle===0,brief(J0));
   await LEGACY(p);
   await p.evaluate(({D,Y})=>{setMode('home');for(const r of navSt().view){r.desc=D;r.why=[['x',Y]]}render()},{D:DESC,Y:WHY});await p.waitForTimeout(500);
   const J=await state(p);
   ok('1366 · תיאור ו«למה דחוף» ארוכים (מוזרקים; ב-main זה גולש 100px): הטבלה נכנסת',J.n>0&&J.hov<=1&&J.hfit,brief(J));
   ok('1366 · …רק עמודות הטקסט מתקצרות, ואף אחת לא מתחת ל-120px',
    J.caps.length>0&&J.caps.every(([k,v])=>HF.includes(k)&&v>=120)&&J.caps.every(([k,v])=>J.w[k]<=v),JSON.stringify({caps:J.caps,w:J.w}));
   ok('1366 · …המק״ט והמספרים לא נחתכים, השורות 28px, ולכל תא טקסט שהתקצר יש הטקסט המלא בבועית',
    J.pnCut===0&&J.numCut===0&&J.hs.join()==='28'&&J.noTitle===0,brief(J));
   await p.setViewportSize({width:1920,height:900});await p.waitForTimeout(600);const K=await state(p);
   await p.setViewportSize({width:1366,height:900});await p.waitForTimeout(600);const K2=await state(p);
   ok('שינוי רוחב החלון: ב-1920 הכול חוזר לטבעי (בלי hfit ובלי תקרות), וב-1366 הטבלה שוב נכנסת, עם אותן תקרות',
    !K.hfit&&K.caps.length===0&&K.hov<=1&&K2.hfit&&K2.hov<=1&&JSON.stringify(K2.caps)===JSON.stringify(J.caps),JSON.stringify({w1920:brief(K),w1366:brief(K2)}))}
  await ctx.close()}

 /* ======================= 2 · ב-1280: הטבלה נכנסת בלי לקצר כלום ======================= */
 {const W=1280,{ctx,p}=await open(W);
  await p.evaluate(()=>setMode('home'));await p.waitForTimeout(500);const B0=await state(p);
  ok(W+' · DUPCOL: «חריגים לטיפול» בפריסת ברירת המחדל נכנס בלי hfit, וכל העמודות גלויות',B0.n>0&&B0.hov<=1&&!B0.hfit&&B0.out.length===0&&B0.hs.join()==='28',brief(B0));
  await LEGACY(p);await p.waitForTimeout(500);const B=await state(p);
  ok(W+' · «חריגים לטיפול» (ב-main גולש 74px): הטבלה נכנסת, וכל העמודות גלויות — גם «שווי» ו«ותק»',B.n>0&&B.hov<=1&&B.hfit&&B.out.length===0,brief(B));
  ok(W+' · …בלי לקצר כלום: המק״ט והמספרים שלמים, והשורות 28px',B.pnCut===0&&B.numCut===0&&B.hs.join()==='28',brief(B));
  ok(W+' · …תג הדגמים ⧉ חוזר לשורה: אחרי המק״ט, בתוך התא שלו, ולא עליו',B.xdN>0&&B.xdBad===0,brief(B));
  const Hb=await hover(p,2);
  ok(W+' · …בריחוף «העתק» ו«סמן כטופל» גלויים, וכל אחד מהם הוא מה שמתחת לעכבר (לחיץ)',Hb.length>=2&&Hb.every(h=>h.top&&h.op==='1'&&h.w>0),JSON.stringify(Hb));

  /* ======================= 3 · כרטיס הפריט, וגרירת רוחב ======================= */
  await p.evaluate(()=>{const tr=document.querySelector('#tbl tbody tr[data-i]');(tr.querySelector('td.dsc')||tr.children[3]).click()});await p.waitForTimeout(700);
  const O=await state(p),dopen=await p.evaluate(()=>document.body.classList.contains('dopen'));
  await p.keyboard.press('Escape');await p.waitForTimeout(700);const Cl=await state(p);
  ok(W+' · כרטיס הפריט פתוח: הטבלה לא גולשת. ואחרי שנסגר הטבלה שוב ב-hfit, ובלי גלישה',
   dopen&&O.hov<=1&&Cl.hov<=1&&Cl.hfit,JSON.stringify({dopen,open:brief(O),closed:brief(Cl)}));
  const d0=Cl.w.desc;
  const dr=await p.evaluate(()=>{const th=[...document.querySelectorAll('#tbl thead th')].find(th=>th.dataset.ck==='desc');const z=th&&th.querySelector('.colrz');if(!z)return false;
   const a=z.getBoundingClientRect(),x=a.left+a.width/2,y=a.top+a.height/2;
   z.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,bubbles:true,cancelable:true}));
   window.dispatchEvent(new PointerEvent('pointermove',{clientX:x-60,clientY:y}));
   window.dispatchEvent(new PointerEvent('pointerup',{clientX:x-60,clientY:y}));return true});
  await p.waitForTimeout(300);const G1=await state(p);
  ok(W+' · גרירת רוחב «תיאור» (+60px): הרוחב של המשתמש קובע — פריסה קבועה, והתיאור גדל ב-60px',
   dr&&G1.fixed&&Math.abs(G1.w.desc-d0-60)<=2,JSON.stringify({d0,d1:G1.w.desc,fixed:G1.fixed}));
  await p.evaluate(()=>setMode('prof'));await p.waitForTimeout(400);await p.evaluate(()=>setMode('home'));await p.waitForTimeout(600);
  const G2=await state(p),Hg=await hover(p,2);
  ok(W+' · …ואחרי ציור מחדש: המק״ט שלם, וכפתורי השורה לא נחתכים — גלויים ולחיצים בריחוף',
   G2.fixed&&G2.pnCut===0&&Hg.length>=2&&Hg.every(h=>h.top&&h.op==='1'&&h.w>0),JSON.stringify({g2:brief(G2),hover:Hg}));
  /* הזריעה עיגלה כלפי מטה, ותא המק״ט גלש ב-0.4px. text-overflow החליף אז את ⧉ ב«…» */
  ok(W+' · …ותג הדגמים ⧉ נשאר אחרי המק״ט ולא עליו (לא מוחלף ב«…»)',G2.xdN>0&&G2.xdBad===0,brief(G2));
  await ctx.close()}

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,3).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.log(out.join('\n'));console.error(e);process.exit(1)});
