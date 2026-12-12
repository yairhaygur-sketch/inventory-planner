/* ============ ETA0 — «חסר ETA» הוא לא «0» (צעד 4 בהצעת «לטיפול היום», 4.12) ============
   מתוך ההצעה: «אפור כשחסר נתון. למשל, "חסר ETA" הוא לא "0 איחורים"».
   בתצוגת 4 הנושאים, «ייגמר לפני האספקה הבאה» משווה את יום האפס למועד האספקה בדוח ה-ETA.
   בלי דוח אין השוואה, והמספר 0 נקרא כמו «אף פריט לא ייגמר».
   · בלי דוח ETA: «—» באפור, עם הסבר בריחוף ולקורא מסך, בסקירה ובאריח שבלשונית.
   · לחיצה על האריח: הרשימה הריקה אומרת שאין דוח, עם קישור להעלאה. לא «אין שורות בסינון».
   · עם דוח ETA: המספר האמיתי, כמו קודם.
   · ללא שינוי: הרשימות, המונים בלשוניות, ואפס אמיתי בשאר תתי-הקטגוריות. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx'),ETAX=path.join(SD,'zmrp-demo-eta.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1366,height:768}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML+'?nobrief=1&topics');await p.evaluate(()=>localStorage.clear());await p.reload();
 await p.setInputFiles('#f',XL);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});
 await p.waitForSelector('#lite .tpboard');await p.waitForTimeout(300);
 await p.evaluate(()=>{window.__w=ms=>new Promise(r=>setTimeout(r,ms));
  window.__tok=v=>{const d=document.createElement('i');d.style.color=`var(${v})`;document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c};
  const lum=c=>{const v=c.match(/\d+(\.\d+)?/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
  window.__cr=(a,b)=>{const x=lum(a),y=lum(b);return Math.round((Math.max(x,y)+.05)/(Math.min(x,y)+.05)*10)/10};
  /* הרקע האפקטיבי: האב הראשון שיש לו רקע לא שקוף */
  window.__bg=el=>{for(let x=el;x;x=x.parentElement){const c=getComputedStyle(x).backgroundColor;if(c&&!/rgba\(0, 0, 0, 0\)|transparent/.test(c))return c}return 'rgb(255, 255, 255)'};
  /* מצב הסקירה: כל תת-קטגוריה — המספר שעליה, המספר ברשימה שלה, והאם היא «—» */
  window.__board=()=>[...document.querySelectorAll('#lite .tpboard .hc')].map(c=>{const k=c.dataset.tpGo,ck=c.dataset.tpGocat,cat=TOPICS[k].cats.find(x=>x[0]===ck);
   return {k,ck,txt:c.querySelector('b').textContent.trim(),n:TOPICS[k].rows().filter(r=>!tpDone(r)&&!isNeutral(r)).filter(cat[3]).length,
    title:c.title,dis:c.disabled,col:getComputedStyle(c.querySelector('b')).color,name:c.textContent.replace(/\s+/g,' ').trim()}})});
 const T=await p.evaluate(()=>({ink3:__tok('--ink-3'),org:__tok('--high'),red:__tok('--critical')}));
 /* המונה בכל לשונית, ואם הוא שווה לאורך הרשימה שלה */
 const navs=()=>p.evaluate(()=>TP_REAL.map(k=>{const n=+String((document.querySelector(`#lite nav [data-tp-tab="${k}"] .n`)||{}).textContent||'').replace(/[^\d]/g,'');
  return k+':'+n+(n===TOPICS[k].rows().filter(r=>!tpDone(r)&&!isNeutral(r)).filter(TOPICS[k].main||(()=>true)).length?'':'≠')}).join(' '));   /* TREND_MAIN (12.12): מונה הנושא — main בלבד */

 /* 1 · בלי דוח ETA — הסקירה */
 const A=await p.evaluate(()=>({eta:!!ETA,board:__board()}));
 const e0=A.board.find(c=>c.ck==='eta');
 ok('נקודת מוצא: לא נטען דוח ETA, ובסקירה יש «ייגמר לפני האספקה הבאה»',!A.eta&&!!e0,e0&&e0.name);
 ok('בלי דוח ETA: «—» ולא «0»',e0&&e0.txt==='—',e0&&e0.txt);
 ok('…באפור (‎--ink-3), לא בכתום ולא באדום',e0&&e0.col===T.ink3&&e0.col!==T.org&&e0.col!==T.red,e0&&e0.col);
 ok('…עם הסבר בריחוף ולקורא מסך: «אין דוח ETA», «נתון חסר»',e0&&/אין דוח ETA/.test(e0.title)&&/נתון חסר/.test(e0.title)&&/אין דוח ETA/.test(e0.name),e0&&e0.title);
 ok('…ואין מה לפתוח: הכפתור כבוי, כמו קודם',e0&&e0.dis,String(e0&&e0.dis));
 const zeros=A.board.filter(c=>c.ck!=='eta'&&c.n===0);
 ok('אפס אמיתי בשאר תתי-הקטגוריות נשאר «0»',zeros.length>0&&zeros.every(c=>c.txt==='0'),zeros.map(c=>`${c.ck}:${c.txt}`).join(' '));
 const mism=A.board.filter(c=>c.ck!=='eta'&&String(c.n)!==c.txt.replace(/[^\d]/g,''));
 ok('כל שאר המספרים בסקירה שווים לאורך הרשימה שלהם',!mism.length,mism.map(c=>`${c.ck}:${c.txt}/${c.n}`).join(' '));
 const nav0=await navs();

 /* 2 · בלי דוח ETA — האריח בלשונית «מלאי 0 / צפוי להיגמר», והרשימה הריקה שמאחוריו */
 const B=await p.evaluate(async()=>{TP.view='';TP.tab='short';TP.cat={};tpRender();await __w(200);
  const tl=document.querySelector('#lite .tile[data-tp-cat="eta"]'),v=tl.querySelector('.v');
  const r={txt:v.textContent.trim(),title:tl.title,col:getComputedStyle(v).color,cr:__cr(getComputedStyle(v).color,__bg(v)),name:tl.textContent.replace(/\s+/g,' ').trim(),
   others:[...document.querySelectorAll('#lite .tile')].filter(x=>x.dataset.tpCat!=='eta').map(x=>({k:x.dataset.tpCat,txt:x.querySelector('.v').textContent.trim(),
    n:(x.dataset.tpCat?TOPICS.short.rows().filter(TOPICS.short.cats.find(c=>c[0]===x.dataset.tpCat)[3]):TOPICS.short.rows()).filter(r=>!tpDone(r)&&!isNeutral(r)).length}))};
  /* גם במצב כהה */
  document.querySelector('#lite [data-tp="dark"]').click();await __w(250);tpRender();await __w(150);
  {const t2=document.querySelector('#lite .tile[data-tp-cat="eta"] .v');r.dark=document.body.classList.contains('dark')||document.documentElement.classList.contains('dark');
   r.crDark=__cr(getComputedStyle(t2).color,__bg(t2));r.colDark=getComputedStyle(t2).color;r.ink3Dark=__tok('--ink-3')}
  document.querySelector('#lite [data-tp="dark"]').click();await __w(250);tpRender();await __w(150);
  {const tl2=document.querySelector('#lite .tile[data-tp-cat="eta"]');tl2.click()}await __w(250);
  const e=document.querySelector('#lite main > p.mini');r.empty=e?e.textContent.replace(/\s+/g,' ').trim():'';r.up=!!(e&&e.querySelector('label[for="fe"]'));r.rows=document.querySelectorAll('#lite tbody tr.r').length;
  TP.cat={};tpRender();return r});
 ok('באריח שבלשונית: «—» ולא «0», באפור — בבהיר ובכהה',B.txt==='—'&&B.col===T.ink3&&B.colDark===B.ink3Dark,`${B.txt} · ${B.col} · ${B.colDark}`);
 ok('…עם אותו הסבר בריחוף ולקורא מסך',/אין דוח ETA/.test(B.title)&&/אין דוח ETA/.test(B.name),B.title);
 ok('…בניגודיות של 4.5 לפחות, בבהיר ובכהה',B.cr>=4.5&&B.dark&&B.crDark>=4.5,`בהיר ${B.cr} · כהה ${B.crDark}`);
 ok('שאר האריחים בלשונית — המספר של הרשימה שלהם, כמו קודם',B.others.length>=3&&B.others.every(o=>o.txt.replace(/[^\d]/g,'')===String(o.n)),B.others.map(o=>`${o.k||'הכול'}:${o.txt}/${o.n}`).join(' '));
 ok('לחיצה על האריח: הרשימה הריקה אומרת שאין דוח ETA, עם קישור להעלאה',B.rows===0&&/אין דוח ETA/.test(B.empty)&&B.up&&!/אין שורות בסינון/.test(B.empty),B.empty);

 const nav1=await navs();
 ok('המונים בלשוניות שווים לאורך הרשימות, ולא זזו מהמעברים',nav1===nav0&&!/≠/.test(nav0)&&/short:\d+/.test(nav0),`${nav0} → ${nav1}`);

 /* 3 · עם דוח ETA — המספר האמיתי חוזר */
 await p.evaluate(()=>{TP.view='home';TP.cat={};tpRender()});
 await p.setInputFiles('#fe',ETAX);await p.waitForFunction(()=>!!ETA,null,{timeout:20000});await p.waitForTimeout(800);
 const C=await p.evaluate(async()=>{TP.view='home';tpRender();await __w(200);const bd=__board(),e=bd.find(c=>c.ck==='eta');
  TP.view='';TP.tab='short';TP.cat={};tpRender();await __w(200);const tl=document.querySelector('#lite .tile[data-tp-cat="eta"]');
  const r={e,n:QF.all.filter(r=>passColFilters(r)&&tpBeforeEta(r)).length,tile:tl.querySelector('.v').textContent.trim(),ttl:tl.title,
   all:bd.filter(c=>String(c.n)!==c.txt.replace(/[^\d]/g,'')).map(c=>`${c.ck}:${c.txt}/${c.n}`)};
  TP.view='home';tpRender();return r});
 ok('עם דוח ETA: מספר, ולא «—» — בסקירה ובאריח',C.e&&C.e.txt!=='—'&&C.tile!=='—'&&!C.e.title&&!C.ttl,`${C.e&&C.e.txt} · ${C.tile}`);
 ok('…והוא אורך הרשימה של «ייגמר לפני האספקה הבאה»',C.e&&C.e.txt===String(C.n)&&C.tile===String(C.n),`${C.e&&C.e.txt} · ${C.n}`);
 ok('…וכל המספרים בסקירה שווים לרשימות שלהם',!C.all.length,C.all.join(' '));

 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(`\n${out.length-bad}/${out.length}`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
