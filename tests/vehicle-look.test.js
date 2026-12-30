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
 /* דפדפן חדש לכל מקרה: בלי ETA ואיתו. prep: שינוי של הנתונים לפני פתיחת העיצוב החדש */
 const open=async(eta,prep)=>{const ctx=await b.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'});await ctx.route(/^https?:/,r=>r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message.slice(0,200)));await p.goto(HTML+'?nobrief=1');
  await p.setInputFiles('#f',XL);await p.waitForFunction(()=>typeof ALL!=='undefined'&&ALL.length>0&&!LOADJOB,null,{timeout:60000});
  if(eta){await p.setInputFiles('#fe',XE);await p.waitForFunction(()=>ETA&&!LOADJOB,null,{timeout:60000})}
  await p.evaluate(()=>{const t=document.getElementById('tourSkip');if(t&&t.offsetParent)t.click()});
  if(prep)await p.evaluate(prep);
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

  /* חיפוש: הפריט נפתח מעל הרשימה, והיא לא זזה. המספר בראש העמוד לא תלוי בנושא שבמקרה פתוח מאחור */
  {const find1=async q=>{await p.keyboard.press('Control+k');await W(120);await p.keyboard.type(q);await W(200);await p.keyboard.press('Enter');await W(350)};
   const head=()=>p.evaluate(()=>{const e=R0.querySelector('.pp'),g=q=>{const x=e.querySelector(q);return x?x.innerText.replace(/\s+/g,' ').trim():''};return[g('.cp'),g('.mut'),g('.N')||g('.clm .c3')].join(' · ')});
   const pns=await p.evaluate(()=>{const A=ALL.filter(r=>r.supplier&&!r.mark),q=[A.find(r=>r.miss>0&&r.cust>0),A.find(r=>!(r.miss>0)&&r.free>5&&!(r.cust>0)),A.find(r=>/PD/.test(r.mrp||'')&&r.free>0)].filter(Boolean);return q.map(r=>r.pn)});
   const H=[],d=[];for(const v of['home','T1','T2','T3','T4','catalog']){await go(v);const q0=await at();for(const pn of pns){await find1(pn);H.push([pn,await head()]);await p.keyboard.press('Escape');await W(250);const z=await at();if(z.item||z.rows!==q0.rows||z.on!==v||z.h||!z.foc||z.foc!==q0.foc)d.push(`${v}: ${z.rows}/${q0.rows} ${z.h} ${z.foc}`)}}
   const D=pns.map(pn=>[...new Set(H.filter(x=>x[0]===pn).map(x=>x[1]))]);
   ok('פריט מחיפוש נראה אותו דבר מכל מסך',pns.length===3&&D.every((x,i)=>x.length===1&&x[0].startsWith(pns[i])),D.map(x=>x.length).join());
   ok('סגירת פריט שנפתח מחיפוש חוזרת לאותו מסך, והמיקוד למקום שממנו חיפשו',!d.length,d.slice(0,3).join(' · '));
   await go('T3');await T('.stage .cb').nth(3).click();await W(350);const n0=await at();await find1('בלמים');const o=await head();await p.keyboard.press('ArrowDown');await W(200);const o2=await head();await p.keyboard.press('Escape');await W(300);const n1=await at();
   ok('חיפוש מתוך רשימה מסוננת: חצים עוברים בין התוצאות, והסינון נשאר',!!n0.h&&n1.h===n0.h&&n1.rows===n0.rows&&/ 1 מתוך \d+/.test(o)&&/ 2 מתוך \d+/.test(o2)&&o!==o2,`${n0.h} ${n0.rows} → ${n1.h} ${n1.rows}`);
   await go('T1');await T('.pan [data-more]').click();await W(200);await T('.pan .um').nth(60).scrollIntoViewIfNeeded();await W(100);const m0=await at();await find1('בלמים');await p.goBack();await W(400);const m1=await at();
   ok('«אחורה» מפריט שנפתח מחיפוש: אותן שורות ואותו מקום',m0.rows===80&&m0.top>1000&&!m1.item&&m1.rows===80&&m1.top===m0.top&&m1.on==='T1',`${m0.rows}/${m0.top} → ${m1.rows}/${m1.top}`)}

  /* תיאור ארוך בעברית נחתך בין מילים. חיתוך באמצע מספר משאיר את סופו, ו«דגם 298» היה נראה «דגם 8» */
  {await go('T1');const cut=q=>p.evaluate(q=>{const L=[...R0.querySelectorAll(q)].slice(0,12),H=L.map(e=>e.offsetHeight);L.forEach(e=>{const d=e.querySelector('bdi')||e;d.textContent='מסנן שמן עם אטם לדגם 2024 מנוע 1298 כולל חיישן 298 ארוך במיוחד לרכב כבד 30578'});
     return[L.length,L.every((e,i)=>e.offsetHeight===H[i]),L.every(e=>e.scrollWidth<=e.clientWidth+1),L.every(e=>e.scrollHeight>e.clientHeight+8)]},q);
   const x=await cut('.pan .ut small');await T('[data-tb]').click();await W(400);const y=await cut('.tbw .nm span');await T('[data-tb]').click();await W(300);await p.evaluate(()=>apply());await go('home');await go('T1');
   ok('תיאור ארוך נחתך בין מילים, באותו גובה שורה',x[0]>=10&&y[0]>=10&&x.concat(y).every(Boolean),JSON.stringify([x,y]))}

  /* מיקוד המקלדת: חיפוש נוסף כשפריט פתוח נשאר בעמוד הפריט, ו-Esc בחיפוש מחזיר לשורה שממנה נפתח */
  {const row=()=>p.evaluate(()=>{const e=R0.activeElement;return e?(e.closest('.pp')?'פריט ':'')+(e.dataset.r||Object.keys(e.dataset)[0]||e.className):''});
   const f1=async q=>{await p.keyboard.press('Control+k');await W(120);await p.keyboard.type(q);await W(200);await p.keyboard.press('Enter');await W(350)};
   await go('T3');const r=T('.pan .um').nth(12);await r.scrollIntoViewIfNeeded();await r.focus();const a=await row();
   await p.keyboard.press('Control+k');await W(120);await p.keyboard.press('Escape');await W(150);const b=await row();
   await f1('בלמים');const c=await row();await f1('אלפא');const d=await row();await p.keyboard.press('Escape');await W(250);const e=await row();
   ok('מיקוד: חיפוש שבוטל, חיפוש נוסף מתוך פריט וסגירה',!!a&&b===a&&c==='פריט x'&&d==='פריט x'&&e===a,JSON.stringify([a,b,c,d,e]))}

  /* «נמצא גם ב» מתוך פריט שנפתח מחיפוש: החצים עוברים לרשימה של הנושא. «קדימה» בדפדפן חוזר לפריט ולתוצאות */
  {await go('T1');const pn=await p.evaluate(()=>R0.querySelector('.pan .um').dataset.r);
   const cnt=()=>p.evaluate(()=>[R0.querySelector('.pp .mut')?.innerText.match(/(\d+) מתוך (\d+)/)?.slice(1).join('/')||'',R0.querySelector('.pp .cp')?.innerText||'']);
   await p.keyboard.press('Control+k');await W(120);await p.keyboard.type(pn);await W(200);await p.keyboard.press('Enter');await W(350);
   const a=await cnt();await p.goBack();await W(350);const none=await p.evaluate(()=>!R0.querySelector('.pp'));await p.goForward();await W(350);const f=await cnt();
   await T('.pp .alo button').first().click();await W(350);const b=await cnt(),z=await at(),tot=await p.evaluate(()=>R0.querySelector('.tnv .on em')?.innerText||'');
   ok('«קדימה» חוזר לפריט שנפתח מחיפוש, עם אותן תוצאות',none&&a[1]===pn&&f[1]===pn&&a[0]===f[0]&&!!a[0],JSON.stringify([a,none,f]));
   ok('«נמצא גם ב» מחיפוש: אותו פריט, ברשימה של הנושא',b[1]===pn&&b[0]!==a[0]&&/^T[1-4]$/.test(z.on||''),JSON.stringify([a[0],b[0],z.on,tot]));
   await p.keyboard.press('Escape');await W(250)}

  /* סינון לפי דגם, ובחיפוש פריט מדגם אחר: הסימון שנשמר מוצג, ולחיצה שנייה מכבה אותו */
  {await go('T1');await T('.stage .mb [data-md]').first().click();await W(350);
   const pn=await p.evaluate(()=>{const m=[...SEL.model][0];return ALL.find(r=>r.model!==m&&r.supplier&&!r.mark).pn});
   const st=()=>p.evaluate(pn=>{const r=ALL.find(x=>x.pn===pn),m=MARKS[markKey(r)],b=R0.querySelector('.pp .sts .on');return[m?m.t:'',b?b.dataset.w:'',R0.querySelector('.pp [data-mk]').innerText]},pn);
   await p.keyboard.press('Control+k');await W(120);await p.keyboard.type(pn);await W(200);await p.keyboard.press('Enter');await W(350);
   const a=await st();await T('.pp .sts [data-w=supplier]').click();await W(200);const b=await st();await T('.pp .sts [data-w=supplier]').click();await W(200);const c=await st();
   ok('פריט מחוץ לסינון: מצב הטיפול נדלק ונכבה',!a[0]&&!a[1]&&b[0]==='supplier'&&b[1]==='supplier'&&!c[0]&&!c[1],JSON.stringify([a,b,c]));
   await T('.pp [data-mk]').click();await T('.ml [data-mt=accessory]').click();await W(300);await p.keyboard.press('Control+k');await W(120);await p.keyboard.type(pn);await W(200);await p.keyboard.press('Enter');await W(350);
   const d=await st();await T('.pp [data-mk]').click();await W(120);const u=await p.evaluate(()=>[R0.querySelector('.ml .mks .p')?.dataset.mt,!!R0.querySelector('.ml [data-mt=""]')]);await T('.ml [data-mt=""]').click();await W(300);const e=await p.evaluate(pn=>!!MARKS[markKey(ALL.find(x=>x.pn===pn))],pn);
   ok('פריט מחוץ לסינון: הסימון מוצג, ואפשר לבטל אותו',d[0]==='accessory'&&d[2]==='אביזרים'&&u[0]==='accessory'&&u[1]&&!e,JSON.stringify([d,u,e]));
   await p.keyboard.press('Escape');await W(150);await p.evaluate(()=>{Object.values(SEL).forEach(v=>v.clear());apply()});await go('T1')}

  /* חלון «סימון והחרגה» שייך לפריט שעל המסך. חיפוש סוגר אותו, אחרת הסימון היה נרשם על הפריט שנפתח מהחיפוש */
  {await go('T1');await T('.pan .um').first().click();await W(350);const [A,B]=await p.evaluate(()=>{const a=R0.querySelector('.pp .cp').innerText;return[a,ALL.find(r=>r.pn!==a&&r.supplier&&!r.mark&&!r.wip).pn]}),win=()=>p.evaluate(()=>!!R0.querySelector('.ml')),o=[];
   for(const q of['.pp [data-mk]','.pp [data-fx]']){await T(q).click();await W(150);const a=await win();await p.keyboard.press('Control+k');await W(150);const b=await win();await p.keyboard.press('Escape');await W(150);if(await win()){await p.keyboard.press('Escape');await W(150)}o.push([a,b,await p.evaluate(()=>R0.querySelector('.pp .cp')?.innerText||'')===A])}
   await T('.pp [data-mk]').click();await W(150);await p.keyboard.press('Control+k');await W(120);await p.keyboard.type(B);await W(200);await p.keyboard.press('Enter');await W(350);
   const z=[await win(),await p.evaluate(()=>R0.querySelector('.pp .cp').innerText)===B,await p.evaluate(([A,B])=>ALL.filter(r=>[A,B].includes(r.pn)&&r.mark).length,[A,B])];
   ok('חיפוש סוגר חלון פתוח, והסימון לא עובר לפריט אחר',o.every(x=>x[0]&&!x[1]&&x[2])&&!z[0]&&z[1]&&z[2]===0,JSON.stringify([o,z]));if(await win()){await p.keyboard.press('Escape');await W(150)}await p.keyboard.press('Escape');await W(250)}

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

 /* ===== שמות ארוכים ומספרים גדולים, כמו בדוח אמיתי =====
    בנתוני הדוגמה השמות קצרים והמספרים קטנים, ולכן תקלות כאלה לא נראו בהם.
    הנתונים מוחלפים בשמות מומצאים, בדפדפן נפרד ורק לתצוגה. */
 {const LONG=()=>{const A=['NORTHERN MOTORS INTERNATIONAL IMPORT CORP','SUNRISE BUS HOLDING CO.,LTD','אורן חלקי חילוף בע״מ'],E=['CONTROL ARM ASSY FR LWR RH','MIRROR ASSY OUTER RH HEATED','SENSOR WHEEL SPEED ABS FRONT LH'],H=['זרוע מתלה קדמית תחתונה ימין','מראה חיצונית ימין מחוממת','חיישן מהירות גלגל קדמי שמאל'],M=['DEMO X7 2023-24','DEMO 03 2021-22','DEMO E-Van'];
   ALL.forEach((r,i)=>{r.supplier=A[i%3];r.desc=H[(i*2)%3];r.desc2=E[(i*2)%3];r.model=M[(i*5+1)%3];for(const k of['cust','po','free','miss'])if(r[k]>0&&i%4==0)r[k]=r[k]*1000+537})};
  const S=await open(true,LONG),{p,T,W,go}=S;
  await go('T2');
  /* בשורות: ההתחלה של שם הספק נראית, והסוף מתקצר. המספר לא עולה על הכפתור «טופל» ולא על הפעולה, ויש בו מפריד אלפים */
  {const o={cut:[],over:[],sep:[]};let n=0,big=0,sh=0;
   for(const v of['home','T1','T3','line','cap','catalog']){await go(v);const A=await p.evaluate(()=>{const B=e=>e.getBoundingClientRect(),X=(e,a,z)=>{const g=document.createRange();if(a==null)g.selectNodeContents(e);else{g.setStart(e.firstChild,a);g.setEnd(e.firstChild,z)}return B(g)};
     return[...R0.querySelectorAll('.pan .ur')].map(u=>{const q=u.querySelector('.uq'),d=u.querySelector('.ud'),a=u.querySelector('.ua'),t=X(q),s=[...a.querySelectorAll('small')].filter(e=>/^[A-Z]/.test(e.textContent));
      return{q:q.firstChild.textContent.trim(),over:!!d&&B(d).right>t.left+1||B(a).left<t.right-1,sup:s.map(e=>{const f=X(e,0,1),b=B(e);return[e.scrollWidth>e.clientWidth+1,f.left>=b.left-1&&f.right<=b.right+1]})}})});
    for(const x of A){n++;if(/\d,\d{3}/.test(x.q))big++;if(/\d{4}/.test(x.q))o.sep.push(v+' '+x.q);if(x.over)o.over.push(v+' '+x.q);for(const[c,f]of x.sup){sh+=c;if(!f)o.cut.push(v)}}}
   ok('שם ספק ארוך באנגלית מתקצר בסופו, וההתחלה נראית',sh>20&&!o.cut.length,`${sh} שמות מקוצרים`+(o.cut.length?`, ${o.cut.length} חתוכים בהתחלה`:''));
   ok('מספר גדול לא עולה על «טופל» ולא על הפעולה',big>20&&!o.over.length,o.over.slice(0,2).join(' · ')||`${n} שורות, ${big} מספרים באלפים`);
   ok('בכל מספר מעל אלף יש מפריד',!o.sep.length,o.sep.slice(0,2).join(' · '))}
  /* שם פריט ארוך: הצד שבסוף השם, RH או LH, נראה תמיד. שם שנגמר במילה רגילה נחתך בסוף, כדי שהאמצע שלו ייראה.
     השם המלא במעבר עכבר, ורק כשהוא נחתך */
  {await go('T3');const A=await p.evaluate(()=>[...R0.querySelectorAll('.pan .ur')].map(u=>{const b=u.querySelector('.ut b'),w=document.createTreeWalker(b,4),g=document.createRange();let l,x;while(x=w.nextNode())l=x;
     g.setStart(l,l.data.search(/\S+$/));g.setEnd(l,l.data.length);const r=g.getBoundingClientRect(),q=b.getBoundingClientRect(),c=b.querySelector('data')||b;
     return{n:b.textContent,mc:!!b.querySelector('data'),full:ALL.find(r=>r.pn===u.querySelector('.um').dataset.r).desc2,cut:c.scrollWidth>c.clientWidth+1,end:r.left>=q.left-1&&r.right<=q.right+1}}));
   const L=A.filter(x=>/ (RH|LH)$/.test(x.n)),d=L.filter(x=>!x.end);
   ok('שם פריט ארוך: הצד שבסוף השם נראה, והטקסט עצמו לא השתנה',L.length>10&&L.some(x=>x.cut)&&!d.length&&A.every(x=>x.n===x.full&&x.mc===/ (RH|LH)$/.test(x.n)),d.length?`${d.length} בלי הצד`:`${L.length} שמות`);
   const tip=async q=>{const e=T(q).first();await e.hover();return e.evaluate(e=>[e.title,e.textContent])},t1=await tip('.pan .ut b.mc'),t2=await tip('.pan .ua small:has-text("אורן")');
   ok('השם המלא מופיע במעבר עכבר רק כשהוא נחתך',t1[0]===t1[1]&&t2[0]==='',JSON.stringify([t1,t2[0]]))}
  /* הטבלה נכנסת לרוחב המסך: שם הספק והסיווג מתקצרים, ולא העמודה האחרונה */
  {const d=[];for(const w of[1440,1366,1280]){await p.setViewportSize({width:w,height:800});await W(200);
    for(const v of['home','T1','T3','catalog']){await go(v);await T('.hdr [data-tb]').click();await W(250);const x=await p.evaluate(()=>{const t=R0.querySelector('.tbw');return[t.scrollWidth-t.clientWidth,R0.querySelectorAll('#TB tbody tr').length]});if(x[0]>1||!x[1])d.push(`${w} ${v}: ${x[0]} פיקסלים`);await T('.hdr [data-tb]').click();await W(120)}}
   await p.setViewportSize({width:1440,height:900});await W(200);
   ok('הטבלה נכנסת לרוחב המסך גם עם שמות ארוכים',!d.length,d.join(' · ')||'3 רוחבים, 4 מסכים')}
  /* «לוח וספקים»: אותן תת-רשימות כמו ב«פריטים», ושם ספק ארוך ככותרת לא עולה על הכפתורים */
  {const pl=()=>p.evaluate(()=>[...R0.querySelectorAll('.pan .pls [data-m]')].map(e=>e.dataset.m+(e.classList.contains('on')?'*':'')).join());
   await go('T3');await T('.pan [data-m="T3:zero"]').click();await W(250);const a=await pl();await T('.pan [data-ht=c]').click();await W(250);const c=await pl();
   const o2=T('.pan .pls [data-m]:not(.on)').first();if(await o2.count())await o2.click();await W(250);const c2=await pl(),still=await p.evaluate(()=>!!R0.querySelector('.pan .sup'));
   ok('תת-הרשימות מופיעות גם ב«לוח וספקים», ומעבר ביניהן נשאר בלוח',!!a&&c===a&&c2!==a&&still,JSON.stringify([a,c,c2,still]));
   const long=T('.pan .sup [data-su]').filter({hasText:'NORTHERN'}).first();await long.click();await W(300);
   const h=await p.evaluate(()=>{const g=document.createRange(),l=R0.querySelector('.pan .lh'),a=R0.querySelector('.pan .la'),k=l.querySelector('[data-x]').getBoundingClientRect(),t=l.querySelector('h2');g.selectNodeContents(t);const r=g.getBoundingClientRect(),z=a.getBoundingClientRect();return{t:t.textContent,ov:Math.round(r.bottom-z.top),bk:k.width>40&&r.left>=k.right-1}});
   ok('שם ספק ארוך ככותרת: לא עולה על הכפתורים ולא על «חזרה»',/^NORTHERN/.test(h.t)&&h.ov<=0&&h.bk,JSON.stringify(h))}
  /* רשימה מסוננת: כתוב מאיזו תת-רשימה היא, והחזרה ממנה היא לאותה תת-רשימה */
  {await go('T3');await T('.pan [data-ht=u]').click().catch(()=>{});await W(150);await T('.pan [data-m="T3:zero"]').click();await W(250);const nm=await p.evaluate(()=>R0.querySelector('.pan .pls .on bdi').textContent);await T('.stage .cb.w').first().click();await W(400);
   const h=await p.evaluate(()=>[R0.querySelector('.pan .lh h2').textContent,R0.querySelector('.pan .lh .n0').textContent,R0.querySelectorAll('.pan .um').length]);
   ok('רשימה של מערכת: כתוב מאיזו תת-רשימה היא',!!nm&&h[1].endsWith(', '+nm),JSON.stringify([nm,h]));
   /* כמה צעדים אחורה בבת אחת (לחיצה ארוכה על «אחורה»): הסינון של אותו צעד חוזר, ולא רק הפריט נסגר */
   await T('.pan .lh [data-x]').click();await W(300);await T('.pan .um').first().click();await W(400);const it=await p.evaluate(()=>!!R0.querySelector('.pp'));await p.evaluate(()=>history.go(-2));await W(500);
   const z=await p.evaluate(()=>[!!R0.querySelector('.pp'),R0.querySelector('.pan .lh h2')?.textContent||'']);ok('חזרה של כמה צעדים בבת אחת מחזירה גם את הסינון',it&&!z[0]&&z[1]===h[0],JSON.stringify([it,z,h[0]]))}
  await S.ctx.close()}

 ok('אפס שגיאות JS',errs.length===0,errs.join(' | '));
 await b.close();
 console.log(out.join('\n'));const f=out.filter(x=>x.startsWith('FAIL')).length;
 console.log(`\n${out.length-f}/${out.length} עברו`);process.exit(f?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('FAIL · '+e.message);process.exit(1)});
