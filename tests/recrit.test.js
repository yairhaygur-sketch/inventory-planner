/* ============ CRIT2 — הביקורת החוזרת (27/40), אושר 2.12: «מסך הפתיחה» · «להשאיר ולתקן» · «הכל ב-PR אחד» ============
   · הסיור אינו מכסה את מסך הפתיחה: ממתין מאחוריו וממשיך כשנסגר; בחירת תחום בצעד 2 מעבירה לצעד 3.
   · כל לוח נושא את שם התחום במסילה; לוח הרכש אומר «מתוך» המונה של «מעקב רכש».
   · מקלדת: כשהמסך פתוח מה שמאחור אינרטי והפוקוס על הלוח הראשון.
   · צבעי תחום רחוקים מצבעי החומרה; «חוסרים ולקוחות» קיבל צבע.
   · «קיצורי מקלדת» בתפריט ⋯; «חוסר חזוי 0» אינו אדום; «‎-26» אינו מוצג «26-».
   תצוגה בלבד — המונים, הרשימות והייצוא לא זזים (business-guard). */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
const load=async p=>{await p.setInputFiles('#f',XL);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(400)};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1366,height:768}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const errs=[];
 /* ---- משתמש חדש: סיור + מסך פתיחה ---- */
 {const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HTML);await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});await p.reload();
  await p.waitForTimeout(1000);
  const T0=await p.evaluate(()=>({i:TOURI,vis:!document.getElementById('tour').hidden}));
  ok('משתמש חדש: הסיור נפתח בצעד 1',T0.i===0&&T0.vis,JSON.stringify(T0));
  await load(p);
  const T1=await p.evaluate(()=>({i:TOURI,tour:!document.getElementById('tour').hidden,doors:!document.getElementById('doorsHome').hidden,spot:document.querySelectorAll('.tourspot').length}));
  /* TODAY1 (3.12, אושר): אחרי טעינה נפתחת הרשימה — מסך הלוחות סגור והסיור ממשיך מיד בצעד 2 */
  ok('TODAY1 · אחרי טעינה: מסך הלוחות סגור, והסיור מוצג בצעד 2',!T1.doors&&T1.tour&&T1.i===1&&T1.spot===1,JSON.stringify(T1));
  /* פתיחת מסך הלוחות (לחיצה על שם הכלי) — הסיור נעלם מאחוריו, והמקלדת נשארת בתוכו */
  await p.click('.top .brand');await p.waitForTimeout(150);
  const T1b=await p.evaluate(()=>({i:TOURI,tour:!document.getElementById('tour').hidden,doors:!document.getElementById('doorsHome').hidden,spot:document.querySelectorAll('.tourspot').length}));
  ok('מסך הלוחות פתוח: הסיור ממתין מאחוריו (לא מוצג)',T1b.doors&&!T1b.tour&&T1b.i===1&&T1b.spot===0,JSON.stringify(T1b));
  const K=await p.evaluate(()=>({inert:document.getElementById('shell').inert,focus:document.activeElement&&document.activeElement.id,ring:getComputedStyle(document.activeElement).outlineStyle}));
  ok('מקלדת: מה שמאחורי המסך אינרטי, והפוקוס על המסך עצמו — בלי טבעת',K.inert===true&&K.focus==='doorsHome'&&K.ring==='none',JSON.stringify(K));
  /* סדר Tab: «ישר לרשימה» (בכותרת), ואז הלוחות לפי הסדר */
  const seq=[];
  for(let i=0;i<14;i++){await p.keyboard.press('Tab');
   seq.push(await p.evaluate(()=>{const a=document.activeElement;return a.closest('#shell')?'SHELL':a.dataset.door||a.id||a.className||a.tagName}))}
  ok('Tab: «ישר לרשימה» ואז הלוח הראשון',seq[0]==='dhSkip'&&seq[1]==='home',seq.slice(0,3).join(','));
  ok('14 לחיצות Tab — אף אחת לא נוחתת במסילה או ברשימה שמאחורי המסך',!seq.includes('SHELL'),seq.join(','));
  await p.click('#dhSkip');await p.waitForTimeout(100);
  /* פתיחה במקלדת משם הכלי — הפוקוס ישר על הלוח הראשון */
  await p.focus('.top .brand');await p.keyboard.press('Enter');await p.waitForTimeout(100);
  const KB=await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.door);
  ok('פתיחה במקלדת (Enter על שם הכלי) — הפוקוס על הלוח הראשון',KB==='home',String(KB));
  await p.click('#dhSkip');await p.waitForTimeout(100);
  const T2=await p.evaluate(()=>({i:TOURI,tour:!document.getElementById('tour').hidden,inert:document.getElementById('shell').inert}));
  ok('המסך נסגר: הסיור ממשיך בצעד 2, ומה שמאחור חזר לפעול',T2.tour&&T2.i===1&&T2.inert===false,JSON.stringify(T2));
  await p.click('#tabs .navtab[data-nav="month"]');await p.waitForTimeout(150);
  const T3=await p.evaluate(()=>({i:TOURI,ttl:document.getElementById('tourTtl').textContent}));
  ok('צעד 2 («בוחרים מסלול») — מי שבחר תחום עובר לצעד 3',T3.i===2&&/^3/.test(T3.ttl),JSON.stringify(T3));
  await p.close()}
 /* ---- הלוחות: שמות ומספרים כמו במסילה ---- */
 {const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HTML);await p.evaluate(()=>{try{localStorage.clear();localStorage.setItem('planner_tour_v1','1')}catch(_){}});await p.reload();
  await load(p);
  /* TODAY1: מסך הלוחות לא נפתח בטעינה — פותחים אותו משם הכלי, ומוודאים שיש ארבעה לוחות (בלי זה הבדיקות למטה עוברות על רשימה ריקה) */
  await p.click('.top .brand');await p.waitForTimeout(150);
  const D=await p.evaluate(()=>{const ds=[...document.querySelectorAll('#doorsHome [data-door]')];
   const rail={};document.querySelectorAll('#tabs .navtab').forEach(t=>rail[t.dataset.nav]={name:t.querySelector('.t').textContent.trim(),n:t.querySelector('.bdg')?t.querySelector('.bdg').dataset.count:null});
   return {rail,doors:ds.map(d=>({k:d.dataset.door,kick:d.querySelector('.dh-k').textContent.trim(),n:d.querySelector('.dh-n').textContent.replace(/\D/g,''),of:(d.querySelector('.dh-of')||{}).textContent||''})),AREA_OF}});
  ok('שם התחום בכל לוח = השם שלו במסילה',D.doors.length===4&&D.doors.every(d=>D.rail[D.AREA_OF[d.k]]&&d.kick===D.rail[D.AREA_OF[d.k]].name),JSON.stringify(D.doors.map(d=>[d.k,d.kick])));
  const f=D.doors.find(d=>d.k==='follow');
  ok('לוח הרכש: «לזירוז» מתוך המונה של «מעקב רכש» במסילה',f&&f.of.replace(/\D/g,'')===D.rail.line.n&&+f.n<=+D.rail.line.n,JSON.stringify(f)+' rail='+D.rail.line.n);
  ok('לוחות שהם התחום עצמו — בלי «מתוך»',D.doors.filter(d=>d.k!=='follow').every(d=>!d.of),'');
  await p.close()}
 /* ---- צבעים, תפריט, תאים ---- */
 {const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HTML+'?nobrief=1');await p.evaluate(()=>localStorage.clear());await p.reload();await load(p);
  const C=await p.evaluate(()=>{const hex=v=>{const d=document.createElement('i');d.style.color=v;document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c.match(/\d+/g).slice(0,3).map(Number)};
   const hue=([r,g,b])=>{r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(!d)return 0;let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return (h*60+360)%360};
   const cs=getComputedStyle(document.documentElement),o={};
   for(const a of ['home','line','today'])o[a]=hue(hex(cs.getPropertyValue('--area-'+a).trim()));
   o.crit=hue(hex(cs.getPropertyValue('--critical').trim()));o.high=hue(hex(cs.getPropertyValue('--high').trim()));
   setMode('today');o.todayArea=document.body.dataset.area||'';setMode('burn');o.burnArea=document.body.dataset.area||'';return o});
  const hd=(a,b)=>{const d=Math.abs(a-b)%360;return Math.min(d,360-d)};
  ok('צבע «חריגים» רחוק מאדום ההתראה, וצבע «רכש» רחוק מענבר האזהרה (≥30° גוון)',hd(C.home,C.crit)>=30&&hd(C.line,C.high)>=30&&hd(C.home,C.high)>=30&&hd(C.line,C.crit)>=30,JSON.stringify(C));
  ok('«חוסרים ולקוחות» (וכל דלתותיו) מקבל צבע תחום',C.todayArea==='today'&&C.burnArea==='today',JSON.stringify([C.todayArea,C.burnArea]));
  /* קיצורי מקלדת בתפריט */
  await p.click('#helpBtn');await p.waitForTimeout(100);
  const hasItem=await p.evaluate(()=>{const b=document.getElementById('helpKeys');return !!b&&b.offsetParent!==null});
  ok('תפריט ⋯: יש פריט «קיצורי מקלדת»',hasItem,'');
  if(hasItem){await p.click('#helpKeys');await p.waitForTimeout(150)}
  const M=await p.evaluate(()=>({open:getComputedStyle(document.getElementById('modalwrap')).display!=='none'&&document.getElementById('modalwrap').classList.contains('open'),t:document.getElementById('mtitle').textContent}));
  ok('…והוא פותח את חלון הקיצורים',M.t==='קיצורי מקלדת'&&M.open,JSON.stringify(M));
  await p.keyboard.press('Escape');
  /* «חוסר חזוי 0» */
  const Z=await p.evaluate(()=>{for(const m of ['follow','line','home','today']){setMode(m);
    const nil=[...document.querySelectorAll('#tbl .stake.qty')].filter(s=>s.textContent.trim()==='0');const pos=[...document.querySelectorAll('#tbl .stake.qty')].find(s=>+s.textContent.replace(/\D/g,'')>0);
    if(nil.length&&pos)return {m,n:nil.length,nil:getComputedStyle(nil[0]).color,pos:getComputedStyle(pos).color,red:getComputedStyle(document.documentElement).getPropertyValue('--critical').trim()}}return null});
  ok('«חוסר חזוי 0» בצבע שקט, וחוסר אמיתי נשאר אדום',Z&&Z.nil!==Z.pos,JSON.stringify(Z));
  /* «‎-26» בקטלוג */
  const N=await p.evaluate(()=>{setMode('catalog');const s=document.querySelector('#tbl td.num .neg');if(!s)return null;
   const r=document.createRange();r.selectNodeContents(s);const rects=[...r.getClientRects()];
   /* LTR: המינוס בצד שמאל — הקצה השמאלי של התו הראשון הוא השמאלי ביותר */
   const t=s.firstChild;const r1=document.createRange();r1.setStart(t,0);r1.setEnd(t,1);const m=r1.getBoundingClientRect();
   return {txt:s.textContent,dir:getComputedStyle(s).direction,minusLeft:Math.round(m.left)<=Math.round(s.getBoundingClientRect().left)+1}});
  ok('מספר שלילי בקטלוג: המינוס משמאל («-26», לא «26-»)',N&&N.dir==='ltr'&&N.minusLeft,JSON.stringify(N));
  await p.close()}
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(bad?`\n${bad} FAIL`:'\nכל הבדיקות עברו');process.exit(bad?1:0)})();
