/* ============ CRIT-2 — רגע הייצוא ל-SAP (ביקורת עיצוב 2.12, אושר) ============
   הקובץ היחיד שמשנה משהו אמיתי. תוכן הקובץ לא השתנה — רק מה שנאמר לפניו ואחריו:
   · שם המסך כפי שהוא במסילה (היה «החלטות היום» בכל מסך).
   · בלי סימון — נאמר שהקובץ נבנה מכל התצוגה; עם סימון — איך מייצאים רק את המסומנים.
   · «מה הקובץ משנה»: ROP ו-SS עולה / יורד / ללא שינוי — נספר מאותן שורות שבקובץ,
     ושלוש שורות לדוגמה; ושהקובץ לא משנה דבר ב-SAP עד שמעלים אותו.
   · אחרי ההורדה: שם הקובץ, המשפט הזה, וכפתור ל«בקרת יישום». */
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
 const R=await p.evaluate(()=>{setMode('month');SAPSEL.clear();const scr0=screenName();sapPreview();
  const src=document.querySelector('#mbody .sapsrc').textContent,chg=document.getElementById('sapChg');
  const rows=chg?[...chg.querySelectorAll('table:first-of-type tr')].map(tr=>tr.textContent):[];
  const smp=chg?chg.querySelectorAll('.sapsmp tr').length:0,note=chg?chg.querySelector('.sapnote').textContent:'';
  /* הקובץ עצמו — דרך XLSX.writeFile שהוחלף */
  let file=null;const o=XLSX.writeFile;XLSX.writeFile=(wb,n)=>{file={n,a:XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1})}};
  document.getElementById('sapGo').click();XLSX.writeFile=o;
  const toastT=document.getElementById('toast').textContent,act=document.querySelector('#toast .tundo');
  /* ספירת השינוי מהקובץ: SS בעמודה 2, ROP בעמודה 4, מול הערך ב-SAP של אותו מק״ט */
  const by=new Map(QF.all.map(r=>[String(r.pn),r]));const c={ropUp:0,ropDn:0,ssUp:0,ssDn:0};
  for(const row of file.a.slice(1)){const r=by.get(String(row[0]));if(row[4]>(r.rop||0))c.ropUp++;if(row[4]<(r.rop||0))c.ropDn++;if(row[2]>(r.ss||0))c.ssUp++;if(row[2]<(r.ss||0))c.ssDn++}
  const actLabel=act?act.textContent:'';if(act)act.click();
  return {src,scr:scr0,rows,smp,note,file:file.n,n:file.a.length-1,c,toastT,actLabel,modeAfter:mode}});
 ok('שם המסך = השם במסילה, לא «החלטות היום»',R.src.includes(`«${R.scr}»`)&&!R.src.includes('החלטות היום'),R.src.slice(0,80));
 ok('בלי סימון: נאמר שהקובץ נבנה מכל התצוגה',/לא סומנו פריטים — הקובץ נבנה מכל התצוגה/.test(R.src));
 const num=(t,re)=>{const m=t.match(re);return m?+m[1].replace(/\D/g,''):0};
 const rop=R.rows.find(t=>/ROP/.test(t))||'',ss=R.rows.find(t=>/SS/.test(t))||'';
 ok('«מה הקובץ משנה» — ROP עולה/יורד = הספירה מתוך הקובץ',num(rop,/עולה ([\d,]+)/)===R.c.ropUp&&num(rop,/יורד ([\d,]+)/)===R.c.ropDn&&R.c.ropUp+R.c.ropDn>0,`${rop} · ${JSON.stringify(R.c)}`);
 ok('«מה הקובץ משנה» — SS עולה/יורד = הספירה מתוך הקובץ',num(ss,/עולה ([\d,]+)/)===R.c.ssUp&&num(ss,/יורד ([\d,]+)/)===R.c.ssDn,ss);
 ok('שלוש שורות לדוגמה, ומשפט «לא משנה דבר ב-SAP עד שתעלה»',R.smp===Math.min(3,R.n)&&/לא משנה דבר ב-SAP עד שתעלה/.test(R.note),R.smp);
 ok('אחרי ההורדה: שם הקובץ ומשפט «שום דבר לא השתנה ב-SAP»',R.toastT.includes(R.file)&&/SAP_Params_/.test(R.file)&&/שום דבר לא השתנה ב-SAP עד שתעלה/.test(R.toastT),R.toastT.slice(0,90));
 ok('ובהודעה כפתור «בקרת יישום» שפותח אותה',R.actLabel==='בקרת יישום'&&R.modeAfter==='applied',`${R.actLabel} · ${R.modeAfter}`);
 /* עם סימון, מהסרגל — נאמר איך מייצאים רק את המסומנים */
 const S=await p.evaluate(()=>{setMode('month');const r=currentRows().slice(0,2);r.forEach(x=>SAPSEL.add(x.pn));sapPreview();
  const t=document.querySelector('#mbody .sapsrc').textContent;document.getElementById('modalwrap').classList.remove('open');SAPSEL.clear();return t});
 ok('עם סימון: הקובץ מהסרגל הוא כל התצוגה, ונאמר איך מייצאים רק את המסומנים',/2 מסומנים, אבל הקובץ הזה נבנה מכל התצוגה/.test(S)&&/«קובץ SAP לנבחרים»/.test(S),S.slice(0,120));
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(`\n${out.length-bad}/${out.length}`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
