/* ============ D2GAP (4.12) — שני הפערים שנשארו מ-D2 (תצוגה בלבד) ============
   1 · טבלת התנועות: כל שורה 28px כמו בשאר הטבלאות (הייתה 31px). הפס הצבעוני ותג הימים
       הגביהו אותה. ותג הדגמים ⧉ יושב ליד המק״ט, בתוך התא שלו (בטבלת התנועות כל התגים
       נערמו בנקודה אחת בשולי המסך). וגם כשהרשימה ננעלת לרוחבים קבועים (מעל 200 שורות,
       כמו בדוח האמיתי): שם המק״ט הגביה את השורה ל-29px. 56 שורות ההדגמה לא ננעלות
       לבד, ולכן הבדיקה נועלת אותן בכוח (vlock — אותו קוד שרץ על הדוח האמיתי).
   2 · «מה לתקן» לא נשבר לשתי שורות: שורה אחת, «…» בסוף, והמשפט המלא בבועית ובתא עצמו
       (textContent). הרוחבים לא זזים ואין גלישה אופקית. במסלולי החוסרים — בדיוק כמו קודם.
   על ההדגמה המובנית. משפט ארוך מוזרק לשורה אחת בזיכרון הדף, כי משפטי ההדגמה קצרים. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname;
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
const LONG='לעדכן נקודת הזמנה ומלאי ביטחון ב-SAP לפי הקצב העדכני, לבדוק מול הספק את זמן האספקה בפועל, ולוודא שהרכש הפתוח מכסה את הלקוחות שממתינים';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});const errs=[];
 for(const W of [1366,1440]){
 const ctx=await b.newContext({viewport:{width:W,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(W+': '+e.message));
 await p.goto('file://'+path.join(SD,'..','index.html')+'?nobrief=1');await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});await p.reload();
 await p.waitForFunction(()=>typeof XLSX!=='undefined'&&XLSX.read,null,{timeout:60000});
 await p.evaluate(()=>demoStart());
 await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length&&!LOADJOB&&DEMO,null,{timeout:120000});await p.waitForTimeout(500);

 /* ======================= 1 · טבלת התנועות ======================= */
 const M=[];
 for(const tab of ['sales','entries','stuck']){
  await p.evaluate(t=>{setMode('moves');movTab=t;render()},tab);await p.waitForTimeout(350);
  M.push(await p.evaluate(()=>{const t=document.getElementById('movtbl');
   const rows=[...t.querySelectorAll('tbody tr[data-mi]')].filter(r=>r.getBoundingClientRect().height>0);
   const hs=rows.map(r=>Math.round(r.getBoundingClientRect().height*10)/10);
   const dots=[...t.querySelectorAll('tbody tr[data-mi] .dot')].map(e=>e.getBoundingClientRect().height);
   const ages=[...t.querySelectorAll('tbody tr[data-mi] .agebadge')];
   const xds=[...t.querySelectorAll('tbody tr[data-mi] .xd')];
   const inCell=xds.filter(x=>{const a=x.getBoundingClientRect(),c=x.closest('td').getBoundingClientRect();
     return a.width>0&&a.top>=c.top-0.5&&a.bottom<=c.bottom+0.5&&a.left>=c.left-0.5&&a.right<=c.right+0.5&&x.offsetParent===x.closest('td')});
   return {tab:movTab,dense:document.body.classList.contains('dense'),n:rows.length,hs:[...new Set(hs)],
    dot:[...new Set(dots.map(Math.round))],age:[...new Set(ages.map(e=>Math.round(e.getBoundingClientRect().height)))],
    ageFs:[...new Set(ages.map(e=>getComputedStyle(e).fontSize))],xd:xds.length,xdIn:inCell.length}}))}
 ok(W+' · טבלת התנועות: כל השורות 28px בשלושת הטאבים (היו 31px)',
  M.every(m=>!m.dense&&m.n>0&&m.hs.length===1&&m.hs[0]===28),JSON.stringify(M.map(m=>[m.tab,m.n,m.hs])));
 ok(W+' · …הפס הצבעוני 16px ותג הימים 18px (שניהם היו 22px), והטקסט בתג לא קטן — 12px',
  M.every(m=>m.dot.join()==='16'&&m.age.length&&m.age.every(h=>h<=18)&&m.ageFs.join()==='12px'),JSON.stringify(M.map(m=>[m.tab,m.dot,m.age,m.ageFs])));
 ok(W+' · תג הדגמים ⧉ בתוך תא המק״ט של השורה שלו (לא בשולי המסך)',
  M.every(m=>m.xd>0&&m.xdIn===m.xd),JSON.stringify(M.map(m=>[m.tab,m.xdIn+'/'+m.xd])));
 /* …וכשהרשימה ננעלת (vfix): המק״ט הופך ל-inline-block, וזה בדיוק המצב של הדוח האמיתי */
 const L=[];
 for(const tab of ['sales','entries','stuck']){
  await p.evaluate(t=>{setMode('moves');movTab=t;render()},tab);await p.waitForTimeout(350);
  L.push(await p.evaluate(()=>{const st=VL.movtbl;vlock(st,0,st.ents.length);const t=document.getElementById('movtbl');
   const rows=[...t.querySelectorAll('tbody tr[data-mi]')].filter(r=>r.getBoundingClientRect().height>0);
   const obj=[...t.querySelectorAll('tbody tr[data-mi] .obj')];
   return {tab:movTab,vfix:t.classList.contains('vfix'),n:rows.length,
    hs:[...new Set(rows.map(r=>Math.round(r.getBoundingClientRect().height*10)/10))],
    ib:obj.length>0&&obj.every(e=>getComputedStyle(e).display==='inline-block')}}))}
 ok(W+' · …וגם כשהרשימה ננעלת לרוחבים קבועים (מעל 200 שורות, כמו בדוח האמיתי): 28px ולא 29px',
  L.every(m=>m.vfix&&m.ib&&m.n>0&&m.hs.length===1&&m.hs[0]===28),JSON.stringify(L.map(m=>[m.tab,m.vfix,m.ib,m.n,m.hs])));

 /* ======================= 2 · «מה לתקן» בשורה אחת ======================= */
 const rowInfo=()=>p.evaluate(()=>{const t=document.getElementById('tbl');
  const ths=[...t.querySelectorAll('thead th')];const ai=ths.findIndex(th=>['fix','act'].includes(th.dataset.ck||''));
  const rows=[...t.querySelectorAll('tbody tr[data-i]')].filter(r=>r.getBoundingClientRect().height>0);
  const cells=rows.map(r=>r.children[ai]);
  const rc=t.closest('.rows')||t.parentElement;
  return {track,key:ai>=0?ths[ai].dataset.ck:null,n:rows.length,hs:[...new Set(rows.map(r=>Math.round(r.getBoundingClientRect().height)))],
   spans:cells.filter(td=>td&&td.querySelectorAll(':scope>.a1').length===1).length,
   full:cells.filter(td=>td&&td.textContent===td.getAttribute('title')).length,
   disp:[...new Set(cells.map(td=>td&&td.querySelector('.a1')?getComputedStyle(td.querySelector('.a1')).display:''))],
   clamp:[...new Set(cells.map(td=>td&&td.querySelector('.a1')?getComputedStyle(td.querySelector('.a1')).webkitLineClamp:''))],
   ws:[...new Set(cells.map(td=>td?getComputedStyle(td).whiteSpace:''))],
   tov:[...new Set(cells.map(td=>td?getComputedStyle(td).textOverflow:''))],
   hov:rc.scrollWidth-rc.clientWidth,doc:document.documentElement.scrollWidth-document.documentElement.clientWidth}});
 await p.evaluate(()=>setMode('month'));await p.waitForTimeout(350);
 const F0=await rowInfo();
 ok(W+' · «פרמטרי תכנון»: כל תא «מה לתקן» עטוף פעם אחת, והמשפט המלא בתא עצמו ובבועית',
  F0.key==='fix'&&F0.n>0&&F0.spans===F0.n&&F0.full===F0.n,JSON.stringify(F0));
 /* משפט ארוך בשורה הראשונה — בדיוק המקרה שנשבר בדוח האמיתי */
 const inj=await p.evaluate(L=>{const tr=document.querySelector('#tbl tbody tr[data-i]');const r=navSt().view[+tr.dataset.i];
  r.act=[L,...(r.act||[]).slice(1)];render();return r.pn},LONG);
 await p.waitForTimeout(350);
 const F1=await p.evaluate(pn=>{const t=document.getElementById('tbl');
  const ths=[...t.querySelectorAll('thead th')];const ai=ths.findIndex(th=>th.dataset.ck==='fix');
  const tr=[...t.querySelectorAll('tbody tr[data-i]')].find(x=>navSt().view[+x.dataset.i].pn===pn);const td=tr.children[ai],sp=td.querySelector('.a1')||td;
  const lh=parseFloat(getComputedStyle(sp).lineHeight);
  const rg=document.createRange();rg.selectNodeContents(sp);
  return {h:Math.round(tr.getBoundingClientRect().height),spH:sp.clientHeight,spSH:sp.scrollHeight,lh,
   title:td.getAttribute('title'),txt:td.textContent,clamp:getComputedStyle(sp).webkitLineClamp,
   rows:[...t.querySelectorAll('tbody tr[data-i]')].filter(r=>r.getBoundingClientRect().height>0).map(r=>Math.round(r.getBoundingClientRect().height)).filter(h=>h!==28).length}},inj);
 const F1b=await rowInfo();
 ok(W+' · משפט ארוך ב«מה לתקן»: השורה נשארת 28px, והתא מציג שורה אחת עם «…»',
  F1.h===28&&F1.rows===0&&F1.clamp==='1'&&F1.spH<=Math.ceil(F1.lh)+1&&F1.spSH>F1.spH,JSON.stringify(F1));
 ok(W+' · …והמשפט המלא נשאר — בבועית ובתא (לא נחתך מה-DOM)',F1.title===LONG&&F1.txt===LONG);
 ok(W+' · …בלי גלישה אופקית (nowrap על התא הרחיב את העמודה והטבלה גלשה)',F1b.hov<=0&&F1b.doc<=0,JSON.stringify({hov:F1b.hov,doc:F1b.doc}));

 /* «הפעולה הבאה» — אותו תא, באותו כלל — ב«מלאי עודף ומת» */
 await p.evaluate(()=>setMode('cap'));await p.waitForTimeout(350);
 const C=await rowInfo();
 ok(W+' · «מלאי עודף ומת»: «הפעולה הבאה» עטופה, בשורה אחת (line-clamp), וכל השורות 28px',
  C.key==='act'&&C.n>0&&C.spans===C.n&&C.clamp.join()==='1'&&C.hs.every(h=>h<=28),JSON.stringify(C));

 /* מסלולי החוסרים — בדיוק כמו קודם: התא nowrap עם «…», והעטיפה שורתית */
 const S=[];
 await p.evaluate(()=>setMode('today'));await p.waitForTimeout(350);S.push(await rowInfo());
 /* «מעקב רכש» → «יחזרו» (recur): «מה לתקן» בתוך מסלול line, שבו התא צר וכבר nowrap */
 await p.evaluate(()=>{setMode('line');lineSelect('recur')});await p.waitForTimeout(350);S.push(await rowInfo());
 ok(W+' · «חוסרים ולקוחות» ו«מעקב רכש → יחזרו»: התא נשאר nowrap עם «…», והעטיפה inline — אין שינוי',
  S.length===2&&S[0].key==='act'&&S[1].key==='fix'&&S.every(s=>s.n>0&&s.spans===s.n&&s.ws.join()==='nowrap'&&s.tov.join()==='ellipsis'&&s.disp.join()==='inline'&&s.clamp.join()==='none'),
  JSON.stringify(S.map(s=>[s.track,s.key,s.n,s.ws,s.tov,s.disp,s.clamp])));
 await ctx.close()}

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,3).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.log(out.join('\n'));console.error(e);process.exit(1)});
