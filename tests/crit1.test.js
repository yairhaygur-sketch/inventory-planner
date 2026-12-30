/* ============ CRIT-1 — קריאות ו«סמן כטופל» (ביקורת עיצוב 2.12, אושר) ============
   · «✓ טופל» ירוק בכל שורה נקרא כמצב. עכשיו: «סמן כטופל», ניטרלי; בקטלוג (תא המק״ט)
     נראה רק בשורה שמרחפים עליה, שנבחרה או שבפוקוס. הפעולה עצמה לא השתנתה.
   · במצב כהה, כפתורי הסימון בכרטיס היו שחור על כהה (1.38:1).
   · שורות «מתחת לסף» במלאי העודף היו opacity:.62 (2.6:1). עכשיו צבע טקסט שעובר 4.5:1.
   הבדיקה מודדת ניגודיות מחושבת בדפדפן, לא רק את ה-CSS. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML+'?nobrief=1');await p.setInputFiles('#f',XL);
 await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});
 await p.addScriptTag({content:`window.__ratio=(fg,bg)=>{const L=c=>{const f=/^color\\(/.test(c)?1:255;/* «color(srgb 0.98 …)» — ערכים 0–1 */const v=c.match(/[\\d.]+/g).slice(0,3).map(x=>{x/=f;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
  const a=L(fg),b=L(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
  window.__bg=el=>{for(let e=el;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor;if(c&&!/rgba\\(\\d+, \\d+, \\d+, 0\\)|transparent/.test(c))return c}return 'rgb(255, 255, 255)'};`});
 await p.evaluate(()=>setMode('catalog'));await p.mouse.move(5,5);await p.waitForTimeout(300);
 const C=await p.evaluate(()=>{const bs=[...document.querySelectorAll('#tbl tbody tr[data-i] td.pnc .dn[data-done]')];
  return {n:bs.length,txt:[...new Set(bs.map(b=>b.textContent.trim()))],hidden:bs.filter(b=>getComputedStyle(b).opacity==='0').length,
   green:bs.filter(b=>getComputedStyle(b).color===getComputedStyle(document.body).getPropertyValue('--capital')).length,
   oldAny:!!document.querySelector('#tbl tbody .dn[data-done]')&&[...document.querySelectorAll('#tbl tbody .dn[data-done]')].some(b=>/✓/.test(b.textContent))}});
 ok('קטלוג: הכפתור אומר «סמן כטופל», בלי ✓',C.n>0&&C.txt.length===1&&C.txt[0]==='סמן כטופל'&&!C.oldAny,C.txt.join('|'));
 ok('קטלוג: בלי ריחוף — לא נראה באף שורה',C.hidden===C.n,`${C.hidden}/${C.n}`);
 const tr=await p.$('#tbl tbody tr[data-i]:nth-child(2)');const bb=await tr.boundingBox();
 await p.mouse.move(bb.x+bb.width-200,bb.y+bb.height/2);await p.waitForTimeout(150);
 const H=await p.evaluate(()=>{const v=[...document.querySelectorAll('#tbl tbody tr[data-i] td.pnc .dn[data-done]')].filter(b=>getComputedStyle(b).opacity!=='0');
  return {n:v.length,ratio:v[0]?__ratio(getComputedStyle(v[0]).color,__bg(v[0])):0}});
 ok('קטלוג: בריחוף — נראה בשורה אחת בלבד, בניגודיות 4.5:1 לפחות',H.n===1&&H.ratio>=4.5,`${H.n} · ${H.ratio.toFixed(2)}`);
 /* פוקוס מקלדת מציג את הכפתור */
 await p.mouse.move(5,5);
 const F=await p.evaluate(()=>{const b=document.querySelector('#tbl tbody tr[data-i] td.pnc .dn[data-done]');b.focus();return getComputedStyle(b).opacity});
 ok('קטלוג: פוקוס מקלדת על הכפתור מציג אותו',F==='1',F);
 /* הפעולה זהה: לחיצה מסמנת ומציעה «בטל» */
 const A=await p.evaluate(()=>{const n0=Object.keys(mkRead()).length;const b=document.querySelector('#tbl tbody tr[data-i] .dn[data-done]');b.click();
  return {d:Object.keys(mkRead()).length-n0,undo:!!document.querySelector('#toast .tundo')}});
 ok('הפעולה לא השתנתה: לחיצה מסמנת פריט ומציעה «בטל»',A.d===1&&A.undo,JSON.stringify(A));
 await p.click('#toast .tundo').catch(()=>{});
 /* שורות «מתחת לסף» במלאי העודף */
 const B=await p.evaluate(()=>{setMode('cap');const r=[];document.querySelectorAll('#tbl tr.below td').forEach(td=>{for(const el of [td,...td.querySelectorAll('*')]){
   if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const cs=getComputedStyle(el);r.push(__ratio(cs.color,__bg(el))*(+cs.opacity))}});
  return {rows:document.querySelectorAll('#tbl tr.below').length,min:r.length?Math.min(...r):0,op:[...document.querySelectorAll('#tbl tr.below td')].every(td=>getComputedStyle(td).opacity==='1')}});
 ok('מלאי עודף: יש שורות מתחת לסף בפיקסצ׳ר',B.rows>0,B.rows);
 ok('מלאי עודף: שורות מתחת לסף — בלי שקיפות, וכל טקסט 4.5:1 לפחות',B.op&&B.min>=4.5,B.min.toFixed(2));
 /* מצב כהה: כפתורי הסימון בכרטיס */
 const D=await p.evaluate(async()=>{document.getElementById('darkToggle').click();setMode('today');detail(currentRows()[0]);await new Promise(r=>setTimeout(r,200));
  const bs=[...document.querySelectorAll('#detail .marks button')].filter(b=>b.offsetParent);
  return {n:bs.length,min:Math.min(...bs.map(b=>__ratio(getComputedStyle(b).color,__bg(b))))}});
 ok('מצב כהה: כפתורי הסימון בכרטיס — 4.5:1 לפחות',D.n>0&&D.min>=4.5,`${D.n} · ${D.min.toFixed(2)}`);
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(`\n${out.length-bad}/${out.length}`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
