/* ============ VEHICLE_LOOK — שלב המראה של העיצוב החדש (תצוגה בלבד) ============
   1. כל מסך נפתח על רשימת הפריטים, באותו מקום, ובאותו סדר כמו ב-?topics.
   2. בכל שורה: מה לעשות (הטקסט של 4 הנושאים), המצב, מתי מגיע והספק.
   3. עמודת «הגעה» בטבלה רק כשיש בה תאריך. עמודה ריקה לא מוצגת מראש.
   4. לא מאבדים את המקום: «טופל» באמצע הרשימה, «אחורה» מפריט ומרשימה מסוננת.
   5. המספרים מופיעים מיד במעבר בין מסכים, והחישוב לא זז. */
const {chromium}=require('playwright'),path=require('path');
const SD=__dirname,HTML='file://'+path.join(SD,'..','index.html'),XL=path.join(SD,'zmrp-demo.xlsx'),XE=path.join(SD,'zmrp-demo-eta.xlsx');
const out=[];const ok=(n,c,d)=>out.push(`${c?'PASS':'FAIL'} · ${n}${d!=null&&d!==''?'  ['+d+']':''}`);
const ENG=()=>JSON.stringify(ALL.map(r=>[r.pn,r.cat,r.free,r.po,r.cust,r.miss,r.rate,r.rop,r.ss,r.sugROP,r.sugSS,r.expCap,r.expShort]));
const TT={T1:'cust',T2:'trend',T3:'short',T4:'fix'},cl=s=>String(s).replace(/\s+/g,' ').trim();
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const errs=[];
 /* דפדפן חדש לכל מקרה: בלי ETA ואיתו */
 const open=async eta=>{const ctx=await b.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'});await ctx.route(/^https?:/,r=>r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message.slice(0,200)));await p.goto(HTML+'?nobrief=1');
  await p.setInputFiles('#f',XL);await p.waitForFunction(()=>typeof ALL!=='undefined'&&ALL.length>0&&!LOADJOB,null,{timeout:60000});
  if(eta){await p.setInputFiles('#fe',XE);await p.waitForFunction(()=>ETA&&!LOADJOB,null,{timeout:60000})}
  await p.evaluate(()=>{const t=document.getElementById('tourSkip');if(t&&t.offsetParent)t.click()});
  const e0=await p.evaluate(ENG);await p.evaluate(()=>document.getElementById('vehOpen').click());await p.waitForFunction(()=>window.vehicleUI&&document.body.classList.contains('gxon'));await p.waitForTimeout(900);
  await p.evaluate(()=>{window.R0=document.getElementById('gx').shadowRoot});
  const T=s=>p.locator('#gx '+s),W=n=>p.waitForTimeout(n);
  const go=async v=>{if(['line','cap','applied'].includes(v)){await T('[data-nmo]').click();await T(`.nvm [data-v=${v}]`).click()}else await T(`.tnv [data-v=${v}]`).click();await W(250)};
  /* איפה עומדים: שורות, גלילה, הפריט הראשון שנראה, והמיקוד */
  const at=()=>p.evaluate(()=>{const u=R0.querySelector('.ul'),a=R0.activeElement;return{rows:R0.querySelectorAll('.pan .um').length,top:u?Math.round(u.scrollTop):-1,on:(R0.querySelector('.tnv [aria-current]')||{dataset:{}}).dataset.v,m:(R0.querySelector('.pls .on')||{dataset:{}}).dataset.m||'',h:(R0.querySelector('.lh h2')||{}).textContent||'',item:!!R0.querySelector('.pp'),foc:a?a.dataset.r||a.dataset.ud||a.className:''}});
  return{ctx,p,T,W,go,at,e0}};
 const topics=async eta=>{const ctx=await b.newContext({viewport:{width:1440,height:900}});await ctx.route(/^https?:/,r=>r.abort());const q=await ctx.newPage();await q.goto(HTML+'?topics');await q.waitForTimeout(500);if(eta)await q.setInputFiles('#fe',XE);await q.setInputFiles('#f',XL);
  await q.waitForFunction(()=>typeof QF!=='undefined'&&QF&&document.querySelector('#lite [data-tp-tab]'),null,{timeout:60000});await q.waitForTimeout(900);const o={};
  for(const k in TT){await q.evaluate(t=>document.querySelector(`#lite [data-tp-tab="${t}"]`).click(),TT[k]);await q.waitForTimeout(400);
   o[k]=await q.evaluate(()=>[...document.querySelectorAll('#lite tbody tr.r')].slice(0,40).map(e=>e.dataset.pn||e.dataset.tpPn||(e.querySelector('[data-pn]')||{dataset:{}}).dataset.pn||e.querySelector('.pn,.k,td').textContent.trim()))}
  await ctx.close();return o};

 for(const eta of[false,true]){const S=await open(eta),{p,T,W,go,at}=S,nm=eta?'עם דוח ETA':'בלי דוח ETA';

  /* 1 · רשימה בכל מסך, באותו מקום, ובלי לחיצה נוספת */
  const V=['home','T1','T2','T3','T4','catalog','line','cap'],box=[],no=[];
  for(const v of V){await go(v);const x=await p.evaluate(()=>{const a=R0.querySelector('.pan'),s=R0.querySelector('.stage'),r=a.getBoundingClientRect();return[R0.querySelectorAll('.pan .um').length,Math.round(r.left)+'/'+Math.round(r.width),!!(a.compareDocumentPosition(s)&4),R0.querySelectorAll('.stage .cb').length]});
   if(!(x[0]>0&&x[2]&&x[3]>0))no.push(v+': '+x);box.push(x[1])}
  ok(`כל מסך נפתח על רשימת פריטים ליד הרכב, ${nm}`,!no.length,no.join(' · ')||`${V.length} מסכים`);
  ok(`הרשימה באותו מקום ובאותו רוחב בכל מסך, ${nm}`,new Set(box).size===1,[...new Set(box)].join(' · '));

  /* אותם פריטים ואותו סדר כמו ב-?topics */
  {const L=await topics(eta),d=[];for(const k in TT){await go(k);const a=await p.evaluate(()=>[...R0.querySelectorAll('.pan .um')].slice(0,40).map(e=>e.dataset.r));if(!a.length||a.join()!==L[k].join())d.push(`${k}: ${a.slice(0,2)} ≠ ${L[k].slice(0,2)}`)}
   ok(`40 השורות הראשונות בכל נושא זהות ל-4 הנושאים, ${nm}`,!d.length,d.join(' · '))}

  /* 2 · הפעולה בשורה היא של 4 הנושאים. בחריגת צריכה כתוב גם מה מעלים: «לבחון העלאת נק׳ הזמנה» */
  {const d=[],seen=new Set();let n=0;for(const k in TT){await go(k);const A=await p.evaluate(t=>[...R0.querySelectorAll('.pan .ur')].map(e=>{const r=ALL.find(x=>x.pn===e.querySelector('.um').dataset.r);const c=TP.cat[t];TP.cat[t]='';const w=tpTopicAct(t,r,1);TP.cat[t]=c;return[e.querySelector('.ua').firstChild.textContent,w,!!(r.etaHas&&r.etaFirst),e.querySelector('.ua').textContent]}),TT[k]);
    for(const[g,w,,]of A){n++;seen.add(g);const x=w.replace(/ — /g,', ').replace(/^לבחון (העלא|הורד)ה$/,'לבחון $1ת נק׳ הזמנה');if(g!==x)d.push(`${k}: ${g} ≠ ${x}`)}}
   ok(`הפעולה בכל שורה היא הפעולה של 4 הנושאים, ${nm}`,n>100&&!d.length,d.slice(0,2).join(' · ')||`${n} שורות`);
   ok(`בחריגת צריכה כתוב מה לבחון, ${nm}`,[...seen].some(x=>/^לבחון (העלאת|הורדת) נק׳ הזמנה$/.test(x))&&![...seen].some(x=>/^לבחון (העלאה|הורדה)$/.test(x)))}

  /* מעקב רכש: עם דוח ETA, מתי מגיע. בלי דוח ETA, הפעולה של הכלי, ולא «אין תאריך» בכל שורה */
  {await go('line');const A=await p.evaluate(()=>[...R0.querySelectorAll('.pan .ur')].map(e=>{const r=ALL.find(x=>x.pn===e.querySelector('.um').dataset.r);return[e.querySelector('.ua').firstChild.textContent,String((r.act||[])[0]||'').replace(/ — /g,', '),!!(r.etaHas&&r.etaFirst)]}));
   const d=A.filter(([t,w,h])=>eta?h?!/^מגיע ב-\d+\.\d+, /.test(t):t!=='אין תאריך הגעה':t!==w);ok(`מעקב רכש: ${eta?'מתי מגיע, או שאין תאריך':'הפעולה של הכלי'}, ${nm}`,A.length===40&&!d.length,d.length?d[0].join(' ≠ '):`${A.length} שורות`)}

  /* מתי מגיע: תאריך ההגעה הראשון, פעם אחת, בכל שורה שיש לה תאריך ורק בה.
     כשהפעולה עצמה היא «למסור ללקוח תאריך: 06.01.2027» הוא כבר כתוב, ולא חוזר */
  {const d=[];let n=0;for(const v of['home','T1','T3','line','catalog']){await go(v);for(let i=0;i<30&&await T('.pan [data-more]').count();i++){await T('.pan [data-more]').click();await W(20)}
    const A=await p.evaluate(()=>[...R0.querySelectorAll('.pan .ur')].map(e=>{const r=ALL.find(x=>x.pn===e.querySelector('.um').dataset.r),z=r.etaHas&&r.etaFirst?String(r.etaFirst).slice(0,10):'';return[r.pn,z?[`מגיע ב-${+z.slice(8)}.${+z.slice(5,7)}`,z.split('-').reverse().join('.')]:null,e.querySelector('.ua').innerText.replace(/\s+/g,' ')]}));
    for(const[pn,z,t]of A){const D=t.match(/מגיע ב-\d+\.\d+|\d\d\.\d\d\.\d{4}/g)||[];if(z){n++;if(D.length!==1||!z.includes(D[0]))d.push(`${v} ${pn}: ${t}`)}else if(D.length)d.push(`${v} ${pn} בלי תאריך: ${t}`)}}
   ok(`תאריך ההגעה כתוב בכל שורה שיש לה תאריך, ורק בה, ${nm}`,!d.length&&(eta?n>50:n===0),d.slice(0,2).join(' · ')||`${n} שורות עם תאריך`)}

  /* 3 · «הגעה» בטבלה: רק כשיש תאריך בשורות שרואים בפתיחה. עמודה ריקה לא מוצגת מראש, וכשיש תאריכים היא שם */
  {const d=[],see=()=>p.evaluate(()=>{const H=[...R0.querySelectorAll('#TB thead th')].map(e=>e.innerText.trim()),L=[...R0.querySelectorAll('#TB tbody tr')].map(e=>ALL.find(r=>r.pn===e.dataset.tr));return[H.includes('הגעה'),L.some(r=>r.etaHas&&r.etaFirst),L.length]});let on=0;
   for(const v of['home','T1','T3','line']){await go(v);if(v==='home')await T('.hdr [data-tb]').click();await W(250);const x=await see();on+=x[0];if(x[0]!==x[1]||!x[2])d.push(`${v}: מוצגת ${x[0]}, יש תאריך ${x[1]}, ${x[2]} שורות`)}
   await T('.hdr [data-tb]').click();await W(200);
   ok(`עמודת «הגעה» מוצגת רק כשיש בה תאריך, ${nm}`,!d.length&&(eta?on>=2:on===0),d.join(' · ')||`מוצגת ב-${on} מתוך 4 מסכים`)}

  /* 5 · מיד: אין הנפשה על המספרים אחרי הפתיחה הראשונה */
  {await go('home');await T('.tnv [data-v=T3]').click();const a=await p.evaluate(()=>[...R0.querySelectorAll('.stage .cb')].filter(e=>e.getAnimations().length||+getComputedStyle(e).opacity<1).length);
   ok(`מעבר בין מסכים: המספרים על הרכב מופיעים מיד, ${nm}`,a===0,`${a} עם הנפשה`)}

  if(!eta){await S.ctx.close();continue}

  /* 4 · «טופל» באמצע הרשימה: המקום נשמר, והמיקוד בשורה הבאה */
  for(const v of['home','T1']){await go(v);const u=T('.pan .ud').nth(20);await u.scrollIntoViewIfNeeded();await W(100);const nx=await T('.pan .um').nth(21).getAttribute('data-r'),a=await at(),n0=await p.evaluate(()=>navCount('done').n);await u.click();await W(400);const c=await at(),n1=await p.evaluate(()=>navCount('done').n);
   ok(`«טופל» באמצע הרשימה לא מקפיץ אותה, והמיקוד בשורה הבאה (${v})`,a.top>300&&c.top===a.top&&c.foc===nx&&n1===n0+1,`${a.top} → ${c.top} · ${c.foc===nx} · ${n0} → ${n1}`);
   await T('#tst [data-undo]').click();await W(400);const e=await at();ok(`«ביטול» מחזיר את הפריט, והרשימה נשארת במקום (${v})`,e.top===a.top&&await p.evaluate(()=>navCount('done').n)===n0,`${e.top}`)}

  /* «אחורה» מפריט: אותן שורות, אותו מקום, והמיקוד על הפריט */
  await go('T1');await T('.pan [data-more]').click();await W(250);const row=T('.pan .um').nth(60);await row.scrollIntoViewIfNeeded();await W(100);const pn=await row.getAttribute('data-r'),a0=await at();
  await row.click();await W(400);const a1=await at();await p.goBack();await W(400);const a2=await at();
  ok('«אחורה» מפריט: הרשימה כמו שהייתה',a0.rows===80&&a1.item&&!a2.item&&a2.rows===80&&a2.top===a0.top&&a2.foc===pn,`${a0.rows}/${a0.top} → ${a2.rows}/${a2.top}`);
  /* חצים בעמוד הפריט ואז חזרה: הרשימה מראה את הפריט האחרון שנפתח */
  await T('.pan .um').nth(60).click();await W(300);for(let i=0;i<12;i++)await p.keyboard.press('ArrowDown');await W(300);await p.keyboard.press('Escape');await W(400);
  const lst=await T('.pan .um').nth(72).getAttribute('data-r'),vis=await p.evaluate(()=>{const e=R0.activeElement,u=R0.querySelector('.ul').getBoundingClientRect(),r=e.getBoundingClientRect();return r.top>=u.top-1&&r.bottom<=u.bottom+1});
  ok('חזרה אחרי מעבר בין פריטים: הפריט האחרון נראה ברשימה',(await at()).foc===lst&&vis);
  /* חצים ברשימה */
  await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowUp');ok('חצים מעלה ומטה עוברים בין השורות',(await at()).foc===await T('.pan .um').nth(73).getAttribute('data-r'));

  /* «אחורה» מרשימה מסוננת: פריט ← מערכת ← הנושא. ו«קדימה» חוזר למערכת */
  await go('T3');const f0=await at();await T('.stage .cb').first().click();await W(350);const f1=await at();await T('.pan .um').first().click();await W(350);await p.goBack();await W(350);const f2=await at();await p.goBack();await W(350);const f3=await at();await p.goForward();await W(350);const f4=await at();
  ok('«אחורה» מפריט חוזר למערכת, ומהמערכת לנושא',!!f1.h&&f1.rows<f0.rows&&f2.h===f1.h&&f2.rows===f1.rows&&!f3.h&&f3.rows===f0.rows&&f3.on==='T3'&&f4.h===f1.h,[f0,f1,f2,f3,f4].map(x=>`${x.on} ${x.h||'הנושא'} ${x.rows}`).join(' → '));
  /* מסך אחר או סינון: מתחילים מלמעלה */
  await go('T1');await T('.pan .um').nth(30).scrollIntoViewIfNeeded();await W(100);const g0=await at();await go('T3');const g1=await at();await go('T1');await T('.pan .um').nth(30).scrollIntoViewIfNeeded();await W(100);await T('.stage .mb [data-md]').first().click();await W(400);const g2=await at();
  ok('מסך אחר או סינון לפי דגם: הרשימה מתחילה מלמעלה',g0.top>300&&g1.top===0&&g2.top===0&&g2.rows<g0.rows,[g0.top,g1.top,g2.top].join(' → '));await T('.stage .mb .ma').click();await W(300);

  /* טבלה: אותו דבר */
  await go('T3');await T('.hdr [data-tb]').click();await W(300);await p.evaluate(()=>{R0.querySelector('.tbw').scrollTop=1200});await W(150);
  const ti=await p.evaluate(()=>[...R0.querySelectorAll('#TB [data-r]')].findIndex(e=>{const r=e.getBoundingClientRect();return r.top>400&&r.bottom<innerHeight-100}));await T('#TB [data-r]').nth(ti).click();await W(350);await p.keyboard.press('KeyD');await W(350);await p.keyboard.press('Escape');await W(400);
  ok('טבלה: אחרי «טופל» בעמוד הפריט וחזרה, הגלילה והמיקוד נשמרים',await p.evaluate(()=>Math.round(R0.querySelector('.tbw').scrollTop)===1200&&!!R0.activeElement&&!!R0.activeElement.closest('#TB')));await T('.hdr [data-tb]').click();await W(250);

  /* התפריט: אותם כפתורים, בשלוש קבוצות */
  await T('[data-menu]').click();const M=await p.evaluate(()=>[[...R0.querySelectorAll('.mn h4')].map(e=>e.textContent),[...R0.querySelectorAll('.mn button')].map(e=>Object.entries(e.dataset).map(([k,v])=>v?k+'='+v:k).join()).sort().join(' ')]);await p.keyboard.press('Escape');
  const want=['cmp','crd','dk','fn=excl','fn=state','fn=topics','keys','tool','tour','up=f','up=fe','up=fx','vmap','xmo'].join(' ');
  ok('התפריט: אותם 14 כפתורים, בשלוש קבוצות',M[0].join()==='דוחות,תצוגה,עזרה'&&M[1]===want,M[0].join()+' · '+M[1]);

  ok('אף שדה מחושב לא זז',await p.evaluate(()=>{ALL.forEach(r=>{if(r.mark)setMark(r,'')});return ALL.length})>0&&await p.evaluate(ENG)===S.e0);
  await S.ctx.close()}

 ok('אפס שגיאות JS',errs.length===0,errs.join(' | '));
 await b.close();
 console.log(out.join('\n'));const f=out.filter(x=>x.startsWith('FAIL')).length;
 console.log(`\n${out.length-f}/${out.length} עברו`);process.exit(f?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('FAIL · '+e.message);process.exit(1)});
