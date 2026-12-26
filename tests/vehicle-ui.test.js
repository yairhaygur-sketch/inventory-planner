/* ============ VEHICLE_UI — הכניסה לעיצוב החדש, ומה שהוא אסור לו לשנות ============
   vehicle-ui.js הוא שכבת תצוגה שנטענת רק בלחיצה. שלוש טענות נבדקות כאן:
   1. מי שלא לחץ — הקובץ לא יורד, והכלי נפתח תמיד בעיצוב הקיים.
   2. המעבר לשני הכיוונים שומר דוח וסימונים, ואף שדה מחושב לא זז.
   3. המספרים בעיצוב החדש הם אותם מונים של הכלי, גם אחרי סינון לפי דגם. */
const {chromium}=require('playwright'),path=require('path');
const SD=__dirname,HTML='file://'+path.join(SD,'..','index.html'),XL=path.join(SD,'zmrp-demo.xlsx');
const out=[];const ok=(n,c,d)=>out.push(`${c?'PASS':'FAIL'} · ${n}${d!=null&&d!==''?'  ['+d+']':''}`);
const ENG=()=>JSON.stringify(ALL.map(r=>[r.pn,r.cat,r.free,r.po,r.cust,r.miss,r.rate,r.rop,r.ss,r.sugROP,r.sugSS,r.expCap,r.expShort]));
const num=s=>+String(s).replace(/[^\d]/g,'');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 const net=[],req=[],errs=[];
 await ctx.route('**/*',r=>{const u=r.request().url();req.push(u);
  if(/^(file|data|blob):/.test(u))return r.continue();net.push(u.slice(0,80));return r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
 const T=s=>p.locator('#gx '+s),W=n=>p.waitForTimeout(n),got=()=>req.filter(u=>/vehicle-ui\.js/.test(u)).length;
 const enter=async()=>{await p.click('#helpBtn');await p.click('#vehOpen');await p.waitForFunction(()=>window.vehicleUI&&document.body.classList.contains('gxon'));await W(500)};
 await p.goto(HTML+'?nobrief=1');await W(800);
 await p.setInputFiles('#f',XL);await p.waitForFunction(()=>typeof ALL!=='undefined'&&ALL.length>0,null,{timeout:60000});await W(1500);
 await p.evaluate(()=>{const t=document.getElementById('tourSkip');if(t&&t.offsetParent)t.click()});
 const e0=await p.evaluate(ENG);

 ok('לפני לחיצה הקובץ לא נטען',got()===0&&await p.evaluate(()=>!document.getElementById('gx')),got());
 await enter();
 ok('לחיצה בתפריט פותחת את העיצוב החדש',await T('.dock').count()===1&&got()===1,`טעינות ${got()}`);
 ok('הדוח נשאר טעון ואף שדה מחושב לא זז',await p.evaluate(ENG)===e0);

 /* המונים בסרגל = navCount, בכל מסך */
 const bad=[],keys=await T('.dock [data-v]').evaluateAll(L=>L.map(e=>e.dataset.v));
 for(const k of ['home','today','line','month','cap','catalog']){
  const n=await p.evaluate(k=>navCount(k).n,k),t=num(await T(`.dock [data-v=${k}] em`).first().innerText().catch(()=>'')||NaN);
  if(n!==t)bad.push(`${k}: ${t}≠${n}`)}
 ok('המונים בסרגל שווים למונים של הכלי',keys.length>=8&&!bad.length,bad.join(' · ')||`${keys.length} מסכים`);
 const g=(await T('.ug b').allInnerTexts()).map(num),home=await p.evaluate(()=>navCount('home').n);
 ok('שלוש קבוצות הדחופים מסתכמות למונה «לטיפול»',g.length===3&&g[0]+g[1]+g[2]===home,`${g.join('+')} = ${home}`);

 /* דגם: אותו סינון של הכלי */
 await T('.dock [data-v=catalog]').click();await W(400);
 const md=T('.stage .mb [data-md]').first(),mn=await md.getAttribute('data-md');await md.click();await W(600);
 const cat=await p.evaluate(()=>[navCount('catalog').n,ALL.filter(r=>SEL.model.has(r.model)).length]);
 ok('לחיצה על דגם מסננת את הכלי כולו',cat[0]===cat[1]&&cat[0]>0,`${mn}: ${cat}`);
 await T('.stage .mb .ma').click();await W(600);
 ok('«כל הדגמים» מנקה את הסינון',await p.evaluate(()=>SEL.model.size===0&&navCount('catalog').n===ALL.length));

 /* סינון עמודה + אקסל: הקובץ מכיל בדיוק את השורות שמוצגות */
 await T('[data-tb]').click();await W(400);await T('[data-cf=free]').click();await T('[data-cfa]').fill('5');await W(300);await p.keyboard.press('Enter');await W(300);
 const rows=num(await T('.tbh .n0').innerText()),exp=await p.evaluate(()=>ALL.filter(r=>r.free>=5).length);
 const [dl]=await Promise.all([p.waitForEvent('download'),T('.tbh [data-xg]').click()]);
 const X=require('xlsx'),wb=X.readFile(await dl.path()),ws=wb.Sheets[wb.SheetNames[0]],xr=X.utils.decode_range(ws['!ref']).e.r;
 ok('סינון עמודה: מה שמוצג הוא מה שיוצא לאקסל',rows===exp&&xr===rows,`מוצג ${rows} · צפוי ${exp} · בקובץ ${xr}`);

 /* סימונים בשני הכיוונים */
 await T('.dock [data-v=home]').click();await W(400);if(await T('.tbh').count()){await T('[data-tb]').click();await W(500)}
 const d0=await p.evaluate(()=>navCount('done').n);await T('.ud').first().click();await W(500);
 ok('«טופל» בעיצוב החדש נספר בכלי',await p.evaluate(()=>navCount('done').n)===d0+1);
 await T('[data-menu]').click();await T('[data-tool]').click();await W(500);
 ok('«לעיצוב הקיים» מחזיר לכלי באותו עמוד',await p.evaluate(()=>document.getElementById('gx').hidden&&!document.body.classList.contains('gxon'))&&await p.isVisible('#tbl'));
 await p.evaluate(()=>setMark(modeRows('home')[0],'handled'));await W(400);await enter();
 const h=await p.evaluate(()=>navCount('home').n);
 ok('סימון שנעשה בכלי הקיים מופיע בעיצוב החדש',num(await T('.dock [data-v=home] em').first().innerText())===h&&h===home-2&&got()===1,`${home} → ${h}`);
 /* setMark של הכלי הופך את הפריט המסומן ל«טופל». כל השאר חייבים להישאר זהים */
 const m0=new Map(JSON.parse(e0).map(r=>[r[0],JSON.stringify(r)])),mv=JSON.parse(await p.evaluate(ENG)).filter(r=>m0.get(r[0])!==JSON.stringify(r));
 ok('אחרי כל אלה זזו רק שני הפריטים שסומנו',mv.length===2&&mv.every(r=>r[1]==='טופל'),mv.map(r=>r[1]).join(','));

 /* פתיחה מחדש: תמיד הקיים. ?topics: אין כניסה */
 await p.reload();await W(900);
 ok('פתיחה מחדש מציגה את העיצוב הקיים',await p.evaluate(()=>!window.vehicleUI&&!document.body.classList.contains('gxon')));
 await p.goto(HTML+'?topics');await W(900);
 ok('ב-?topics אין כניסה לעיצוב החדש',!await p.isVisible('#vehOpen'));

 /* הקובץ לא ירד: הכלי ממשיך לעבוד ואומר זאת */
 const c2=await b.newContext();await c2.route(/vehicle-ui\.js/,r=>r.abort());const q=await c2.newPage();
 await q.goto(HTML+'?nobrief=1');await q.waitForTimeout(800);await q.evaluate(()=>document.getElementById('vehOpen').click());await q.waitForTimeout(400);
 ok('קובץ שלא נטען: הודעה, והכלי הקיים נשאר',await q.evaluate(()=>/לא נטען/.test(document.getElementById('toast').textContent)&&!document.getElementById('vehOpen').disabled&&!document.body.classList.contains('gxon')));

 ok('אפס בקשות רשת',net.filter(u=>!/fonts\.g/.test(u)).length===0,net.join(' ')||'—');
 ok('אפס שגיאות JS',errs.length===0,errs.join(' | '));
 await b.close();
 console.log(out.join('\n'));const f=out.filter(x=>x.startsWith('FAIL')).length;
 console.log(`\n${out.length-f}/${out.length} עברו`);process.exit(f?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('FAIL · '+e.message);process.exit(1)});
