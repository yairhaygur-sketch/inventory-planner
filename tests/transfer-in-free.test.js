/* ============ TRANSFER_IN_FREE (#220) + TRANSFER_OUT_FREE — מלאי בהעברה (אושרו 29.11) ============
   בדוח ZMRP «מלאי פנוי» כולל את המלאי שבהעברה, אבל הוא אינו זמין (ב-SAP: מלאי כולל = מרלוג פחות העברה).
   לכן הפנוי בכלי = מלאי פנוי פחות בהעברה (לא פחות מ-0), והכיסוי = פנוי + רכש פתוח. «בהעברה» מוצג
   כ«לא זמין», אינו «בדרך» ואינו רכש. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
/* הערכים הגולמיים מהקובץ — «מלאי פנוי» ו«בהעברה» כפי שהם ב-SAP */
const XLSX=require('xlsx'),AR=XLSX.utils.sheet_to_json((wb=>wb.Sheets[wb.SheetNames[0]])(XLSX.readFile(XL)),{header:1,defval:''});
const HI=AR.findIndex(r=>r.filter(v=>v!=='').length>10),HD=AR[HI],iPN=0,iF=HD.indexOf('מלאי פנוי'),iT=HD.indexOf('בהעברה');
const RAW={};for(const r of AR.slice(HI+1))if(r[iPN])RAW[String(r[iPN]).trim()]={free:+r[iF]||0,tr:Math.max(0,+r[iT]||0)};
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const open=async q=>{const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.goto('file://'+path.join(SD,'..','index.html')+q);await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});await p.setInputFiles('#f',XL);
  await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});return p};

 /* 1 · המנוע */
 const F=await open('?nobrief=1');
 const E=await F.evaluate(()=>{const A=QF.all,T=A.filter(r=>(r.transfer||0)>0);
  const sum=A.every(r=>r.avail===Math.max(0,r.free)+Math.max(0,r.po));
  const t=T.find(r=>r.po<=0&&r.free>0)||T[0];
  const tc=T.find(r=>r.cust>0&&r.free>0);   /* פס הכיסוי מוצג בכרטיס לפריט עם הזמנת לקוח */
  const frees=A.map(r=>[r.pn,r.free]);
  return {frees,n:A.length,nt:T.length,sum,pn:t.pn,pnC:tc&&tc.pn,avail:t.avail,free:t.free,po:t.po,tr:t.transfer,
   otw:SCOL.otw.val(t),none:custGroups(A).none.includes(t)===(t.po<=0)}});
 ok('בדוח ההדגמה יש פריטים עם מלאי בהעברה',E.nt>0,`${E.nt}/${E.n}`);
 /* TRANSFER_OUT_FREE: פנוי = מלאי פנוי פחות בהעברה; פנוי 0 או שלילי — כמו שהוא */
 const want=(x)=>x.tr>0&&x.free>0?Math.max(0,x.free-x.tr):x.free;
 const badF=E.frees.filter(([pn,f])=>RAW[pn]&&f!==want(RAW[pn])),cut=E.frees.filter(([pn,f])=>RAW[pn]&&RAW[pn].tr>0&&RAW[pn].free>0&&f<RAW[pn].free).length;
 ok('«פנוי» בכלי = «מלאי פנוי» פחות «בהעברה» (לא פחות מ-0), בכל הפריטים',badF.length===0&&cut>0&&E.frees.every(([pn])=>RAW[pn]),`${cut} פריטים הופחתו · ${badF.slice(0,3).map(x=>x.join(':')).join(' ')}`);
 ok('«זמין לכיסוי» = פנוי + רכש פתוח בכל הפריטים — בלי להוסיף את ההעברה שוב',E.sum);
 ok('פריט עם העברה: «זמין לכיסוי» אינו כולל את ההעברה',E.avail===Math.max(0,E.free)+Math.max(0,E.po)&&E.tr>0,JSON.stringify({free:E.free,po:E.po,tr:E.tr,avail:E.avail}));
 ok('«בדרך» — רכש פתוח בלבד; פריט בלי רכש אינו נחשב «עם רכש» בגלל העברה',E.otw===(E.po||0)&&E.none,`בדרך ${E.otw}`);

 /* 2 · הכרטיס בכלי המלא */
 const D=await F.evaluate(pn=>{const r=QF.all.find(x=>x.pn===pn);detail(r);const t=document.querySelector('#detail').textContent;return {tr:t.includes('מלאי בהעברה (לא זמין)'),av:t.includes('זמין לכיסוי (פנוי + רכש)'),strip:t.includes('בהעברה (לא זמין)')}},E.pn);
 ok('כלי מלא: «מלאי בהעברה (לא זמין)», «זמין לכיסוי (פנוי + רכש)» ורצועת המספרים',D.tr&&D.av&&D.strip,JSON.stringify(D));

 /* 3 · תצוגת 4 הנושאים — פס הכיסוי */
 const T=await open('?topics');await T.waitForSelector('#lite table');
 const C=await T.evaluate(pn=>{if(TP.view==='home'){TP.view='';tpRender()}const r=QF.all.find(x=>x.pn===pn);const d=document.createElement('div');d.innerHTML=tpdCoverBars(r);   /* פס «הזמנת הלקוח מול הכיסוי» שבכרטיס */
  const segs=[...d.querySelectorAll('.bar [class*="s-"]')].map(s=>s.className),t=d.textContent;
  return {trSeg:segs.some(c=>/\bs-tr\b/.test(c)),key:t.includes('(לא זמין — הופחת מהפנוי)'),free:segs.some(c=>/\bs-free\b/.test(c))}},E.pnC);
 ok('כרטיס 4 הנושאים (פריט עם הזמנת לקוח והעברה): אין מקטע «בהעברה» נפרד בפס; «בהעברה N (לא זמין — הופחת מהפנוי)» במקרא',!!E.pnC&&!C.trSeg&&C.key&&C.free,JSON.stringify(C));

 ok('אין שגיאות JS',!F.errs.length&&!T.errs.length,[...F.errs,...T.errs].slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
