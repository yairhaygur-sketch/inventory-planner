/* ============ EXCL_FILE — קובץ מוחרגים (בקשת המעתד 7.12) ============
   Excel עם שתי עמודות: מק״ט וסיבת החרגה. כל מק״ט בקובץ יוצא מכל החישוב בשני הכלים — כמו נטרול:
   מחוץ לנושאים, לתורים, ל«בוער עכשיו», לקובץ העדכון ל-SAP ולהמלצת הפרופיל; נשאר ב«כל הפריטים»
   עם התג «מוחרג» והסיבה. הרשימה נשמרת בדפדפן ושורדת רענון. קובץ חדש מחליף אותה אחרי תצוגה של
   כמה נוספו וכמה ירדו. ביטול לפריט — מהכרטיס ומרשימת «מוחרגים». בלי קובץ — אין שום שינוי.
   הכול על נתוני ההדגמה הסינתטיים (zmrp-demo.xlsx). */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const XLSX=require('xlsx');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx'),HTML='file://'+path.join(SD,'..','index.html');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
const xbuf=aoa=>{const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),'גיליון1');return XLSX.write(wb,{type:'buffer',bookType:'xlsx'})};
const xfile=(name,aoa)=>({name,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:xbuf(aoa)});
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
 const load=async(q)=>{await p.goto(HTML+q);await p.setInputFiles('#f',XL);
  await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000})};
 await load('?topics');await p.waitForSelector('#lite table');
 await p.evaluate(()=>{for(const k of Object.keys(MARKS))delete MARKS[k];apply()});
 const fixFile=async(name,aoa)=>{await p.setInputFiles('#fx',xfile(name,aoa));await p.waitForFunction(()=>!!EXCL_PEND,null,{timeout:10000})};

 /* 1 · בלי קובץ — אין שום החרגה */
 const Z=await p.evaluate(()=>({excl:EXCL,n:QF.all.filter(isExcl).length,cat:QF.all.filter(r=>r.cat==='מוחרג').length,lbl:MARK_LABEL.excluded,neu:isNeuT('excluded')&&!NEUTRAL_T.includes('excluded'),
  btn:(document.querySelector('#lite [data-exopen]')||{}).textContent||''}));
 ok('בלי קובץ: אין רשימה ואף פריט אינו מוחרג',Z.excl===null&&Z.n===0&&Z.cat===0,JSON.stringify(Z));
 ok('«מוחרג» מתנהג כמו נטרול (isNeuT) אבל אינו סוג נטרול ידני, והכפתור «מוחרגים» בכותרת',Z.lbl==='מוחרג'&&Z.neu&&/^מוחרגים$/.test(Z.btn.trim()),Z.btn);

 /* 2 · שלושה פריטים: בקובץ ה-SAP, בהזמנות לקוח ובשינוי פרופיל */
 const P=await p.evaluate(()=>{const inAll=k=>Object.keys(TOPICS).filter(k=>k!=='all').some(x=>tpRows(x,true).some(r=>markKey(r)===k));
  const fix=decisionList('fix').find(r=>!r.mark&&inAll(markKey(r)));const cust=tpBurnRows().find(r=>!r.mark&&r!==fix);
  const prof=QF.all.find(r=>!r.mark&&profActive(r)&&r!==fix&&r!==cust);
  return [fix,cust,prof].map(r=>r&&{pn:r.pn,key:markKey(r)})});
 ok('נמצאו שלושה פריטים לבדיקה (SAP · בוער · פרופיל)',P.every(Boolean),JSON.stringify(P));
 const [FX,CU,PR]=P;

 /* 3 · טעינה: תצוגה מקדימה, ושום דבר לא משתנה עד האישור */
 await fixFile('מוחרגים.xlsx',[['מק"ט','סיבת החרגה'],[FX.pn,'פריט ישן'],[CU.pn,'לקוח פרויקט'],[PR.pn,''],['  '+FX.pn+' ','כפול — הסיבה האחרונה'],['',''],['NOT-IN-REPORT-1','לא בדוח']]);
 const V=await p.evaluate(()=>({open:document.getElementById('modalwrap').classList.contains('open'),txt:document.querySelector('#mbody .excl').textContent,
  applied:EXCL,n:EXCL_PEND.res.n,dup:EXCL_PEND.res.dup,noRs:EXCL_PEND.res.noRs,head:EXCL_PEND.res.head,title:document.getElementById('mtitle').textContent}));
 ok('תצוגה מקדימה: «קובץ מוחרגים», 4 מק״טים, 4 נוספו, 0 ירדו',V.open&&V.title==='קובץ מוחרגים'&&V.n===4&&/4\s*נוספו/.test(V.txt)&&/0\s*ירדו/.test(V.txt),V.txt.slice(0,140));
 ok('מק״ט כפול (גם עם רווחים) — נספר פעם אחת, הסיבה האחרונה; שורה ריקה נזרקת; 1 בלי סיבה',V.dup===1&&V.noRs===1&&V.head,JSON.stringify({dup:V.dup,noRs:V.noRs,head:V.head}));
 ok('לפני האישור — הרשימה לא נשמרה ושום פריט לא הוחרג',V.applied===null&&(await p.evaluate(()=>QF.all.filter(isExcl).length))===0);
 await p.click('#exApply');

 /* 4 · אחרי האישור — יוצאים מכל החישוב, כמו נטרול */
 const A=await p.evaluate(P=>{const inAll=k=>Object.keys(TOPICS).filter(k=>k!=='all').some(x=>tpRows(x,true).some(r=>markKey(r)===k));
  const g=k=>ALL.find(x=>markKey(x)===k),keys=P.map(x=>x.key);
  const ls=JSON.parse(localStorage.getItem(EXCL_KEY)||'null');
  return {fixOut:!decisionList('fix').some(r=>markKey(r)===keys[0]),sapOut:!sapMassRows(QF.all).some(row=>row[0]===P[0].pn),
   topicsOut:keys.every(k=>!inAll(k)),burnOut:!tpBurnRows().some(r=>markKey(r)===keys[1]),profOut:!profInfo(g(keys[2]))&&!profActive(g(keys[2])),
   marked:keys.every(k=>(QF.marked||[]).some(r=>markKey(r)===k)),cat:keys.map(k=>g(k).cat),isN:keys.every(k=>isNeutral(g(k))),
   neuList:tpNeuRows().length,allRows:keys.every(k=>tpRows('all',true).some(r=>markKey(r)===k)),
   note:g(keys[0]).mark.note,why:g(keys[1]).why.map(w=>w[1]).join(' | '),
   ls:ls&&Object.keys(ls.byPn).length,file:ls&&ls.file,head:document.querySelector('#lite [data-exopen]').textContent,
   modal:document.getElementById('modalwrap').classList.contains('open')}},P);
 ok('יוצאים מקובץ העדכון ל-SAP, מארבעת הנושאים, מ«בוער עכשיו» ומשינוי פרופיל',A.fixOut&&A.sapOut&&A.topicsOut&&A.burnOut&&A.profOut,JSON.stringify(A).slice(0,200));
 ok('בתור «מסומנים», הסיווג «מוחרג», ונחשבים מנוטרלים — אבל לא ברשימת «מנוטרלים»',A.marked&&A.cat.every(c=>c==='מוחרג')&&A.isN&&A.neuList===0,A.cat.join());
 ok('נשארים ב«כל הפריטים»',A.allRows);
 ok('הסיבה האחרונה נשמרה על הפריט, וההסבר אומר «מוחרג מקובץ המוחרגים»',A.note==='כפול — הסיבה האחרונה'&&/מוחרג מקובץ המוחרגים — לקוח פרויקט/.test(A.why),A.why.slice(0,90));
 ok('נשמר בדפדפן: 4 מק״טים ושם הקובץ; הכותרת «מוחרגים (4)»; החלון חזר לרשימה',A.ls===4&&A.file==='מוחרגים.xlsx'&&/מוחרגים \(4\)/.test(A.head)&&A.modal,A.head);

 /* 5 · «כל הפריטים»: התג «מוחרג» והסיבה בעמודת «נושא» */
 const T=await p.evaluate(k=>{const c=TOPICS.all.cols.find(c=>c.k==='topic'),r=ALL.find(x=>markKey(x)===k);return {h:c.h(r),v:c.v(r)}},CU.key);
 ok('«כל הפריטים»: «מוחרג · לקוח פרויקט»',/מוחרג · לקוח פרויקט/.test(T.h)&&T.v==='מוחרג',T.h.slice(0,120));

 /* 6 · רשימת המוחרגים בחלון: שורה לכל מק״ט, «לא בדוח הנוכחי», כפתור ביטול */
 const W=await p.evaluate(()=>{const rows=[...document.querySelectorAll('#mbody .extbl tbody tr')].map(tr=>tr.textContent);
  return {n:rows.length,miss:rows.some(t=>/NOT-IN-REPORT-1.*לא בדוח הנוכחי.*לא בדוח/.test(t)),btns:document.querySelectorAll('#mbody [data-exoff]').length,
   sum:document.querySelector('#mbody .excl').textContent}});
 ok('החלון: 4 שורות עם «בטל החרגה», «3 מהם בדוח הנוכחי», ומק״ט שאינו בדוח מסומן',W.n===4&&W.btns===4&&W.miss&&/3 מהם בדוח הנוכחי/.test(W.sum),W.sum.slice(0,160));
 await p.evaluate(()=>document.getElementById('modalwrap').classList.remove('open'));

 /* 7 · שורד רענון והעלאת ZMRP מחדש */
 await load('?topics');
 const R=await p.evaluate(P=>({n:QF.all.filter(isExcl).length,cat:P.map(x=>ALL.find(r=>markKey(r)===x.key).cat)}),P);
 ok('אחרי רענון והעלאת הדוח מחדש — עדיין 3 פריטים מוחרגים',R.n===3&&R.cat.every(c=>c==='מוחרג'),JSON.stringify(R));

 /* 8 · הכרטיס בארבעת הנושאים: הסיבה וביטול. סימון ידני נשמר מתחת להחרגה וחוזר אחריה */
 const C=await p.evaluate(P=>{const g=k=>ALL.find(x=>markKey(x)===k);setMark(g(P[1].key),'handled','סימון ידני');
  const r=g(P[1].key),catEx=r.cat;TP.tab='all';TP.view='';tpRender();tpdShow(r);
  const d=document.querySelector('#tpd .dexcl'),txt=d?d.textContent:'',neuBtns=document.querySelectorAll('#tpd [data-tpd="neu"]').length,
   prev=(document.querySelector('#tpd .tpprev')||{}).textContent||'';
  d.querySelector('[data-exoff]').click();const r2=g(P[1].key);
  return {txt,neuBtns,catEx,prev,after:r2.cat,mk:(r2.mark||{}).t,n:exclN(),back:!isExcl(r2)}},P);
 ok('כרטיס: «מוחרג — לקוח פרויקט», «בטל החרגה», בלי כפתורי נטרול',/מוחרג — לקוח פרויקט/.test(C.txt)&&/בטל החרגה/.test(C.txt)&&C.neuBtns===0,C.txt.slice(0,80));
 ok('הערת הכרטיס: «מוחרג מקובץ המוחרגים»',/מוחרג מקובץ המוחרגים/.test(C.prev),C.prev.slice(0,90));
 ok('ההחרגה גוברת על «טופל»; אחרי ביטול — «טופל» חוזר, והרשימה 3',C.catEx==='מוחרג'&&C.back&&C.mk==='handled'&&C.n===3,JSON.stringify(C).slice(-90));
 await p.evaluate(k=>{setMark(ALL.find(x=>markKey(x)===k),'','')},CU.key);

 /* 9 · קובץ חדש מחליף את הרשימה — אחרי תצוגה של נוספו / ירדו / נשארו; «ביטול» משאיר */
 await fixFile('מוחרגים2.xlsx',[['מק"ט','סיבת החרגה'],[FX.pn,'סיבה חדשה'],[CU.pn,'שוב']]);
 const N1=await p.evaluate(()=>document.querySelector('#mbody .excl').textContent);
 ok('קובץ חדש: «1 נוספו», «2 ירדו», «1 נשארו», ל-1 השתנתה הסיבה',/1\s*נוספו/.test(N1)&&/2\s*ירדו/.test(N1)&&/1\s*נשארו/.test(N1)&&/ל-1 מהם השתנתה הסיבה/.test(N1),N1.slice(0,200));
 await p.click('#exCancel');
 const N2=await p.evaluate(()=>({n:exclN(),pend:EXCL_PEND,file:EXCL.file}));
 ok('«ביטול» — הרשימה הקיימת נשארת',N2.n===3&&N2.pend===null&&N2.file==='מוחרגים.xlsx',JSON.stringify(N2));
 await fixFile('מוחרגים2.xlsx',[['מק"ט','סיבת החרגה'],[FX.pn,'סיבה חדשה'],[CU.pn,'שוב']]);await p.click('#exApply');
 const N3=await p.evaluate(P=>({n:exclN(),ex:P.map(x=>isExcl(ALL.find(r=>markKey(r)===x.key))),note:ALL.find(r=>markKey(r)===P[0].key).mark.note,
  prof:profActive(ALL.find(r=>markKey(r)===P[2].key))}),P);
 ok('«החלף את הרשימה»: 2 מק״טים; מי שירד חוזר לחישוב (גם המלצת הפרופיל), והסיבה התעדכנה',N3.n===2&&N3.ex.join()==='true,true,false'&&N3.note==='סיבה חדשה'&&N3.prof,JSON.stringify(N3));

 /* 10 · ביטול לפריט מתוך החלון, ו«בטל את כל ההחרגות» */
 const X=await p.evaluate(k=>{exclOpen();document.querySelector(`#mbody [data-exoff="${CSS.escape(exclKey(ALL.find(r=>markKey(r)===k).pn))}"]`).click();
  const a={n:exclN(),rows:document.querySelectorAll('#mbody .extbl tbody tr').length};document.getElementById('exClear').click();
  return {...a,after:EXCL,ls:localStorage.getItem(EXCL_KEY),nEx:QF.all.filter(isExcl).length}},FX.key);
 ok('«בטל החרגה» בחלון — השורה יורדת והרשימה 1',X.n===1&&X.rows===1,JSON.stringify(X));
 ok('«בטל את כל ההחרגות» — הרשימה נמחקת מהדפדפן ואף פריט אינו מוחרג',X.after===null&&X.ls===null&&X.nEx===0,JSON.stringify(X));
 await p.evaluate(()=>document.getElementById('modalwrap').classList.remove('open'));

 /* 11 · קובץ בלי שורת כותרות — העמודה הראשונה מק״ט; קובץ בלי מק״טים — שגיאה, בלי שינוי */
 await fixFile('בלי-כותרות.xlsx',[['PN-07X','מק״ט שמתחיל ב-PN אינו כותרת'],[FX.pn,'בלי כותרת']]);
 const H=await p.evaluate(()=>({n:EXCL_PEND.res.n,head:EXCL_PEND.res.head,txt:document.querySelector('#mbody .excl').textContent}));
 ok('בלי כותרות: שני המק״טים נקראים (גם מק״ט שמתחיל ב-PN), ואזהרה שהעמודה הראשונה נקראה כמק״ט',H.n===2&&!H.head&&/לא נמצאה שורת כותרות/.test(H.txt));
 await p.click('#exCancel');
 await p.setInputFiles('#fx',xfile('ריק.xlsx',[['מק"ט','סיבת החרגה']]));await p.waitForTimeout(400);
 const E=await p.evaluate(()=>({pend:EXCL_PEND,ex:EXCL,toast:(document.getElementById('toast')||{}).textContent||''}));
 ok('קובץ בלי מק״טים — הודעת שגיאה ושום שינוי',E.pend===null&&E.ex===null&&/לא נמצאו מק״טים/.test(E.toast),E.toast.slice(0,80));
 await p.evaluate(()=>document.getElementById('modalwrap').classList.remove('open'));

 /* 12 · הכלי המלא: אותה רשימה, כפתור בתפריט הדוח, כרטיס עם ביטול, ומחוץ לקובץ ה-SAP */
 await p.evaluate(()=>{exclSet({byPn:{},ts:Date.now()},'');});
 await fixFile('מוחרגים.xlsx',[['מק"ט','סיבת החרגה'],[FX.pn,'פריט ישן']]);await p.click('#exApply');
 await load('');
 const F=await p.evaluate(k=>{const r=ALL.find(x=>markKey(x)===k),mp=marksPanel(r);
  return {cat:r.cat,sap:sapMassRows(QF.all).some(row=>row[0]===r.pn),mp:/מוחרג מקובץ המוחרגים<\/b> — פריט ישן/.test(mp)&&/data-exoff/.test(mp)&&!/data-t="neutral"/.test(mp),
   exN:document.getElementById('exN').textContent,btn:!!document.getElementById('exBtn'),inp:!!document.getElementById('fx')}},FX.key);
 ok('הכלי המלא: «מוחרג», לא בקובץ ה-SAP, והכרטיס מציג את הסיבה ו«בטל החרגה» במקום כפתורי הסימון',F.cat==='מוחרג'&&!F.sap&&F.mp,JSON.stringify(F));
 ok('הכלי המלא: «מוחרגים (1)» ו«⭱ קובץ מוחרגים» בתפריט הדוח',F.btn&&F.inp&&F.exN==='(1)',F.exN);
 const F2=await p.evaluate(k=>{document.getElementById('exBtn').click();const t=document.querySelector('#mbody .excl').textContent;
  document.querySelector('#mbody [data-exoff]').click();const r=ALL.find(x=>markKey(x)===k);
  return {t,cat:r.cat,ex:EXCL,exN:document.getElementById('exN').textContent}},FX.key);
 ok('הכלי המלא: «בטל החרגה» מהרשימה — הפריט חוזר לסיווג הרגיל',/1 מק״טים מוחרגים/.test(F2.t)&&F2.cat!=='מוחרג'&&F2.ex===null&&F2.exN==='',JSON.stringify(F2).slice(-80));

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
