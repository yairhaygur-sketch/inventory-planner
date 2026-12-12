/* ============ TREND_MAIN — «חריגת צריכה»: ברירת המחדל היא «עולה ויורד» (שינוי מונה, אושר 12.12) ============
   «צריכה ראשונה» ו«פיק החודש» הם «לבדוק» בלי מספר. בדוח האמיתי היו 256 מתוך 494 שורות הנושא, והם הטביעו
   את שינויי נקודת ההזמנה. עכשיו: הרשימה בכניסה לנושא, המונה בלשונית ובסקירה — ביקוש עולה או יורד בלבד.
   «צריכה ראשונה» ו«פיק החודש» נשארים תת-קטגוריות, עם המונה שלהן, בלחיצה. שאר הנושאים בלי שינוי. */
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
 const gn=s=>+String(s||'').replace(/[^\d]/g,'');

 const R=await p.evaluate(()=>{const gn=s=>+String(s||'').replace(/[^\d]/g,'');
  const full=tpRows('trend',true),main=full.filter(r=>riseGap(r)>0||trendGap(r)>0);
  TP.view='';TP.tab='trend';TP.cat={};tpRender();
  const tiles=[...document.querySelectorAll('#lite .tile')].map(x=>({k:x.dataset.tpCat,l:x.querySelector('span').textContent,n:gn(x.querySelector('.v').textContent)}));
  const R={full:full.length,main:main.length,list:TP.list.length,listMain:TP.list.every(r=>riseGap(r)>0||trendGap(r)>0),
   nav:gn(document.querySelector('[data-tp-tab="trend"] .n').textContent),label:gn(document.querySelector('#lite .bar .mini').textContent),tiles,
   onlyFP:full.filter(r=>!(riseGap(r)>0)&&!(trendGap(r)>0)).length,
   first:full.filter(tpFirst).length,peak:full.filter(peakNow).length,
   other:['cust','short','fix'].map(k=>({k,nav:gn(document.querySelector(`[data-tp-tab="${k}"] .n`).textContent),n:tpRows(k,true).length}))};
  for(const k of ['first','peak']){TP.cat={trend:k};tpRender();R['cat_'+k]=TP.list.length}
  TP.cat={};TP.view='home';tpRender();
  const row=[...document.querySelectorAll('#lite .tpboard tbody tr')][TP_REAL.indexOf('trend')];
  R.home=gn(row.querySelector('.hcnt button').textContent);
  R.homeCats=[...row.querySelectorAll('.hc')].map(c=>({k:c.dataset.tpGocat,n:gn(c.querySelector('b').textContent)}));
  return R});
 ok('בדמו יש פריטים שהם רק «צריכה ראשונה» או «פיק החודש» (הבדיקה אינה ריקה)',R.onlyFP>0,String(R.onlyFP));
 ok('הרשימה בכניסה לנושא — ביקוש עולה או יורד בלבד',R.list===R.main&&R.listMain,`${R.list} מתוך ${R.full}`);
 ok('המונה בלשונית ו«N שורות» = עולה ויורד',R.nav===R.main&&R.label===R.main,`${R.nav} · ${R.label} · ${R.main}`);
 ok('בסקירה — אותו מונה',R.home===R.main,String(R.home));
 const t0=R.tiles[0];
 ok('האריח הראשון נקרא «עולה ויורד», לא «הכול», ומספרו כמו המונה',t0&&t0.k===''&&t0.l==='עולה ויורד'&&t0.n===R.main,JSON.stringify(t0));
 const tf=R.tiles.find(x=>x.k==='first'),tp=R.tiles.find(x=>x.k==='peak');
 ok('«צריכה ראשונה» ו«פיק החודש» — אריחים עם המונה המלא שלהם, ולחיצה מציגה בדיוק אותו מספר',
  tf&&tp&&tf.n===R.first&&tp.n===R.peak&&R.cat_first===R.first&&R.cat_peak===R.peak,`${tf&&tf.n}/${R.cat_first} · ${tp&&tp.n}/${R.cat_peak}`);
 ok('בסקירה — שתי תתי-הקטגוריות עם אותם מספרים',R.homeCats.find(c=>c.k==='first').n===R.first&&R.homeCats.find(c=>c.k==='peak').n===R.peak);
 ok('שאר הנושאים — המונה כמו קודם (כל הרשימה)',R.other.every(o=>o.nav===o.n),R.other.map(o=>`${o.k}:${o.nav}/${o.n}`).join(' '));

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
