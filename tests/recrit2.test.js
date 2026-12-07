/* ============ RECRIT2 — המשך הערות הביקורת החוזרת (אושר 2.12: «תמשיך בתיקונים») ============
   · שבב הדוח בסרגל העליון אינו נחתך ב-1366/1440/1920, והסרגל אינו גולש.
   · שבבי הסיווג ב«מעקב רכש» אינם נחתכים (השוליים השליליים נכללים ברוחב המותר).
   · הרצועה המקופלת ב«מעקב רכש» — המשפט המלא ב-title.
   · כותרת עמודת המק״ט מסבירה את ⧉N.
   · בכרטיס: גרף הצריכה ושדה ההערה בתוך המסגרת שלהם.
   תצוגה בלבד. */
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
 for(const w of [1366,1440,1920]){await p.setViewportSize({width:w,height:800});await p.evaluate(()=>setMode('line'));await p.waitForTimeout(400);
  const T=await p.evaluate(()=>{const l=document.getElementById('fchipTx'),top=document.querySelector('.top');
   const pills=[...document.querySelectorAll('#tbl td .ocat')];
   return {lbl:l.textContent,cut:l.scrollWidth>l.clientWidth+1,over:top.scrollWidth-top.clientWidth,n:pills.length,cutP:pills.filter(e=>e.scrollWidth>e.clientWidth+1).length}});
  ok(`${w} · שבב הדוח שלם, והסרגל העליון אינו גולש`,!T.cut&&T.over<=0&&/פריטים/.test(T.lbl),`${T.lbl} · ${T.over}`);
  ok(`${w} · «מעקב רכש»: אף שבב סיווג אינו נחתך`,T.n>0&&T.cutP===0,`${T.cutP}/${T.n}`)}
 await p.setViewportSize({width:1366,height:768});
 const M=await p.evaluate(()=>{setMode('line');if(BAND_OPEN)bandSet(false);setMode('line');const ht=document.querySelector('.lband.mini .lhero .ht');
  return ht?{title:ht.title,txt:ht.textContent.replace(/\s+/g,' ').trim()}:null});
 ok('רצועה מקופלת: המשפט המלא ב-title',M&&M.title&&M.title===M.txt&&/רכש פתוח/.test(M.title),M&&M.title);
 const H=await p.evaluate(()=>{setMode('home');const th=document.querySelector('#tbl thead th[data-ck="pn"] .thc');return th?th.title:''});
 ok('כותרת המק״ט מסבירה את ⧉N',/⧉N/.test(H)&&/רשימות עבודה נוספות/.test(H),H.slice(0,80));
 await p.click('#tbl tbody tr[data-i]');await p.waitForTimeout(500);
 const C=await p.evaluate(()=>{const bad=[];document.querySelectorAll('#detail .dsec>canvas,#detail .dsec>.marknote').forEach(e=>{const r=e.getBoundingClientRect(),q=e.parentElement.getBoundingClientRect();
   if(r.width&&(r.left<q.left-0.5||r.right>q.right+0.5))bad.push([e.tagName,Math.round(r.left),Math.round(q.left)])});
  return {n:document.querySelectorAll('#detail .dsec>canvas,#detail .dsec>.marknote').length,bad}});
 ok('כרטיס: גרף הצריכה ושדה ההערה בתוך המסגרת',C.n>0&&!C.bad.length,JSON.stringify(C));
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(bad?`\n${bad} FAIL`:'\nכל הבדיקות עברו');process.exit(bad?1:0)})();
