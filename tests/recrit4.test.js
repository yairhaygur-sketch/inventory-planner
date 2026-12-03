/* ============ RECRIT4 (CRIT5) — שלוש ה-P1 מהביקורת השלישית (אושר 3.12: «שלוש ה-P1») ============
   · מסך הפתיחה: כפתור הפעולה בכל לוח עומד ב-4.5:1 (היה 3.7–3.9 בלבן על טורקיז/ירוק).
   · מקלדת בטבלה: הטבלה היא עצירת Tab אחת; הכפתורים שבשורות מחוץ ל-Tab; חצים בוחרים,
     D מסמן ו-C מעתיק את השורה הנבחרת. כותרת המסך היא h1.
   · «מלאי עודף ומת»: אריח «שאר הפריטים» — האריחים מסתכמים ל«הכול»; «כיסוי» עם יחידה (ח׳);
     «ללא פעולה» נשאר שם הסיווג, עם הסבר במעבר עכבר.
   תצוגה בלבד: הייצוא (xval) לא השתנה. */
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
 /* 1 · ניגודיות כפתורי הלוחות, בהיר וכהה */
 for(const dark of [false,true]){
  const C=await p.evaluate(d=>{applyDark(d);doorsShow(false);
   const lum=c=>{const m=c.match(/[\d.]+/g).map(Number).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*m[0]+.7152*m[1]+.0722*m[2]};
   const r=[...document.querySelectorAll('.dh-door')].map(dr=>{const g=dr.querySelector('.dh-go'),s=getComputedStyle(g);const a=lum(s.color),z=lum(s.backgroundColor);
    return [dr.dataset.door,+((Math.max(a,z)+.05)/(Math.min(a,z)+.05)).toFixed(2),/rgba\(.*, 0\.\d+\)/.test(s.backgroundColor)]});doorsHide();applyDark(false);return r},dark);
  ok(`${dark?'כהה':'בהיר'} · כפתור הפעולה בכל ארבעת הלוחות ≥4.5:1 ועל רקע אטום`,C.length===4&&C.every(x=>x[1]>=4.5&&!x[2]),JSON.stringify(C))}
 /* 2 · מקלדת בטבלה */
 for(const m of ['home','short','line']){
  const K=await p.evaluate(m=>{setMode(m);const t=document.getElementById('tbl'),bs=[...document.querySelectorAll('#tbl tbody button')];
   return {tab:t.tabIndex,label:!!t.getAttribute('aria-label'),btns:bs.length,inTab:bs.filter(x=>x.tabIndex>=0).length,h1:document.getElementById('lt').tagName}},m);
  ok(`${m} · הטבלה עצירת Tab אחת; ${K.btns} כפתורים בשורות מחוץ ל-Tab; הכותרת h1`,K.tab===0&&K.label&&K.btns>0&&K.inTab===0&&K.h1==='H1',JSON.stringify(K))}
 await p.evaluate(()=>setMode('short'));await p.focus('#tbl');
 await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowDown');
 const A=await p.evaluate(()=>({sel:selIndex(),act:document.activeElement.id}));
 ok('חצים בטבלה הממוקדת בוחרים שורה, והמיקוד נשאר על הטבלה',A.sel===1&&A.act==='tbl',JSON.stringify(A));
 await p.keyboard.press('Tab');
 const T=await p.evaluate(()=>{const a=document.activeElement;return {tbody:!!a.closest('#tbl tbody')}});
 ok('Tab מהטבלה אינו נכנס לכפתורי השורות',!T.tbody,JSON.stringify(T));
 await p.focus('#tbl');await p.keyboard.press('c');await p.waitForTimeout(80);
 const Cp=await p.evaluate(()=>{const b=document.querySelector('#tbl tr.sel .cp');return b&&b.classList.contains('done')});
 ok('C מעתיק את המק״ט של השורה הנבחרת',Cp===true,String(Cp));
 const Mv=await p.evaluate(()=>{const t=document.getElementById('movtbl');return t?t.tabIndex:null});
 ok('גם טבלת התנועות עצירת Tab אחת',Mv===0,String(Mv));
 /* 3 · מלאי עודף ומת */
 const Q=await p.evaluate(()=>{setMode('cap');const n=c=>{const t=document.querySelector('#capTop .ctile.'+c+' .cn');return t?+t.textContent.replace(/[^\d]/g,''):0};
  const td=[...document.querySelectorAll('#tbl tbody td.num')].filter(t=>/^\d[\d.,]*/.test(t.textContent.trim())&&t.querySelector('.unit'));
  const {list}=capBuckets(),na=list.find(r=>r.cat==='ללא פעולה');
  return {all:n('capital'),ex:n('excess'),sl:n('slow'),de:n('dead'),ot:n('other'),unit:td.length,unitTx:td[0]&&td[0].querySelector('.unit').textContent.trim(),
   na:!!na,naTitle:(()=>{const x=[...document.querySelectorAll('#tbl tbody .badge')].find(b=>b.textContent==='ללא פעולה');return x?x.title.length>20:null})()}});
 ok('«מלאי עודף ומת»: עודף + איטי + מת + שאר = הכול',Q.all>0&&Q.ex+Q.sl+Q.de+Q.ot===Q.all&&Q.ot>0,JSON.stringify(Q));
 ok('«כיסוי» מוצג עם יחידה (ח׳)',Q.unit>0&&Q.unitTx==='ח׳',Q.unit+' '+Q.unitTx);
 ok('«ללא פעולה» נשאר שם הסיווג, עם הסבר במעבר עכבר',Q.na&&Q.naTitle!==false,String(Q.naTitle));
 for(const w of [1366,1440,1920]){await p.setViewportSize({width:w,height:800});
  const O=await p.evaluate(()=>{const e=document.getElementById('capTop');return e.scrollWidth-e.clientWidth});
  ok(`${w} · רצועת האריחים לא גולשת`,O<=0,String(O))}
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(bad?`\n${bad} FAIL`:'\nכל הבדיקות עברו');process.exit(bad?1:0)})();
