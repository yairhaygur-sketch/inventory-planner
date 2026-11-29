/* ============ TRANSFER_IN_FREE — מלאי בהעברה כבר בתוך «מלאי פנוי» (אושר 29.11) ============
   ב-SAP «מלאי פנוי» כולל את המלאי שבהעברה. הכיסוי הוא פנוי + רכש פתוח בלבד; «בהעברה» מוצג
   כ«מתוך הפנוי», אינו «בדרך» ואינו רכש. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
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
  return {n:A.length,nt:T.length,sum,pn:t.pn,pnC:tc&&tc.pn,avail:t.avail,free:t.free,po:t.po,tr:t.transfer,
   otw:SCOL.otw.val(t),none:custGroups(A).none.includes(t)===(t.po<=0)}});
 ok('בדוח ההדגמה יש פריטים עם מלאי בהעברה',E.nt>0,`${E.nt}/${E.n}`);
 ok('«זמין לכיסוי» = פנוי + רכש פתוח בכל הפריטים — בלי להוסיף את ההעברה שוב',E.sum);
 ok('פריט עם העברה: «זמין לכיסוי» אינו כולל את ההעברה',E.avail===Math.max(0,E.free)+Math.max(0,E.po)&&E.tr>0,JSON.stringify({free:E.free,po:E.po,tr:E.tr,avail:E.avail}));
 ok('«בדרך» — רכש פתוח בלבד; פריט בלי רכש אינו נחשב «עם רכש» בגלל העברה',E.otw===(E.po||0)&&E.none,`בדרך ${E.otw}`);

 /* 2 · הכרטיס בכלי המלא */
 const D=await F.evaluate(pn=>{const r=QF.all.find(x=>x.pn===pn);detail(r);const t=document.querySelector('#detail').textContent;return {tr:t.includes('מלאי בהעברה (מתוך הפנוי)'),av:t.includes('זמין לכיסוי (פנוי + רכש)'),strip:t.includes('בהעברה (מתוך הפנוי)')}},E.pn);
 ok('כלי מלא: «מלאי בהעברה (מתוך הפנוי)» ו«זמין לכיסוי (פנוי + רכש)»',D.tr&&D.av,JSON.stringify(D));

 /* 3 · תצוגת 4 הנושאים — פס הכיסוי */
 const T=await open('?topics');await T.waitForSelector('#lite table');
 const C=await T.evaluate(pn=>{if(TP.view==='home'){TP.view='';tpRender()}const r=QF.all.find(x=>x.pn===pn);const d=document.createElement('div');d.innerHTML=tpdCoverBars(r);   /* פס «הזמנת הלקוח מול הכיסוי» שבכרטיס */
  const segs=[...d.querySelectorAll('.bar [class*="s-"]')].map(s=>s.className),t=d.textContent;
  return {trSeg:segs.some(c=>/\bs-tr\b/.test(c)),key:t.includes('מתוך הפנוי: '),free:segs.some(c=>/\bs-free\b/.test(c))}},E.pnC);
 ok('כרטיס 4 הנושאים (פריט עם הזמנת לקוח והעברה): אין מקטע «בהעברה» נפרד בפס; «מתוך הפנוי: N בהעברה» במקרא',!!E.pnC&&!C.trSeg&&C.key&&C.free,JSON.stringify(C));

 ok('אין שגיאות JS',!F.errs.length&&!T.errs.length,[...F.errs,...T.errs].slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
