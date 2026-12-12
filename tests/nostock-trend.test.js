/* ============ NOSTOCK_TREND — סטטוס 04/14 מוחרג מ«צריכה ראשונה» ומ«פיק החודש» (אושר 12.12) ============
   הכלל הקבוע: פריט בסטטוס 04 / 14 (לא פעיל / גמר המלאי, noStock) מוחרג לגמרי.
   «צריכה ראשונה» (tpFirst) ו«פיק החודש» (peakNow) לא בדקו אותו, ופריט סגור קיבל
   «לבדוק אם להגדיר תכנון לפריט». נמדד לפני התיקון: דוח אמיתי 5 / 0, הדמו 52 / 179.
   אותן פונקציות מזינות את תצוגת 4 הנושאים ואת הדלתות והכרטיס בכלי המלא. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.join(SD,'..','index.html')+'?topics');
 await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});await p.reload();await p.waitForSelector('#lite .tpwel');
 await p.setInputFiles('#f',XL);
 await p.waitForFunction(()=>typeof QF!=='undefined'&&QF&&QF.all&&QF.all.length>0&&!LOADJOB,null,{timeout:180000});
 await p.waitForTimeout(400);

 const R=await p.evaluate(()=>{const A=QF.all,closed=A.filter(r=>r.noStock);
  /* פריט סגור שהיה עונה על הכלל אילו היה פעיל — כדי לוודא שהבדיקה אינה ריקה */
  const asOpen=(f,r)=>{r.noStock=false;const v=f(r);r.noStock=true;return v};
  const trendTab=TOPICS.trend.rows();
  return {closed:closed.length,
   firstWould:closed.filter(r=>asOpen(tpFirst,r)).length,peakWould:closed.filter(r=>asOpen(peakNow,r)).length,
   first:A.filter(r=>r.noStock&&tpFirst(r)).length,peak:A.filter(r=>r.noStock&&peakNow(r)).length,
   doorFirst:firstRows().filter(r=>r.noStock).length,doorPeak:peakRows().filter(r=>r.noStock).length,
   tab:trendTab.filter(r=>r.noStock).length,
   firstOpen:firstRows().length,peakOpen:peakRows().length}});
 ok('בדמו יש פריטים סגורים שהיו נכנסים לשני הכללים (הבדיקה אינה ריקה)',R.firstWould>0&&R.peakWould>0,`${R.firstWould} / ${R.peakWould}`);
 ok('«צריכה ראשונה»: אף פריט בסטטוס 04/14',R.first===0&&R.doorFirst===0,`${R.first} / ${R.doorFirst}`);
 ok('«פיק החודש»: אף פריט בסטטוס 04/14',R.peak===0&&R.doorPeak===0,`${R.peak} / ${R.doorPeak}`);
 ok('לשונית «חריגת צריכה»: אף פריט בסטטוס 04/14',R.tab===0,String(R.tab));
 ok('פריטים פעילים עדיין נכנסים לשני הכללים',R.firstOpen>0&&R.peakOpen>0,`${R.firstOpen} / ${R.peakOpen}`);

 /* הכרטיס בכלי המלא: פריט סגור אינו מקבל את שורת «צריכה ראשונה» */
 const C=await p.evaluate(()=>{const r=QF.all.find(x=>x.noStock&&(()=>{x.noStock=false;const v=tpFirst(x);x.noStock=true;return v})());
  return r?{pn:r.pn,first:tpFirst(r),act:tpTopicAct('trend',r)}:null});
 ok('פריט סגור שצרך לראשונה: לא «צריכה ראשונה», ולא «לבדוק אם להגדיר תכנון»',!!C&&!C.first&&!/להגדיר תכנון/.test(C.act),C&&C.act);

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
