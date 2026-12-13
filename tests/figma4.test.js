/* ============ סקירת Figma — שני הממצאים האחרונים (13.12, בקשת המעתד) ============
   CAT_FRONT · «מעקב רכש» (כל הרכש הפתוח): «סיווג» קובע את סדר הטיפול, וב-RTL הוא נקרא אחרון.
     עבר לפני המספרים, מיד אחרי התיאור. גיליון «התצוגה» באקסל עוקב אחרי סדר העמודות שעל המסך.
   EMPTY_EXP · מסך בלי אף פריט: «ייצוא לאקסל» ו«עדכון ל-SAP» מסומנים כלא זמינים, עם הסבר בבועית,
     ולחיצה אומרת למה בלי להוציא קובץ ריק. במסך עם פריטים — כמו קודם. הודעת הריק גדולה יותר.
   (שני הממצאים האחרים — תשעה כפתורים בשורה העליונה, ושורת תגיות הנטרול — תוקנו ב-#252.) */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const errs=[];
 for(const W of [1366,1440,1920]){
  const ctx=await b.newContext({viewport:{width:W,height:900}});
  await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(W+': '+e.message));
  await p.goto('file://'+HTML+'?nobrief=1');await p.evaluate(()=>localStorage.clear());await p.reload();
  await p.setInputFiles('#f',XL);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(400);
  const L=await p.evaluate(()=>{setMode('line');const box=document.querySelector('#w_queue .rows');
   const ths=[...document.querySelectorAll('#tbl thead th[data-ck]')].map(t=>t.dataset.ck);
   const vx=viewExportRows();return {sel:LINE_SEL,view:colViewKey(),ths,over:box.scrollWidth-box.clientWidth,hdr:vx.aoa[0],n:currentRows().length}});
  ok(W+' · «מעקב רכש»: «סיווג» מיד אחרי התיאור, לפני המספרים',L.view==='linepo'&&JSON.stringify(L.ths)==='["pn","model","desc","cat","po","eta","free","cust","miss"]',L.ths.join(' · '));
  ok(W+' · …הטבלה לא גולשת',L.over<=0,String(L.over));
  if(W===1440){
   ok('גיליון «התצוגה» עוקב אחרי המסך: «סיווג» אחרי «תיאור»',L.hdr.indexOf('סיווג')===L.hdr.indexOf('תיאור')+1,L.hdr.join(' | '));
   const E=await p.evaluate(()=>{const g=id=>{const b=document.getElementById(id);return {na:b.classList.contains('na'),dis:b.getAttribute('aria-disabled'),t:b.title,op:+getComputedStyle(b).opacity}};
    setMode('qual');const n=currentRows().length,x=g('exportXls'),s=g('sapXls');
    const td=document.querySelector('#tbl td.empty');const fs=td?parseFloat(getComputedStyle(td).fontSize):0;
    let wrote=0;const W0=XLSX.writeFile;XLSX.writeFile=()=>{wrote++};
    document.getElementById('exportXls').click();document.getElementById('sapXls').click();XLSX.writeFile=W0;
    const pv=!!document.querySelector('#sapPrev:not([hidden]),.sapprev:not([hidden])');
    setMode('line');const x2=g('exportXls'),s2=g('sapXls');
    return {n,x,s,fs,wrote,pv,x2,s2}});
   ok('מסך ריק («נתוני אב חסרים», 0 פריטים): «ייצוא לאקסל» לא זמין, עם הסבר',E.n===0&&E.x.na&&E.x.dis==='true'&&/אין פריטים/.test(E.x.t)&&E.x.op<1,JSON.stringify(E.x));
   ok('…«עדכון ל-SAP» לא זמין, עם הסבר',E.s.na&&E.s.dis==='true'&&/אין פריטים/.test(E.s.t),JSON.stringify(E.s));
   ok('…לחיצה לא מוציאה קובץ ולא פותחת תצוגה מקדימה',E.wrote===0&&!E.pv,JSON.stringify({wrote:E.wrote,pv:E.pv}));
   ok('…הודעת הריק גדולה יותר (15px)',E.fs>=15,String(E.fs));
   ok('מסך עם פריטים («מעקב רכש»): שני הכפתורים זמינים, כמו קודם',!E.x2.na&&!E.s2.na&&E.x2.t==='ייצוא לאקסל',JSON.stringify({x:E.x2.na,s:E.s2.na}));
   /* «תנועות אחרונות» מייצא את טבלת התנועות — לא נחסם */
   const M=await p.evaluate(()=>{setMode('catalog');try{cur='moves';render()}catch(e){return {err:e.message}}const b=document.getElementById('exportXls');const r={na:b.classList.contains('na')};cur='all';render();return r});
   ok('«תנועות אחרונות»: «ייצוא לאקסל» זמין',!M.err&&!M.na,JSON.stringify(M))}
  await ctx.close()}
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(bad?`\n${bad} FAIL`:'\nכל הבדיקות עברו');process.exit(bad?1:0)})();
