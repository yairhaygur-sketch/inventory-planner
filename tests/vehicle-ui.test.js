/* ============ VEHICLE_UI — הכניסה לעיצוב החדש, ומה שהוא אסור לו לשנות ============
   vehicle-ui.js הוא שכבת תצוגה שנטענת רק בלחיצה. שלוש טענות נבדקות כאן:
   1. מי שלא לחץ — הקובץ לא יורד, והכלי נפתח תמיד בעיצוב הקיים.
   2. המעבר לשני הכיוונים שומר דוח וסימונים, ואף שדה מחושב לא זז.
   3. המספרים בעיצוב החדש הם אותם מונים של הכלי, גם אחרי סינון לפי דגם.
   NAV_TOPICS (30.12): הניווט הוא של «4 הנושאים». השמות והמונים של הלשוניות ושל תתי-הקטגוריות
   מושווים ל-?topics עצמו, בלי דוח ETA ואיתו; ו«אחורה», מקש Tab ותפריט «עוד».
   MISS_VALUE (30.12): «שווי החוסר» הוא הכמות שבעמודת «חסר» כפול המחיר, בשורה ובסכום של כל קבוצה. */
const {chromium}=require('playwright'),path=require('path');
const SD=__dirname,HTML='file://'+path.join(SD,'..','index.html'),XL=path.join(SD,'zmrp-demo.xlsx'),XE=path.join(SD,'zmrp-demo-eta.xlsx');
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
 ok('לחיצה בתפריט פותחת את העיצוב החדש',await T('.tnv').count()===1&&got()===1,`טעינות ${got()}`);
 ok('הדוח נשאר טעון ואף שדה מחושב לא זז',await p.evaluate(ENG)===e0);

 /* המונים בסרגל = navCount, בכל מסך */
 const bad=[],keys=await T('.tnv [data-v]').evaluateAll(L=>L.map(e=>e.dataset.v));
 for(const k of ['home','line','cap','catalog']){
  const n=await p.evaluate(k=>navCount(k).n,k),t=num(await T(`.tnv [data-v=${k}] em`).first().textContent().catch(()=>'')||NaN);
  if(n!==t)bad.push(`${k}: ${t}≠${n}`)}
 ok('המונים בסרגל שווים למונים של הכלי',keys.join()==='home,T1,T2,T3,T4,catalog,line,cap,applied'&&!bad.length,bad.join(' · ')||`${keys.length} מסכים`);
 const g=(await T('.ug b').allInnerTexts()).map(num),home=await p.evaluate(()=>navCount('home').n);
 ok('שלוש קבוצות הדחופים מסתכמות למונה «לטיפול»',g.length===3&&g[0]+g[1]+g[2]===home,`${g.join('+')} = ${home}`);

 /* MISS_VALUE: הסכום מחושב מהכמות שמוצגת באותה שורה, ולא מצריכה של חודש. בלי מחיר: «-» */
 {const S=await T('.ul').evaluate(u=>{const o=[];for(const e of u.children){if(e.tagName==='H3')o.push([(e.querySelector('span')||{}).textContent||'',[]]);else{const d=e.querySelector('[data-ud]');if(d&&o.length)o[o.length-1][1].push(d.dataset.ud)}}
   return o.map(([t,p])=>{const m={};p.forEach(n=>{const r=ALL.find(x=>x.pn===n),v=r.miss*r.price;if(v>0)m[r.currency]=(m[r.currency]||0)+v});return [t,Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([c,v])=>money(v,c)).join(' · '),p.length]})});
  const cur=t=>t.split('·').map(x=>x.trim()).sort().join('|'),d=S.filter(([t,w])=>cur(t)!==cur(w));
  ok('הסכום ליד כל קבוצת דחופים = חסר כפול מחיר, של השורות שמתחתיו',S.length===3&&S.every(x=>x[1]&&x[2])&&!d.length,d.map(([t,w])=>`${t} ≠ ${w}`).join(' ; ')||S.map(x=>x[2]).join('+'));
  await T('[data-tb]').click();await W(400);
  const R=await T('.tbw').evaluate(w=>{const H=[...w.querySelectorAll('thead th')].map(e=>e.innerText.replace(/[▲▼]/g,'').trim()),a=H.indexOf('חסר'),b=H.indexOf('שווי החוסר');
   return a<0||b<0?[]:[...w.querySelectorAll('tbody tr')].map(t=>{const r=ALL.find(x=>x.pn===t.dataset.tr);return [t.children[a].innerText.trim(),t.children[b].innerText.trim(),r.price||0]})});
  const e=R.filter(([m,v,c])=>{const w=Math.round(num(m)*c);return w?num(v)!==w:v!=='-'}),n=R.filter(x=>x[1]!=='-').length;
  ok('בטבלה: «שווי החוסר» = העמודה «חסר» כפול המחיר, בכל שורה',R.length>=100&&n>50&&n<R.length&&!e.length,e.length?`${e.length} מתוך ${R.length} שורות, למשל ${e[0][0]} × ${e[0][2]} ≠ ${e[0][1]}`:`${n} עם סכום, ${R.length-n} בלי מחיר`);
  await T('[data-tb]').click();await W(400)}

 /* NAV_TOPICS: כל לשונית ותת-קטגוריה מול ?topics עצמו, בלי דוח ETA ואיתו */
 const cl=s=>String(s).replace(/\s+/g,' ').trim(),TT={T1:'cust',T2:'trend',T3:'short',T4:'fix'};
 const lite=async eta=>{const q=await ctx.newPage();await q.goto(HTML+'?topics');await W(500);if(eta)await q.setInputFiles('#fe',XE);await q.setInputFiles('#f',XL);
  await q.waitForFunction(()=>typeof QF!=='undefined'&&QF&&document.querySelector('#lite [data-tp-tab]'),null,{timeout:60000});await q.waitForTimeout(900);
  const o=await q.evaluate(()=>{const o={};document.querySelectorAll('#lite [data-tp-tab]').forEach(e=>{const n=e.querySelector('.n').textContent,u=e.querySelector('.u');o[e.dataset.tpTab]=[e.firstChild.textContent,n,u?u.textContent:'',{}]});
   document.querySelectorAll('#lite [data-tp-gocat]').forEach(e=>o[e.dataset.tpGo][3][e.dataset.tpGocat]=[e.querySelector('span').textContent,e.querySelector('b').textContent]);return o});await q.close();return o};
 const same=async(eta)=>{const L=await lite(eta),d=[];let n=0;for(const k in TT){const l=L[TT[k]],b=T(`.tnv [data-v=${k}]`);
   const got=[await b.evaluate(e=>e.firstChild.textContent),await b.locator('em').innerText(),await b.locator('i').count()?await b.locator('i').innerText():''].map(cl).join('|'),want=l.slice(0,3).map(cl).join('|');
   if(got!==want)d.push(`${k}: ${got} ≠ ${want}`);n++;await b.click();await W(300);
   for(const c in l[3]){const e=T(`.pls [data-m="${k}:${c}"]`),g2=[await e.locator('bdi').innerText(),await e.locator('em').innerText()].map(cl).join('|'),w2=l[3][c].map(cl).join('|');n++;if(g2!==w2)d.push(`${k}:${c}: ${g2} ≠ ${w2}`)}}
  const b=await T('.tnv [data-v=catalog]').evaluate(e=>e.firstChild.textContent+'|'+e.querySelector('em').textContent);if(cl(b)!==cl(L.all[0]+'|'+L.all[1]))d.push(b);return [d,n]};
 {const [d,n]=await same(false);ok('הלשוניות ותתי-הקטגוריות זהות ל-4 הנושאים, בלי דוח ETA',!d.length&&n===18,d.join(' · ')||`${n} שמות ומונים`)}
 ok('בלי דוח ETA: «ייגמר לפני האספקה הבאה» הוא «—» ולא 0',await (async()=>{await T('.tnv [data-v=T3]').click();await W(300);return cl(await T('.pls [data-m="T3:eta"] em').innerText())==='—'})());

 /* «עוד»: שלושת המסכים שאינם נושאים */
 await T('[data-nmo]').click();const mv0=await T('.nvm > div button').evaluateAll(L=>L.filter(e=>e.getClientRects().length).map(e=>e.dataset.v).join());
 await p.keyboard.press('Escape');const mv1=await T('.nvm > div').evaluate(e=>e.hidden);
 ok('«עוד» פותח את מעקב רכש, עודף ומת ובקרת יישום, ו-Esc סוגר',mv0==='line,cap,applied'&&mv1,mv0);

 /* קובץ ה-SAP מנושא 4 הוא הרשימה של «פרמטרי תכנון», ומ-SS_FREQ (1.1.2027) גם פריטי המטריצה שכבר
    בטיפול אחר (sapAddRows). המספר על הכפתור הוא מספר השורות בקובץ — כמו בתצוגה שלפני ההורדה. */
 const shutP=()=>p.evaluate(()=>document.getElementById('modalwrap').classList.remove('open'));
 await T('.tnv [data-v=T4]').click();await W(400);const sn=num((await T('.xp [data-xl=sapXls]').innerText()).split(',').pop()),[sm,sx]=await p.evaluate(()=>[navCount('month').n,sapAddRows('').length]);
 ok('קובץ ה-SAP בנושא 4 הוא הרשימה של «פרמטרי תכנון», ופריטי המטריצה שבטיפול אחר',sn===sm+sx&&sm>0&&sx>0,`${sn} = ${sm} + ${sx}`);
 await T('.xp [data-xl=sapXls]').click();await W(300);const sp=await p.evaluate(()=>document.getElementById('sapIn').textContent);await shutP();await W(200);
 ok('והמספר שעל הכפתור הוא מספר השורות בקובץ',num(sp)===sn,`${sp} = ${sn}`);
 /* טבלה מסוננת: הקובץ של מה שבסינון, והתוספת באותו סינון */
 await T('.pls [data-m=month]').click();await W(300);await T('.hdr [data-tb]').click();await W(400);await T('#TB [data-cf=free]').click();await T('[data-cfb]').fill('0');await W(300);await p.keyboard.press('Enter');await W(300);
 const fn=num((await T('.tbb [data-xs]').innerText()).split(',').pop()),fw=await p.evaluate(()=>decisionList('month').concat(sapAddRows('')).filter(r=>r.free<=0).length);
 await T('.tbb [data-xs]').click();await W(400);const fp=await p.evaluate(()=>document.getElementById('sapIn').textContent);await shutP();await p.evaluate(()=>{SAPSEL.clear();sapBarSync()});await W(200);
 ok('טבלה מסוננת: המספר על הכפתור והקובץ הם מה שבסינון, כולל הפריטים שבטיפול אחר',fn===fw&&num(fp)===fw&&fw>0&&fw<sn,`${fn} = ${fw} = ${fp}`);
 await T('.cfc').first().click();await W(300);await T('.hdr [data-tb]').click();await W(300);await T('.pls [data-m=T4]').click();await W(300);

 /* «אחורה» בדפדפן: מסך אחורה, ולא יציאה מהכלי */
 await T('.tnv [data-v=T1]').click();await W(300);await T('.pls [data-m="T1:none"]').click();await W(300);
 const cur=()=>p.evaluate(()=>{const R=document.getElementById('gx').shadowRoot;return [R.querySelector('.tnv [aria-current]').dataset.v,(R.querySelector('.pls .on')||{dataset:{}}).dataset.m||'',ALL.length].join()});
 const b0=await cur();await p.goBack();await W(400);const b1=await cur();await p.goBack();await W(400);const b2=await cur(),NA=await p.evaluate(()=>ALL.length);
 ok('«אחורה» בדפדפן חוזר למסך הקודם, והדוח נשאר',b0===`T1,T1:none,${NA}`&&b1===`T1,T1,${NA}`&&b2===`T4,T4,${NA}`,[b0,b1,b2].join(' → '));

 /* מקש Tab: רק מה שרואים. עמוד פריט פתוח: לא למה שמתחתיו */
 const walk=async n=>{const o=[];for(let i=0;i<n;i++){await p.keyboard.press('Tab');o.push(await p.evaluate(()=>{const a=document.activeElement,g=document.getElementById('gx'),e=g.shadowRoot.activeElement;return a===document.body?'body':a!==g?'חוץ:'+(a.id||a.tagName):e.closest('.stage,.pan,#TB')?'רקע':'ok'}))}return o};
 const w1=await walk(40);ok('מקש Tab לא נכנס לעיצוב הקיים שמאחור',!w1.some(x=>/^חוץ/.test(x)),[...new Set(w1)].join(' · '));
 await T('.tnv [data-v=home]').click();await W(400);await T('.um').first().click();await W(500);
 const w2=await walk(40);ok('עמוד פריט פתוח: Tab לא נכנס לרשימה שמתחתיו',w2.includes('ok')&&w2.every(x=>x==='ok'||x==='body'),[...new Set(w2)].join(' · '));
 await p.keyboard.press('Escape');await W(400);

 /* דגם: אותו סינון של הכלי */
 await T('.tnv [data-v=catalog]').click();await W(400);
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
 await T('.tnv [data-v=home]').click();await W(400);if(await T('.tbh').count()){await T('[data-tb]').click();await W(500)}
 const d0=await p.evaluate(()=>navCount('done').n);await T('.ud').first().click();await W(500);
 ok('«טופל» בעיצוב החדש נספר בכלי',await p.evaluate(()=>navCount('done').n)===d0+1);
 await T('[data-menu]').click();await T('[data-tool]').click();await W(500);
 ok('«לעיצוב הקיים» מחזיר לכלי באותו עמוד',await p.evaluate(()=>document.getElementById('gx').hidden&&!document.body.classList.contains('gxon'))&&await p.isVisible('#tbl'));
 await p.evaluate(()=>setMark(modeRows('home')[0],'handled'));await W(400);await enter();
 const h=await p.evaluate(()=>navCount('home').n);
 ok('סימון שנעשה בכלי הקיים מופיע בעיצוב החדש',num(await T('.tnv [data-v=home] em').first().innerText())===h&&h===home-2&&got()===1,`${home} → ${h}`);
 /* setMark של הכלי הופך את הפריט המסומן ל«טופל». כל השאר חייבים להישאר זהים */
 const m0=new Map(JSON.parse(e0).map(r=>[r[0],JSON.stringify(r)])),mv=JSON.parse(await p.evaluate(ENG)).filter(r=>m0.get(r[0])!==JSON.stringify(r));
 ok('אחרי כל אלה זזו רק שני הפריטים שסומנו',mv.length===2&&mv.every(r=>r[1]==='טופל'),mv.map(r=>r[1]).join(','));

 await T('[data-menu]').click();await T('[data-tool]').click();await W(400);
 ok('חזרה לעיצוב הקיים משחררת אותו למקלדת',await p.evaluate(()=>!document.querySelector('[inert]')));
 await enter();await p.evaluate(()=>{FDEF.forEach(([k])=>SEL[k].clear())});
 await p.setInputFiles('#fe',XE);await W(1800);/* הסימונים מלמעלה נשארים, ועוד «טופל בנושא הזה» אחד */await p.evaluate(()=>tpMkSet(TOPICS.short.rows().find(r=>!tpDone(r)),'short',''));await p.setInputFiles('#f',XL);await W(2500);
 {const [d,n]=await same(true);ok('הלשוניות ותתי-הקטגוריות זהות ל-4 הנושאים, עם דוח ETA ועם סימוני «טופל»',!d.length&&n===18,d.join(' · ')||`${n} שמות ומונים`)}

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
