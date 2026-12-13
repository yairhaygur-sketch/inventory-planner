/* ============ ZD_ZERO — «צפי סיום מלאי» לא מוצגת ב«מלאי 0 עכשיו» (12.12, בקשת המעתד) ============
   מסקירת Figma: ב«חוסרים», בתת-הקטגוריה «מלאי 0 עכשיו», כל העמודה הייתה «—». זה לפי הגדרה:
   אין מלאי פנוי, ולכן אין צפי סיום (tpdDays דורש free>0).
   · ב«מלאי 0 עכשיו»: העמודה לא בטבלה. בבורר העמודות היא מסומנת «לא בתת-הקטגוריה הזו».
   · ב«הכול» וב«צפוי להיגמר החודש»: העמודה בטבלה, כמו קודם, ובה תאריכים.
   · CSV של הלשונית: אותן כותרות בכל תת-קטגוריה, כולל «צפי סיום מלאי» — הייצוא לא השתנה. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML+'?nobrief=1&topics');await p.evaluate(()=>localStorage.clear());await p.reload();
 await p.setInputFiles('#f',XL);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});
 await p.waitForSelector('#lite');await p.waitForTimeout(300);
 const S=await p.evaluate(()=>{const st=ck=>{TP.view='list';TP.tab='short';TP.cat.short=ck;tpRender();
   const ths=[...document.querySelectorAll('#lite .tw thead th')].map(th=>th.textContent.trim());
   const i=ths.findIndex(x=>x.startsWith('צפי סיום מלאי'));
   const cells=i<0?[]:[...document.querySelectorAll('#lite .tw tbody tr')].map(tr=>tr.children[i]&&tr.children[i].textContent.trim()).filter(x=>x!=null);
   /* כותרות ה-CSV — אותו חישוב כמו tpCsv */
   const csv=TP_HEAD.concat(TOPICS.short.cols).flatMap(c=>c.x||[[c.l,c.v]]).map(x=>x[0]);
   return {has:i>=0,n:cells.length,dates:cells.filter(x=>/\d/.test(x)).length,rows:tpRows('short',false).length,
    zd:tpRows('short',false).filter(r=>tpZeroDate(r)).length,csv:csv.includes('צפי סיום מלאי'),nth:ths.length}};
  const o={zero:st('zero'),month:st('month'),all:st('')};
  TP.cat.short='zero';tpRender();const btn=document.querySelector('#lite [data-tp="cols"]');if(btn)btn.click();
  const pan=document.querySelector('#lite .tpcols, #lite [data-tp-cols]');o.note=!!pan&&/לא בתת-הקטגוריה הזו/.test(pan.textContent);o.panel=!!pan;
  TP.cat.short='';tpRender();return o});
 ok('«מלאי 0 עכשיו»: אין צפי סיום לאף שורה (לפי הגדרה)',S.zero.rows>0&&S.zero.zd===0,JSON.stringify(S.zero));
 ok('«מלאי 0 עכשיו»: העמודה «צפי סיום מלאי» לא בטבלה',!S.zero.has,JSON.stringify(S.zero));
 ok('«צפוי להיגמר החודש»: העמודה בטבלה, ובה תאריכים',S.month.has&&S.month.n>0&&S.month.dates===S.month.n,JSON.stringify(S.month));
 ok('«הכול»: העמודה בטבלה, כמו קודם',S.all.has&&S.all.dates>0,JSON.stringify(S.all));
 ok('…ובטבלה של «מלאי 0 עכשיו» בדיוק עמודה אחת פחות מאשר ב«צפוי להיגמר החודש»',S.zero.nth===S.month.nth-1,S.zero.nth+' מול '+S.month.nth);
 ok('CSV: «צפי סיום מלאי» נשארת בכותרות — הייצוא לא השתנה',S.zero.csv&&S.all.csv,'');
 if(S.panel)ok('בורר העמודות ב«מלאי 0 עכשיו» מסביר למה העמודה לא בטבלה',S.note,'');
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(bad?`\n${bad} FAIL`:'\nכל הבדיקות עברו');process.exit(bad?1:0)})();
