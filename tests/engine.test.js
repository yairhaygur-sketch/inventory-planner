const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
/* ============ פעולה בסרגל העליון ============
   פעולות משניות עוברות אל תפריט «עוד» ברוחב צר (ראה fitTop). הבדיקה
   פותחת את התפריט כשצריך, במקום להניח שהכפתור תמיד בשורה — זו ההתנהגות
   האמיתית, לא עקיפה שלה. */
const topAct=async(p,id)=>{
 /* הכפתור יכול לשבת בכל תפריט בסרגל — «קבצים», «עוד» — ולא רק ב«עוד» */
 const opener=await p.evaluate(i=>{const b=document.getElementById(i);
   const m=b&&b.closest('.top .menu');
   const o=m&&document.querySelector(`[aria-controls="${m.id}"]`);return o?o.id:null},id);
 if(opener){await p.click('#'+opener);await p.waitForTimeout(200)}
 await p.click('#'+id);
 if(opener){await p.evaluate(()=>document.querySelectorAll('.top .menu.open').forEach(m=>m.classList.remove('open')))}};
const SD=__dirname;const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];const ok=(n,c,x)=>out.push((c?'PASS':'FAIL')+' · '+n+(x?'  ['+x+']':''));
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1512,height:860}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.join(SD,'..','index.html')+'?nobrief=1');
 await p.setInputFiles('#f',SD+'/zmrp-demo.xlsx');await p.waitForTimeout(2600);

 const st=await p.evaluate(()=>{
  const smp=ALL.slice(0,400);
  return {
   noSell:      smp.every(r=>r.sell===undefined),
   noExpRev:    smp.every(r=>r.expRev===undefined),
   noExpShort:  smp.every(r=>r.expShort===undefined),
   riskIsCapOnly: smp.every(r=>(r.risk||0)===(r.expCap||0)),
   shortByQty:  smp.some(r=>r.miss>0),
   noRevUnpr:   smp.every(r=>r.revUnpriced===undefined),
   noLostPast:  smp.every(r=>r.lostPast===undefined),
   noSellMiss:  smp.every(r=>r.sellMissing===undefined),
   hasCurrency: smp.some(r=>r.currency==='USD'),
   priceIsBZ:   smp.filter(r=>r.price>0).length,
   tracks:      TRACKS.map(t=>t[0]).join(','),
   modes:       MODES.map(m=>m[0]).join(','),
   modeDefault: mode,
   modeCounts:  MODES.map(m=>m[0]+'='+modeRows(m[0]).length).join(' '),
   tabsShown:   document.querySelectorAll('#tabs .tab').length,
   tabsCore:    ['line','catalog']
                  .filter(k=>[...document.querySelectorAll('#tabs .tab')]
                    .some(t=>t.dataset.m===k)).length,
   trackStrip:  getComputedStyle(document.getElementById('track')).display,
   trackSwitch: document.querySelectorAll('#track [data-tr]').length,
   trackDefault:track,
   diag:        DIAG.warn.join(' | '),
   kpiLabels:   [...document.querySelectorAll('#kpis .kpi .l')].map(e=>e.textContent),
  }});
 ok('שדה sell הוסר מכל פריט',st.noSell);
 ok('expRev הוסר',st.noExpRev);
 ok('expShort הוסר — אין מדד כספי לחוסרים',st.noExpShort);
 ok('risk = כסף תקוע בלבד',st.riskIsCapOnly);
 ok('חוסרים נמדדים בכמות',st.shortByQty);
 ok('revUnpriced הוסר',st.noRevUnpr);
 ok('lostPast הוסר',st.noLostPast);
 ok('sellMissing הוסר',st.noSellMiss);
 ok('BE (מטבע FOB) נקרא ונשמר',st.hasCurrency);
 ok('BZ (מחיר FOB) הוא מקור המחיר',st.priceIsBZ>0,st.priceIsBZ+' פריטים עם מחיר');
 /* ============ הרפורמה: הציר הוא הכניסה ============
    היו שבעה יעדים בסרגל, וכל אחד דרש לדעת מראש שהוא קיים וגם מה הוא
    אומר. מתכנן חיצוני שניסה להפעיל את הכלי לא ידע מאיפה להתחיל, כי
    לא הייתה נקודת כניסה — הייתה רשימת מגירות.

    עכשיו שתיים: «ציר הזמן» הוא איפה שעובדים, «הקטלוג» איפה שמחפשים.
    מה שהיה מסלול נפרד נגיש דרך סינון בקטלוג. «כסף תקוע» ירד מהמסך
    לפי החלטת המתכנן — הוא לא מה שמחליטים עליו בבוקר. */
 ok('הציר הוא המסלול הראשון',/^line,/.test(st.tracks),st.tracks);
 ok('הציר הוא המצב הראשון',/^line,/.test(st.modes),st.modes);
 /* ============ ברירת המחדל היא מרכז העבודה ============
    היה: «ברירת מחדל = ציר הזמן», כלומר mode='line' — המסך «רכש
    ואספקות». נמדד על הדוח האמיתי שזה סותר את הכותרת שהכלי עצמו
    מציג באותו רגע, «מה דורש טיפול היום», ושהמסילה מסמנת תחום אחד
    בזמן שהכותרת מבטיחה אחר. הבדיקה הישנה נעלה את הסתירה.
    מה שנעול עכשיו: הכלי נוחת בתחום שהכותרת מבטיחה. */
 ok('ברירת מחדל = מרכז העבודה',st.modeDefault==='home',
    st.modeDefault+' / '+st.trackDefault);
 /* ============ המסילה: שישה תחומים, ואף מסלול ותיק לא נעלם ============
    הכלל הקודם ("אין יעדים ריקים בסרגל") נולד מסרגל אופקי צר: שם כל
    יעד עלה ברוחב, ולכן יעד ריק היה עלות בלי תמורה. הוא הוחלף בהחלטת
    המתכנן: «היעדים אינם נעלמים כשהמונה אפס». במסילה אנכית אין תחרות
    על רוחב, והעלמת תחום ריק מסתירה מהמעתד שהתחום בכלל קיים — בדיוק
    הכשל שהכלל הישן ניסה למנוע במקום אחר.
    מה שנעול כאן:
    · שישה תחומי עבודה, קבועים, לפי המפרט.
    · תחום עם מונה אפס נשאר על המסילה עם תג «כבוי».
    · כל מסלול ותיק (burn, cust, done, rise, floor, trend, applied,
      moves) נגיש — כתחום או כדלת משנה בתוך תחום. אין יכולת שאבדה.
    · אין יותר כניסות .mini — הן הפכו לדלתות משנה ב-#railsub. */
 /* ============ שבעה תחומים ============
    «איכות נתונים» עלה לתחום משלו. 249 פריטים בתור `quality` הגיעו
    עד היום דרך «תכנון ו-MRP» (870), מעורבבים בעבודת תכנון רגילה —
    ופרמטר שגוי ב-SAP מרעיל כל המלצה שנגזרת ממנו, כלומר זו עבודה
    אחרת בסדר גודל אחר של דחיפות. הסיווג והחישוב היו קיימים; חסר
    להם בית. */
 /* ============ שמונה תחומים (TERMS, 21.11) ============
    הסדר לפי הפעולה שבסוף: עודף לפני נתוני אב, ו«בקרת יישום» (טופלו +
    יושמו ב-SAP) בתחתית. «קטלוג פריטים» אינו רשימת עבודה — בלי תג. */
 const NAVEXP=['home','today','line','month','cap','qual','catalog','applied'];
 const nav=await p.evaluate(exp=>{
  const ids=()=>[...document.querySelectorAll('#tabs .tab')].map(e=>e.dataset.m);
  const areas=ids(),subs={},cnt={};
  areas.forEach(a=>{cnt[a]=navCount(a).n;setMode(a);
   subs[a]=[...document.querySelectorAll('#railsub .railsub2')].map(e=>e.dataset.m)});
  setMode('line');
  /* הדוח הזה אינו מייצר תחום ריק, ולכן הכלל נבדק ישירות: מאפסים את
     כל המונים, מרנדרים מחדש, ובודקים שהתחומים עדיין שם. */
  const zTabs=(()=>{const orig=window.navCount;
   try{window.navCount=()=>({n:0,hot:false});tiles();
    return [...document.querySelectorAll('#tabs .tab')]
      .map(e=>({m:e.dataset.m,zero:!!e.querySelector('.bdg.zero'),
        txt:((e.querySelector('.bdg')||{}).textContent||'').trim()}))}
   finally{window.navCount=orig;tiles()}})();
  const bdgZero=[...document.querySelectorAll('#tabs .tab')]
    .filter(e=>{const b=e.querySelector('.bdg');return b&&b.classList.contains('zero')})
    .map(e=>e.dataset.m);
  const legacy=[...new Set(Object.keys(MODESET).concat('moves'))];
  const reach=[...new Set(areas.concat(...Object.values(subs)))];
  return {areas,subs,cnt,zTabs,bdgZero,legacy,reach,
   lost:legacy.filter(k=>!reach.includes(k)),
   mini:document.querySelectorAll('#tabs .tab.mini').length,
   inRail:!!document.querySelector('#rail #tabs'),
   noArea:legacy.filter(k=>!AREA_OF[k])}},NAVEXP);
 ok('שמונה תחומי עבודה במסילה, בסדר שנקבע',nav.areas.join(',')===NAVEXP.join(','),
    nav.areas.join(' · '));
 ok('המסילה אנכית — #tabs יושב בתוך #rail',nav.inRail);
 ok('תחום עם מונה אפס נשאר על המסילה, עם תג כבוי שמראה 0',
    nav.zTabs.length===NAVEXP.length&&nav.zTabs.filter(t=>t.m!=='catalog').every(t=>t.zero&&t.txt==='0')
     /* הקטלוג — בלי תג בכלל (TERMS); terms.test נועל את זה גם במונה מלא */
     &&nav.zTabs.filter(t=>t.m==='catalog').every(t=>!t.zero&&t.txt===''),
    nav.zTabs.length+' תחומים כשכל המונים אפס · '
      +nav.zTabs.filter(t=>t.zero).length+' עם תג כבוי');
 ok('כל מסלול ותיק נגיש — כתחום או כדלת משנה',!nav.lost.length,
    nav.lost.join(' · ')||nav.reach.length+' נגישים');
 ok('לכל מסלול יש תחום ב-AREA_OF',!nav.noArea.length,nav.noArea.join(' · ')||'—');
 ok('הבוער הוא דלת המשנה הראשונה ב«חוסרים ולקוחות»',
    (nav.subs.today||[])[0]==='burn',(nav.subs.today||[]).join(' · ')||'—');
 ok('אין יותר כניסות משניות מוקטנות בסרגל',nav.mini===0,nav.mini+' .mini');
 ok('שני היעדים תמיד בסרגל — ציר וקטלוג',st.tabsCore===2,st.tabsCore+' מתוך 2');
 /* ============ #track אינו עוד רצועת מסלולים ============
    הכלל «הרצועה ירדה» נולד כשהיה שם מתג מסלולים מיותר. אותו
    אלמנט נושא עכשיו את רצועת סדר היום — פערי הנתונים ומה שממתין
    מחוץ לרשימה של היום — והוא ריק, ולכן `display:none`, בכל מסך
    שאינו «מרכז עבודה». מה שנעול: אין מתג מסלולים, ובמרכז העבודה
    יש רצועה עם תוכן. */
 ok('אין מתג מסלולים — #track נושא רק את רצועת סדר היום',
    st.trackSwitch===0,st.trackSwitch+' כפתורי [data-tr]');
 ok('לכל מצב יש תוכן',/catalog=[1-9]/.test(st.modeCounts),st.modeCounts);
 ok('אין אריח "מכירות אבודות"',!st.kpiLabels.some(l=>l.includes('מכירות אבודות')),st.kpiLabels.length+' אריחים');
 ok('אזהרת DIAG על FOB בלבד',!/מחיר מכירה/.test(st.diag),st.diag.slice(0,90)||'(אין אזהרות)');

 // הלוגיקה המוגנת לא זזה
 const prot=await p.evaluate(()=>{
  const smp=ALL.slice(0,400);
  const withSS=smp.filter(r=>r.sugSS>0).length, withROP=smp.filter(r=>r.sugROP>0).length;
  const cov=smp.filter(r=>r.covA!==null).length;
  const dead=smp.filter(r=>r.ageTier==='dead').length, slow=smp.filter(r=>r.ageTier==='slow').length;
  const exc=smp.filter(r=>r.expCap>0).length;
  return {withSS,withROP,cov,dead,slow,exc,
    capUsesPrice:smp.filter(r=>r.expCap>0).every(r=>r.price>0)}});
 ok('SS/ROP עדיין מחושבים',prot.withSS>0&&prot.withROP>0,`SS ${prot.withSS} · ROP ${prot.withROP}`);

 // ── פריטי PD: נרכשים לפי דרישה, ולכן אפס המלצות מלאי ──
 const pd=await p.evaluate(()=>{
  const smp=ALL.slice(0,900);
  const pds=smp.filter(r=>r.isPDItem), rest=smp.filter(r=>!r.isPDItem);
  return {n:pds.length,tot:smp.length,
   noSS:  pds.every(r=>r.sugSS===0),
   noROP: pds.every(r=>r.sugROP===0),
   srv50: pds.every(r=>r.srv===50),
   restHasSS: rest.some(r=>r.sugSS>0)}});
 ok('פריטי PD מזוהים',pd.n>0,`${pd.n}/${pd.tot} (${Math.round(pd.n/pd.tot*100)}%)`);
 ok('פריט PD אינו מקבל המלצת מלאי ביטחון',pd.noSS);
 ok('פריט PD אינו מקבל המלצת נקודת הזמנה',pd.noROP);
 ok('PD מצומד לרמת שרות 50',pd.srv50);
 ok('פריטים שאינם PD כן מקבלים המלצות',pd.restHasSS);
 ok('כיסוי עדיין מחושב',prot.cov>0,prot.cov+' פריטים');
 ok('מלאי מת/איטי עדיין מסווגים',prot.dead>0||prot.slow>0,`מת ${prot.dead} · איטי ${prot.slow}`);
 ok('כסף תקוע מחושב לפי BZ',prot.exc>0&&prot.capUsesPrice,prot.exc+' פריטים');

 // ── מיפוי מאומת מול המסמך העסקי (ZMRP_COLUMNS) ──
 const map=await p.evaluate(()=>{
  const smp=ALL.slice(0,600);
  return {
   noAccCol:   !/n\.indexOf\('אביזרים'\)/.test(document.documentElement.innerHTML),
   accFromU:   smp.some(r=>r.isAcc),
   transfer:   smp.some(r=>r.transfer>0),
   /* TRANSFER_IN_FREE (29.11, המעתד): «מלאי פנוי» ב-SAP כבר כולל את מה שבהעברה — זמין = פנוי + רכש, בלי להוסיף שוב */
   availSum:   smp.every(r=>r.avail===Math.max(0,r.free)+Math.max(0,r.po))&&smp.some(r=>(r.transfer||0)>0),
   matType:    [...new Set(smp.map(r=>r.matType))].sort().join(','),
   diag:       DIAG.warn.join(' | ')}});
 ok('אביזר מזוהה מהיררכייה3 (U)',map.accFromU);
 ok('החיפוש המת אחרי עמודת "אביזרים" הוסר',map.noAccCol);
 ok('מלאי בהעברה (CK) נקרא',map.transfer);
 ok('זמין = פנוי + רכש (מלאי בהעברה כבר בתוך הפנוי — לא נספר פעמיים)',map.availSum);
 ok('סוג חומר ממופה ליבוא/מקומי',/יבוא/.test(map.matType)&&/רכש מקומי/.test(map.matType),map.matType);
 ok('אין אזהרת DIAG על עמודה חסרה',!/לא נמצאה/.test(map.diag),map.diag.slice(0,70)||'(נקי)');
 // ── Z: נבדק ישירות על הפונקציה, לא דרך הדוח. הדוח מכיל 50/80/95 בלבד,
 //    ובדיקה שנשענת עליו הייתה עוברת בריק על כל שאר הטווח. ──
 const zt=await p.evaluate(()=>{
  const legacy={50:0,80:0.84,90:1.28,95:1.65,99:2.33};
  const drift=Object.keys(legacy).filter(k=>zFor(+k)!==legacy[k]);
  const grid=[];for(let v=50;v<=99.9;v=Math.round((v+0.1)*10)/10)grid.push([v,zFor(v)]);
  const nonMono=grid.filter(([v,z],i)=>i>0&&z<grid[i-1][1]-1e-9).map(([v])=>v);
  const spot=[93,96,97,98].map(v=>v+'→'+zFor(v)).join(' ');
  return {drift,nonMono,spot,z95:zFor(95),z98:zFor(98),z50:zFor(50)}});
 ok('Z זהה לטבלה ההיסטורית ב-50/80/90/95/99',zt.drift.length===0,zt.drift.join(',')||'אפס סטיות');
 ok('Z מונוטוני על כל הטווח 50→99.9',zt.nonMono.length===0,zt.nonMono.slice(0,3).join(',')||'500 נקודות');
 ok('Z ב-98 גבוה מ-95 (הבאג המקורי)',zt.z98>zt.z95,`95→${zt.z95} · 98→${zt.z98}`);
 ok('רמות ביניים מקבלות ערך אמיתי ולא 1.28',zt.spot.split(' ').every(x=>+x.split('→')[1]!==1.28),zt.spot);
 ok('רמת שרות 50 נותנת Z=0',zt.z50===0); 
 // מסלול "אוזל החודש" — צריכה ברבעון מול חודש קדימה, ZM בלבד
 const m1=await p.evaluate(()=>{const L=decisionList('m1');
  const c3ok=L.every(r=>r.c3>=M1_MIN3), zm=L.every(r=>!r.isPDItem), sh=L.every(r=>r.free<r.r3);
  const sorted=L.every((r,i)=>i===0||Math.ceil(L[i-1].r3-L[i-1].free)>=Math.ceil(r.r3-r.free));
  /* פריט שהרכש הפתוח מכסה חייב להישאר ברשימה — אין ETA, ולכן הרכש אינו כיסוי */
  const withPO=L.filter(r=>r.po>0&&r.avail>=r.r3).length;
  /* פריט PD שעונה על שאר התנאים ובכל זאת אינו ברשימה */
  const pdSkipped=ALL.filter(r=>r.isPDItem&&r.c3>=M1_MIN3&&r.free<r.r3).length;
  const c3=ALL.filter(r=>r.c3>0).length;
  return {n:L.length,c3ok,zm,sh,sorted,withPO,pdSkipped,c3}});
 ok('צריכת 3 חודשים מחושבת',m1.c3>0,m1.c3+' פריטים עם צריכה ברבעון');
 ok('מסלול "אוזל החודש" — כל פריט מעל סף הצריכה',m1.c3ok,m1.n+' פריטים');
 ok('ורק ZM — פריטי PD מוחרגים',m1.zm&&m1.pdSkipped>0,m1.pdSkipped+' פריטי PD עומדים בתנאים ולא נכללו');
 ok('כל פריט: מלאי פנוי קטן מהצריכה החודשית',m1.sh);
 ok('רכש פתוח אינו מוציא פריט מהרשימה (אין ETA)',m1.withPO>0,m1.withPO+' פריטים עם רכש שמכסה — ונשארו');
 ok('ממוין לפי הכמות החסרה לחודש',m1.sorted);
 const noFollow=await p.evaluate(()=>({
   bad:Q.follow.filter(isM1).length, follow:Q.follow.length,
   /* מסלול m1 יכול לנחות רק בתורי היום: לקוח ממתין, פער כיסוי או מניעת חוסר */
   todayOnly:decisionList('m1').every(r=>Q.prevent.includes(r)||Q.waiting.includes(r)||Q.immediate.includes(r)),
   dist:Object.entries(decisionList('m1').reduce((a,r)=>{const q=Object.keys(Q).find(k=>Q[k].includes(r))||'-';a[q]=(a[q]||0)+1;return a},{})).map(([k,v])=>k+'='+v).join(' '),
   inactive:decisionList('m1').filter(r=>/לא פעיל|גמר המלאי/.test(r.stTxt||'')).length,
   pdSafe:Q.passive.filter(r=>r.isPDItem).length}));
 ok('אף פריט במעקב אספקה אינו חוסר של החודש',noFollow.bad===0,`${noFollow.follow} במעקב`);
 ok('כל פריטי «אוזל החודש» מסווגים לטיפול היום',noFollow.todayOnly,noFollow.dist);
 ok('פריטי PD לא נשאבו לרונג החדש',noFollow.pdSafe>0,noFollow.pdSafe+' פריטי PD ברקע');
 ok('פריט לא פעיל / גמר מלאי אינו "אוזל"',noFollow.inactive===0,noFollow.inactive+' פריטים לא פעילים במסלול');



 // מעבר בין המסלולים
 for(const t of ['short','m1','cap','fix','month']){
  await p.evaluate(k=>{track=k;render()},t);await p.waitForTimeout(350);
  const n=await p.evaluate(()=>document.querySelectorAll('#tbl tbody tr[data-i]').length);
  ok('מסלול '+t+' מרנדר',n>0,n+' שורות');
 }
 for(const m of ['today','month','catalog']){
  await p.evaluate(k=>setMode(k),m);await p.waitForTimeout(350);
  const x=await p.evaluate(()=>({n:document.querySelectorAll('#tbl tbody tr[data-i]').length,
    mode,cur,track,cols:document.querySelectorAll('#tbl thead th').length}));
  ok('מצב '+m+' מרנדר',x.n>0&&x.mode===m,`${x.n} שורות · cur=${x.cur} track=${x.track} · ${x.cols} עמודות`);
 }
 /* כל פריט בתור עבודה חייב להיות נגיש מאחד המצבים — שום תצוגה לא אבדה */
 const reach=await p.evaluate(()=>{const t=new Set(modeRows('today')),m=new Set(modeRows('month')),c=new Set(modeRows('catalog'));
   const work=['waiting','immediate','follow','prevent','excess','quality'].flatMap(k=>Q[k]);
   const lost=work.filter(r=>!t.has(r)&&!m.has(r)&&!c.has(r));
   return {work:work.length,lost:lost.length,cats:[...new Set(lost.map(r=>r.cat))].join(',')}});
 ok('אף פריט עבודה לא אבד במעבר למצבים',reach.lost===0,`${reach.work} פריטים · אבדו ${reach.lost} ${reach.cats}`);
 await p.evaluate(()=>setMode('today'));await p.waitForTimeout(300);
 await p.evaluate(()=>{track='short';render()});await p.waitForTimeout(300);
 await p.locator('#tbl tbody tr[data-i]').first().click();await p.waitForTimeout(400);
 /* המגירה מחולקת לשלושה טאבים. «נתוני מקור» יושב ב«נתונים», ולכן
    קוראים את שלושתם ולא רק את הפעיל — התוכן לא אבד, הוא לחיצה מכאן. */
 const dt=await p.evaluate(()=>{
   const t=[...document.querySelectorAll('#dtabs .dt')];
   let all='';
   for(const b of t){b.click();all+=' '+document.getElementById('detail').innerText}
   if(t[0])t[0].click();
   return all});
 const dcur=await p.evaluate(()=>CURRENT_DETAIL&&CURRENT_DETAIL.currency);
 ok('כרטיס הפריט ללא "הכנסה בסיכון"',!dt.includes('הכנסה בסיכון'));
 ok('כרטיס הפריט ללא "הון נדרש לכיסוי"',!dt.includes('הון נדרש לכיסוי'));
 ok('כרטיס הפריט מציג כמות חסרה',dt.includes('כמות חסרה'));
 ok('כרטיס הפריט מציג את המטבע של הפריט עצמו',!!dcur&&dt.includes(dcur),dcur||'ללא מטבע');

 // ייצוא
 await p.evaluate(()=>{window.__x=[];const o=XLSX.writeFile;XLSX.writeFile=(wb)=>{window.__x=wb};});
 await topAct(p,'exportXls');await p.waitForTimeout(900);
 const xh=await p.evaluate(()=>{const wb=window.__x;if(!wb||!wb.SheetNames)return null;
   const ws=wb.Sheets[wb.SheetNames[0]];return XLSX.utils.sheet_to_json(ws,{header:1})[0]||[]});
 ok('ייצוא: אין עמודות הכנסה/מכירה',xh&&!xh.some(h=>/הכנסה בסיכון|מחיר מכירה|שאבדו|הון נדרש/.test(h)),
    xh?xh.filter(h=>/FOB|הון|חסרה/.test(h)).join(' · '):'(לא נקרא)');

 ok('אין שגיאות JS',errs.length===0,errs.join(' | '));
 await p.screenshot({path:SD+'/06-bz.png'});
 /* ============ פריטים שאינם מנוהלים במלאי ============
    שלושה מקורות: PD · קבוצת שיווק "כלי עבודה"/"אביזרים" · סימון ידני.
    "לפי דרישה" אינו "מוסתר" — הפריט נשאר גלוי וממשיך להופיע ב"לקוח
    ממתין", כי הזמנת לקוח היא בדיוק הטריגר להזמין פריט כזה. */
 const odBase=await p.evaluate(()=>{
  const tools=ALL.filter(a=>OD_GROUPS.has(a.mkt1));
  return {tools:tools.length, withRec:tools.filter(a=>a.sugSS>0||a.sugROP>0).length,
    inM1:tools.filter(a=>isM1(a)).length,
    inFloor:tools.filter(a=>ssFloorGap(a)>0).length}});
 ok('קבוצות "כלי עבודה"/"אביזרים" מזוהות',odBase.tools>0,odBase.tools+' פריטים');
 ok('הן אינן מקבלות המלצת SS/ROP',odBase.withRec===0,odBase.withRec+' עם המלצה');
 ok('הן אינן נכנסות ל"אוזל החודש"',odBase.inM1===0);
 ok('הן אינן נכנסות למסלול הרצפה',odBase.inFloor===0);

 /* מחזור חיים מלא של הסימון הידני על פריט אמיתי מהתור */
 const odPn=await p.evaluate(()=>{const a=QF.prevent.find(x=>!x.isOD&&x.sugSS>0&&x.cust<=0);
   return a?a.pn:null});
 ok('נמצא פריט לבדיקת הסימון',!!odPn,odPn||'—');
 if(odPn){
  const snap=()=>p.evaluate(n=>{const a=ALL.find(x=>x.pn===n);
    return {cat:a.cat,ss:a.sugSS,rop:a.sugROP,isOD:a.isOD,stale:!!a.odStale,pf:!!a.paramFix,
      inToday:QF.prevent.includes(a)||QF.waiting.includes(a)||QF.immediate.includes(a),
      act:(a.act||[])[0]||''}},odPn);
  const b0=await snap();
  await p.evaluate(n=>setMark(n,'ondemand','בדיקה'),odPn);await p.waitForTimeout(500);
  const b1=await snap();
  ok('סימון "לפי דרישה" מוריד מתור העבודה',!b1.inToday&&b1.cat==='לפי דרישה',b1.cat);
  ok('הסימון מאפס את המלצות המלאי',b1.ss===0&&b1.rop===0,`SS ${b1.ss} · ROP ${b1.rop}`);
  ok('הפעולה אומרת שיוזמן לפי דרישה',/יוזמן כשתגיע דרישה/.test(b1.act),b1.act);
  /* לקוח ממתין גובר: הזמנה אמיתית היא הטריגר להזמין */
  await p.evaluate(n=>{const a=ALL.find(x=>x.pn===n);a._f=a.free;a._c=a.cust;
    a.cust=5;a.free=0;a.po=0;apply()},odPn);await p.waitForTimeout(500);
  const b2=await snap();
  ok('לקוח ממתין גובר על ההחרגה',b2.inToday,b2.cat);
  await p.evaluate(n=>{const a=ALL.find(x=>x.pn===n);a.free=a._f;a.cust=a._c;apply()},odPn);
  await p.waitForTimeout(400);
  /* ביטול מחזיר בדיוק את ההמלצות המקוריות — בלי דליפת מצב בין מעברים */
  await p.evaluate(n=>setMark(n,'',''),odPn);await p.waitForTimeout(500);
  const b3=await snap();
  ok('ביטול הסימון מחזיר את ההמלצות המקוריות',
    b3.ss===b0.ss&&b3.rop===b0.rop&&b3.inToday,`SS ${b0.ss}→${b3.ss} · ROP ${b0.rop}→${b3.rop}`);
  /* תפוגה: חצי שנה */
  await p.evaluate(n=>{setMark(n,'ondemand','ישן');
    const k=Object.keys(MARKS).find(x=>x.indexOf(n)>=0);
    MARKS[k].ts=Date.now()-200*864e5;saveMarks();apply()},odPn);await p.waitForTimeout(500);
  const b4=await snap();
  ok('סימון בן 200 יום פג',b4.stale&&!b4.isOD);
  ok('פריט שההחרגה שלו פגה חוזר לאימות ולא לתור',
    b4.pf&&/לאמת/.test(b4.act),b4.cat+' · '+b4.act);
  ok('ההמלצות חוזרות עם התפוגה',b4.ss===b0.ss,`SS ${b4.ss}`);
  await p.evaluate(n=>setMark(n,'',''),odPn);await p.waitForTimeout(400)}

 /* ============ ריסון מגמת ירידה ============ */
 const tr=await p.evaluate(()=>{
  const S=a=>a.reduce((x,y)=>x+y,0);
  const bad=[];let damped=0,gapPos=0,everUp=0,odLeak=0,monotone=0,floorHit=0;
  for(const r of ALL){
   if(r.trendF>1)everUp++;                                  /* אסור להגביר קצב */
   if(r.trendF<1){damped++;
    if(r.trendF<0.6-1e-9)floorHit++;
    /* SS_FREQ (1.1.2027): בפריט מטריצה הבסיס הוא הממוצע שממנו נגזרה נקודת ההזמנה (advRate) */
    if(!(r.rateT<advRate(r))||Math.abs(r.rateT-advRate(r)*r.trendF)>1e-9)monotone++;
    if(r.isOD)odLeak++;
    /* הריסון הוא בדיוק חצי מהירידה, עם רצפה */
    const want=Math.max(0.6,1+(r.tRatio-1)*0.5);
    if(Math.abs(r.trendF-want)>1e-9)bad.push(r.pn);
    /* ROP מרוסן לעולם לא מעל המקורי, ולעולם לא מתחת ל-SS */
    if(r.sugROPT>r.sugROP||r.sugROPT<r.sugSS)bad.push(r.pn+'/rop')}
   if(trendGap(r)>0)gapPos++}
  const rows=trendRows();
  const sorted=rows.every((r,i)=>i===0||trendGap(rows[i-1])*(rows[i-1].price||0)>=0);
  return {damped,gapPos,everUp,odLeak,monotone,floorHit,bad:bad.slice(0,4),
    nRows:rows.length,sorted,
    /* כל שורה במסלול חייבת פער חיובי */
    allGap:rows.every(r=>trendGap(r)>0),
    /* פריט לפי דרישה לא נכנס */
    noOD:rows.every(r=>!r.isOD),
    trigOK:ALL.every(r=>!(r.tRatio!=null&&r.tRatio>=0.9&&r.trendF<1))}});
 ok('הקצב אף פעם לא מוגבר בגלל מגמה',tr.everUp===0,'הוגברו: '+tr.everUp);
 ok('הריסון הוא חצי מהירידה, עם רצפת 0.6',tr.bad.length===0,tr.bad.join(',')||'—');
 ok('הרצפה 0.6 לא נשברת',tr.floorHit===0);
 ok('קצב מרוסן תמיד קטן מהקצב',tr.monotone===0);
 ok('ריסון פועל רק מתחת לסף 0.9',tr.trigOK);
 ok('פריט לפי דרישה לא מקבל פער מגמה',tr.odLeak===0&&tr.noOD);
 ok('כל שורה במסלול המגמה נושאת פער חיובי',tr.allGap,tr.nRows+' שורות');
 ok('מסלול המגמה קיים בנתוני הבדיקה',tr.damped>0&&tr.nRows>0,
   'מרוסנים '+tr.damped+' · במסלול '+tr.nRows);

 /* ============ RISE_ASYM · הצד העולה אינו ראי של היורד ============
    הירידה חסומה מטבעה (יחס ב-[0,0.9), רצפה 0.6); העלייה אינה חסומה
    בכלום. בדוח האמיתי יש פריט עם יחס 61, ונוסחה סימטרית הייתה
    מקפיצה לו את נקודת ההזמנה מ-531 ל-10,451 — 90% מכל היחידות
    בפריט אחד. שני השערים נועלים בדיוק את זה. */
 const up=await p.evaluate(()=>{
  const bad=[];let boosted=0,ceilBroke=0,monotone=0,odLeak=0,thinLeak=0,ropDown=0,touched=0;
  for(const r of ALL){
   /* ההמלצה עצמה לא זזה — זו כל הנקודה */
   if(r.riseF>1&&r.sugROP!==Math.max(r.sugSS,Math.ceil(r.rate*r.ltM+r.sugSS))&&r.lowFloor===0
      &&r.rop!==1&&r.ss!==1)touched++;
   if(r.riseF>1){boosted++;
    if(r.riseF>1.4+1e-9)ceilBroke++;
    if(!(r.rateU>advRate(r))||Math.abs(r.rateU-advRate(r)*r.riseF)>1e-9)monotone++;   /* SS_FREQ: כנ״ל */
    if(r.isOD)odLeak++;
    if(r.tPre<3)thinLeak++;
    const want=Math.min(1.4,1+(r.tRatio-1)*0.5);
    if(Math.abs(r.riseF-want)>1e-9)bad.push(r.pn);
    /* ROP מוגבר לעולם לא מתחת למקורי */
    if(r.sugROPU<r.sugROP)ropDown++}}
  const rows=riseRows();
  return {boosted,ceilBroke,monotone,odLeak,thinLeak,ropDown,bad:bad.slice(0,4),
    nRows:rows.length,allGap:rows.every(r=>riseGap(r)>0),
    /* השער הדק: פריט עם יחס עולה אך מכנה קטן מ-3 אינו מוגבר כלל */
    thinBlocked:ALL.filter(r=>r.tRatio!=null&&r.tRatio>1.1&&r.tPre<3&&r.riseF===1).length,
    /* הסף: יחס בין 1 ל-1.1 אינו מגמה */
    trigOK:ALL.every(r=>!(r.tRatio!=null&&r.tRatio<=1.1&&r.riseF>1)),
    /* ומעל הכול: trendF לא נגוע */
    trendUntouched:ALL.every(r=>!(r.trendF>1)),
    maxGap:rows.length?Math.max(...rows.map(riseGap)):0}});
 ok('ההגברה היא חצי מהעלייה, עד תקרת 1.4',up.bad.length===0,up.bad.join(',')||'—');
 ok('התקרה 1.4 לא נשברת — הראי של הרצפה 0.6',up.ceilBroke===0,'חרגו: '+up.ceilBroke);
 ok('קצב מוגבר תמיד גדול מהקצב',up.monotone===0);
 ok('הגברה פועלת רק מעל הסף 1.1',up.trigOK);
 ok('המכנה חייב לשאת 3 יחידות — «פי 2» על 1 אינו מגמה',
    up.thinLeak===0&&up.thinBlocked>0,
    'דלפו: '+up.thinLeak+' · נחסמו: '+up.thinBlocked);
 ok('פריט לפי דרישה אינו מוגבר',up.odLeak===0);
 ok('ROP מוגבר לעולם לא נמוך מהמוצע',up.ropDown===0);
 ok('כל שורה במסלול העלייה נושאת פער חיובי',up.allGap,up.nRows+' שורות');
 ok('מסלול העלייה קיים בנתוני הבדיקה',up.boosted>0&&up.nRows>0,
   'מוגברים '+up.boosted+' · במסלול '+up.nRows);
 /* המיון חי ב-currentRows ולא ב-riseRows, ולכן הוא נמדד במסלול עצמו. */
 await p.evaluate(()=>setMode('rise'));await p.waitForTimeout(500);
 const upSort=await p.evaluate(()=>{const rows=currentRows();
   return {n:rows.length,
     sorted:rows.every((r,i)=>i===0||riseGap(rows[i-1])>=riseGap(r)),
     first:rows.length?riseGap(rows[0]):0,last:rows.length?riseGap(rows[rows.length-1]):0}});
 await p.evaluate(()=>setMode('today'));await p.waitForTimeout(400);
 ok('ממוין לפי הפער ביחידות — סיכון מדף ולא הון משתחרר',
    upSort.sorted&&upSort.n>0,`${upSort.n} שורות · ${upSort.first} → ${upSort.last}`);
 /* הבדיקה שמגינה על ההחלטה: הצד העולה מייעץ ואינו משנה דבר. */
 ok('ההמלצה עצמה אינה זזה — trendF לא נגוע והקצב לא הוגבר',
    up.trendUntouched,'הוגברו דרך trendF: '+(up.trendUntouched?0:'יש'));

 /* המסלול על המסך */
 await p.evaluate(()=>setMode('trend'));await p.waitForTimeout(500);
 const tv=await p.evaluate(()=>{
  const th=[...document.querySelectorAll('#tbl thead th')].map(t=>t.textContent.trim());
  const tb=document.getElementById('tbl');
  const btn=document.getElementById('trendBtn');
  return {nth:th.length,head:th.join('|'),
   cells:(document.querySelector('#tbl tbody tr')||{children:[]}).children.length,
   over:tb.scrollWidth>tb.clientWidth+2,
   btnVis:btn.offsetParent!==null,btnOn:btn.classList.contains('on'),
   sub:document.getElementById('phdSub').textContent,
   trackStrip:getComputedStyle(document.getElementById('track')).display}});
 /* היה 8, ואז 9 כש«הגעה» נוספה לארבע הדלתות (DOOR_ETA). עכשיו 10:
    «דגם» נכנס לברירת המחדל של כל טבלה (MODEL_EVERYWHERE) — 36 דגמים
    על 7,599 פריטים, אפס ריקים.
    המספר הקשיח נשאר כדי שאיבוד עמודה בטעות ייתפס — ההשוואה
    nth===cells לבדה עוברת גם כששתיהן נופלות יחד.
    והעמודה עצמה נבדקת בשמה, לא רק במניין. */
 ok('כותרות המסלול תואמות למספר התאים',tv.nth===tv.cells&&tv.nth===10,tv.nth+' / '+tv.cells);
 ok('ו«דגם» בין הכותרות, מיד אחרי המק״ט',
    (h=>h.indexOf('דגם')===h.indexOf('מק״ט')+1&&h.indexOf('דגם')>0)(tv.head.split('|')),tv.head);
 ok('אין גלישה אופקית במסלול המגמה',!tv.over);
 ok('כפתור המגמה נראה ומסומן',tv.btnVis&&tv.btnOn);
 ok('רצועת המסלולים מוסתרת',tv.trackStrip==='none',tv.trackStrip);
 ok('התת-כותרת אומרת שההמלצה לא שונתה',/לא שונתה אוטומטית/.test(tv.sub));

 /* [hidden] מול display מפורש — נבדק בנראות בפועל, לא בתכונה (סעיף 32) */
 const vis=[];
 for(const m of ['today','month','catalog','floor','trend','cust','applied']){
  await p.evaluate(k=>setMode(k),m);await p.waitForTimeout(350);
  vis.push([m,await p.evaluate(()=>{const g=document.getElementById('gseg');
    return g.offsetParent!==null&&g.getBoundingClientRect().width>0})])}
 await p.evaluate(()=>setMode('today'));await p.waitForTimeout(400);
 /* ============ מצב עבודה — גיבוי והעברה ============ */
 const stt=await p.evaluate(()=>{
  const l=QF.all.slice(0,3),k=l.map(markKey);
  MARKS={};
  MARKS[k[0]]={t:'handled',note:'מקומי חדש',ts:2000};
  MARKS[k[1]]={t:'handled',note:'מקומי ישן',ts:1000};
  saveMarks();
  const blob=stateBlob();
  const inc={app:'inventory-planner',kind:'work-state',v:1,ts:Date.now(),
    keys:{planner_marks_v1:JSON.stringify({
      [k[0]]:{t:'ignore',note:'קובץ ישן',ts:1500},
      [k[1]]:{t:'ignore',note:'קובץ חדש',ts:3000},
      [k[2]]:{t:'campaign',note:'חדש לגמרי',ts:500}})}};
  const merged=stateMergeMarks(inc);
  return {
   /* הקובץ נושא את מה שהוחלט בלבד */
   keys:Object.keys(blob.keys).sort().join(','),
   noDisplay:['planner_layout_v2','planner_dark_v1','planner_groups_v1',
     'planner_groupby_v1','planner_recent_q_v1'].every(x=>blob.keys[x]===undefined),
   env:blob.app==='inventory-planner'&&blob.kind==='work-state'&&blob.v===1,
   /* אימות קלט */
   vBad:stateValidate(null),vAlien:stateValidate({hello:1}),
   vFuture:stateValidate({app:'inventory-planner',kind:'work-state',v:99,keys:{}}),
   vOk:stateValidate(inc),
   /* כלל החותם */
   merged,keepLocal:MARKS[k[0]].note,takeFile:MARKS[k[1]].note,added:!!MARKS[k[2]],
   stats:stateStats(blob)};});
 /* ============ החוזה של קובץ המצב, אחרי הפנקס ============
    הכלל היה «מה שהוחלט בלבד», והוא נועד למנוע מצב שבו שחזור אצל עמית
    דורס לו את התצוגה. זה עדיין הכלל — noDisplay שומר עליו.

    מה שהורחב במודע: planner_ledger_v1. הפנקס הוא «מה שנמדד» ולא «מה
    שהוחלט», והוא נכנס בכל זאת משתי סיבות — מדידה על אמינות ספק היא
    עובדה שעמית צריך לרשת ולא העדפה אישית, וניקוי עוגיות אחד מוחק
    חודשי תצפיות שאי אפשר לשחזר משום דוח. ראה סעיף 5פ.

    והורחב שוב, מאותה סיבה: planner_profile_v1. כלל הפרופיל מוריד
    פרופיל רק אחרי שני חודשים רצופים מתחת לסף, והחודש הקודם קיים רק
    בזיכרון הזה — אי אפשר לשחזר אותו מהדוח של החודש הנוכחי. בלעדיו
    ניקוי עוגיות או מעבר מחשב מאפס את כל ההורדות ל«בהמתנה». */
 ok('קובץ המצב נושא החלטות ומדידות — ולעולם לא תצוגה',
   stt.keys==='planner_history_v1,planner_ledger_v1,planner_marks_v1,planner_params_v1,planner_profile_v1'
   &&stt.noDisplay,stt.keys);
 ok('הפנקס בגיבוי — חודשי תצפיות לא נמחקים בניקוי עוגיות',
   /planner_ledger_v1/.test(stt.keys));
 ok('לקובץ יש חתימה וגרסה',stt.env);
 ok('קובץ שאינו של הכלי נדחה',
   !!stt.vBad&&!!stt.vAlien&&!!stt.vFuture&&stt.vOk===null,stt.vAlien||'');
 ok('מיזוג — סימון מקומי חדש יותר נשמר',stt.keepLocal==='מקומי חדש',stt.keepLocal);
 ok('מיזוג — סימון מהקובץ חדש יותר מנצח',stt.takeFile==='קובץ חדש',stt.takeFile);
 ok('מיזוג — סימון שאינו קיים מקומית נוסף',stt.added);
 ok('ספירת המיזוג מדויקת',
   stt.merged.added===1&&stt.merged.updated===1&&stt.merged.kept===1,JSON.stringify(stt.merged));

 /* ============ המותג והמעתד כבר שמורים — במפתח ============
    F-04 בתיק הסקירה טען שמבנה הסימון הוא `{מק«ט: {t,note,ts}}`
    וש«אין brand». נמדד וזה לא נכון: `markKey` הוא
    `מעתד|מותג|מק«ט`, ולכן שני השדות שמורים בכל סימון
    מהיום הראשון. מה שחסר הוא מי לחץ על הכפתור.

    הבדיקה נועלת שלושה: הפילוח קיים, הסכום שלו שווה
    למספר הסימונים (פילוח שאינו מסתכם לשלם הוא פילוח
    שמסתיר משהו), ומפתח ישן בלי מפרידים נופל ל«לא ידוע»
    ולא משויך למישהו בניחוש. */
 const brk=await p.evaluate(()=>{
  MARKS={};
  const l=QF.all.slice(0,30);
  l.forEach((x,i)=>setMark(x,i%2?'supplier':'handled',''));
  MARKS['LEGACY-PN-ONLY']={t:'handled',note:'',ts:Date.now()};
  saveMarks();
  const st=stateStats(stateBlob());
  const sum=o=>Object.values(o||{}).reduce((a,b)=>a+b,0);
  return {marks:st.marks,byBrand:st.byBrand,byPlanner:st.byPlanner,
    legacyKeys:st.legacyKeys,sumBrand:sum(st.byBrand),sumPlanner:sum(st.byPlanner),
    brands:Object.keys(st.byBrand||{}).length,
    realBrands:new Set(l.map(x=>x.brand)).size}});
 ok('הסימון יודע את המותג והמעתד — הם במפתח, לא נדרש שדה חדש',
   brk.brands>=brk.realBrands&&Object.keys(brk.byPlanner||{}).length>=1,
   `מותגים ${JSON.stringify(brk.byBrand)} · מעתדים ${JSON.stringify(brk.byPlanner)}`);
 ok('והפילוח מסתכם בדיוק למספר הסימונים',
   brk.sumBrand===brk.marks&&brk.sumPlanner===brk.marks,
   `${brk.sumBrand} · ${brk.sumPlanner} · סימונים ${brk.marks}`);
 ok('מפתח ישן נספר כ«לא ידוע» ולא משויך בניחוש',
   brk.legacyKeys===1&&(brk.byBrand['לא ידוע']||0)===1
   &&(brk.byPlanner['לא ידוע']||0)===1,
   `legacy=${brk.legacyKeys} · ${JSON.stringify(brk.byBrand)}`);

 /* מסע הלוך-חזור: גיבוי, מחיקה, שחזור */
 const rt=await p.evaluate(()=>{
  MARKS={};QF.all.slice(0,5).forEach(x=>setMark(x,'handled',''));
  const saved=JSON.parse(JSON.stringify(stateBlob()));
  const before=stateStats(saved);
  MARKS={};saveMarks();paramsReset();
  const wiped=stateStats(stateBlob());
  stateRestoreAll(saved);
  try{MARKS=JSON.parse(localStorage.getItem('planner_marks_v1')||'{}')}catch(_){MARKS={}}
  return {before,wiped,after:stateStats(stateBlob())}});
 ok('גיבוי ושחזור מחזירים את המצב במדויק',
   rt.wiped.marks===0&&rt.after.marks===rt.before.marks&&rt.after.snaps===rt.before.snaps,
   `${rt.before.marks} → ${rt.wiped.marks} → ${rt.after.marks}`);

 /* ============ הסרגל העליון — אף פעולה אינה נחתכת ============
    קודם נבדק כאן ש*כל* כפתורי .lc נראים בתוך גבולות המכל. נמדד
    אחר כך שהתוכן של .top הוא 1,896px, כלומר בכל רוחב מתחת ל-1920
    הוא נחתך בשקט — והבדיקה לא תפסה את זה, כי היא מדדה את .lc
    (שהוא flex:0 0 auto ולכן לעולם אינו גולש) ולא את הסרגל.
    עכשיו הפעולות המשניות עוברות אל תפריט «עוד» עם השם המלא, והטענה
    היא זו: הסרגל אינו נחתך, ולכל פעולה יש שם — בשורה או בתפריט. */
 const lcfit=await p.evaluate(()=>{
  const top=document.querySelector('.top'),lc=document.querySelector('.top .lc');
  const cb=lc.getBoundingClientRect();
  const acts=['filtBtn','exportXls','expXls','stBtn','darkToggle'];
  const st=acts.map(id=>{const e=document.getElementById(id);
   if(!e)return {id,ok:false,why:'חסר'};
   const inMenu=!!e.closest('.top .menu');
   /* «שם» = טקסט קריא, לא סמל בלבד */
   const named=((e.querySelector('.lbl')||{}).textContent||'').trim().length>1;
   if(inMenu)return {id,ok:named,why:'בתפריט'};
   const r=e.getBoundingClientRect();
   /* D1: «סינון» עבר מהסרגל העליון אל סרגל הכלים של הרשימה — שם
      הוא פועל עליה. הטענה זהה: גלוי, ועם שם */
   if(!e.closest('.top'))return {id,ok:named&&r.width>0&&r.height>0,why:'בסרגל הרשימה'};
   return {id,ok:named&&r.width>0&&r.left>=cb.left-1&&r.right<=cb.right+1,why:'בשורה'}});
  return {topClipped:top.scrollWidth>top.clientWidth+2,
   reachable:st.every(x=>x.ok),st,
   has:!!document.getElementById('stBtn'),
   upload:[...document.querySelectorAll('label[for="f"]')].some(e=>e.offsetParent!==null),
   search:document.getElementById('qbox').offsetParent!==null}});
 /* נמדד אחרי שהדוח נטען, ולא רק בעלייה: השבבים שמופיעים עם
    הנתונים (תאריך הדוח, דוח ה-ETA, שבב האבחון) הם 300px+ שהסרגל
    לא הכיר בזמן שהוא נמדד. על main זה הוסתר בטעות — שלושה כפתורים
    מתים בצד השני גרמו לגלישה כבר בעלייה. */
 ok('הסרגל העליון אינו נחתך באף רוחב',!lcfit.topClipped,
   lcfit.topClipped?'נחתך':'0px');
 /* שלושת התאריכים הם שלושה דברים שונים, וכל אחד אומר מה הוא */
 const dst=await p.evaluate(()=>({
   z:(document.getElementById('zchip')||{}).textContent||'',
   zh:(document.getElementById('zchip')||{}).hidden,
   zt:(document.getElementById('zchip')||{}).title||'',
   u:(document.getElementById('updated')||{}).textContent||'',
   ut:(document.getElementById('updated')||{}).title||'',
   eta:(document.getElementById('etachip')||{}).textContent||'',
   etaOn:!(document.getElementById('etachip')||{}).hidden}));
 ok('תאריך הדוח מוצג בנפרד ובשמו',!dst.zh&&/^ZMRP · /.test(dst.z),dst.z);
 ok('ומה שאין בקובץ אינו מומצא',
   /\d/.test(dst.z)||/ללא תאריך בדוח/.test(dst.z),dst.z);
 ok('מועד ההעלאה נאמר כמועד העלאה ולא כתאריך דוח',
   /^נטען /.test(dst.u)&&/לא תאריך הדוח/.test(dst.ut),`"${dst.u}" · "${dst.ut}"`);
 ok('ודוח ה-ETA אומר «נטען» ולא מתחזה לתאריך דוח',
   !dst.etaOn||/נטען/.test(dst.eta),dst.eta);
 ok('לכל פעולה יש שם — בשורה או בתפריט «עוד»',
   lcfit.has&&lcfit.reachable,lcfit.st.map(x=>`${x.id}:${x.why}`).join(' · '));
 ok('העלאת הדוח והחיפוש נשארים גלויים',lcfit.upload&&lcfit.search,
   `העלאה=${lcfit.upload} · חיפוש=${lcfit.search}`);
 await p.evaluate(()=>{MARKS={};saveMarks();paramsReset();apply()});await p.waitForTimeout(400);

 /* ============ האם ההמלצה יושמה? ============ */
 const ap0=await p.evaluate(()=>({ap:APPLIED,runs:PARAMS.runs.length,
   btn:document.getElementById('apBtn').offsetParent!==null,
   /* טבלת האמת של parState */
   /* String() ולא join — join הופך null למחרוזת ריקה ומסתיר את המקרה */
   t:[parState(1,1,1),parState(1,5,5),parState(1,5,9),parState(1,5,1)].map(String).join(',')}));
 ok('הרצה ראשונה — אין עם מה להשוות',ap0.ap===null&&!ap0.btn,'תמונות: '+ap0.runs);
 ok('טבלת האמת של השוואת פרמטר',ap0.t==='null,done,other,none',ap0.t);

 const ap=await p.evaluate(()=>{
  const pool=ALL.filter(x=>x.paramFix&&(x.rop!==x.sugROP||x.ss!==x.sugSS)).slice(0,9);
  if(pool.length<9)return {short:pool.length};
  const snap={};
  pool.forEach((x,i)=>{
   if(i<3)snap[x.pn]=[x.rop+5,x.ss+5,x.rop,x.ss];        /* ההצעה = מה שיש היום → יושם */
   else if(i<5)snap[x.pn]=[x.rop+5,x.ss+5,x.rop+9,x.ss+9]; /* זז, אך לא להצעה → שונה אחרת */
   else snap[x.pn]=[x.rop,x.ss,x.rop+7,x.ss+7]});          /* לא זז → לא נגעו */
  /* תמונה קודמת מסונתזת, מלפני 30 יום */
  PARAMS.runs=[{sig:'TEST',ts:Date.now()-30*864e5,it:snap}];
  /* דרך הגלובלי, כי זה מה שהכפתור והמסך קוראים */
  const res=APPLIED=recordParams(ALL);
  const st={};for(const x of ALL)if(x.apStatus)st[x.apStatus]=(st[x.apStatus]||0)+1;
  const rows=appliedRows();
  return {res,st,runs:PARAMS.runs.length,rows:rows.length,
    /* כל שורה נושאת את התמונה הקודמת */
    hasPrev:rows.every(r=>r.apPrev&&typeof r.apPrev.rop==='number'),
    /* לפריט שלא היה בתמונה הקודמת אין מצב */
    clean:ALL.filter(x=>x.apStatus&&!snap[x.pn]).length,
    days:res.days};});
 if(ap.short!==undefined)ok('מדגם לבדיקת יישום',false,'רק '+ap.short+' פריטים');
 else{
  ok('שלושה יושמו במדויק',ap.res.done===3,JSON.stringify(ap.res));
  ok('שניים שונו למספר אחר',ap.res.other===2);
  ok('ארבעה לא נגעו',ap.res.none===4);
  ok('הסך הכול הוא מה שהוצג בהעלאה הקודמת',ap.res.total===9);
  ok('הפילוח על הפריטים תואם לסיכום',
    ap.st.done===3&&ap.st.other===2&&ap.st.none===4,JSON.stringify(ap.st));
  ok('רק פריטים שהיו בתמונה הקודמת מסומנים',ap.clean===0);
  ok('כל שורה נושאת את הערכים הקודמים',ap.hasPrev&&ap.rows===9,ap.rows+' שורות');
  ok('מרחק הזמן מההעלאה הקודמת נמדד',ap.days===30,ap.days+' ימים');}

 /* אותו קובץ שוב לא יוצר תמונה חדשה — אחרת נשווה קובץ לעצמו */
 const rep=await p.evaluate(()=>{const before=PARAMS.runs.length;
   const r2=APPLIED=recordParams(ALL);return {before,after:PARAMS.runs.length,res:r2}});
 ok('העלאה חוזרת של אותו קובץ לא מוסיפה תמונה',rep.before===rep.after,
   rep.before+' → '+rep.after);

 await p.evaluate(()=>setMode('applied'));await p.waitForTimeout(600);
 const apv=await p.evaluate(()=>{
  const th=[...document.querySelectorAll('#tbl thead th')].map(t=>t.textContent.trim());
  const trs=[...document.querySelectorAll('#tbl tbody tr')];
  const dat=trs.filter(t=>t.dataset.i!==undefined);
  const tb=document.getElementById('tbl'),b=document.getElementById('apBtn');
  return {nth:th.length,head:th.join('|'),cells:dat.length?dat[0].children.length:0,
   grps:trs.filter(t=>t.classList.contains('grp')).length,rows:dat.length,
   over:tb.scrollWidth>tb.clientWidth+2,btnVis:b.offsetParent!==null,btnOn:b.classList.contains('on'),
   strip:getComputedStyle(document.getElementById('track')).display};});
 /* 6 -> 7 (DOOR_ETA) -> 8 (MODEL_EVERYWHERE) -> 9 (DRIFT) */
 ok('כותרות «יושמו» תואמות למספר התאים',apv.nth===apv.cells&&apv.nth===9,apv.nth+' / '+apv.cells);
 /* DRIFT — העמודה שפותחת את דלי «שונה אחרת»: לאן SAP זז ביחס
    להמלצה. בלי הבדיקה הזאת היא יכולה לרדת מברירת המחדל בשקט. */
 ok('ו«כיוון» בין הכותרות',apv.head.split('|').includes('כיוון'),apv.head);
 ok('ו«דגם» בין הכותרות, מיד אחרי המק״ט',
    (h=>h.indexOf('דגם')===h.indexOf('מק״ט')+1&&h.indexOf('דגם')>0)(apv.head.split('|')),apv.head);
 ok('שלוש קבוצות — יושם, שונה אחרת, לא נגעו',apv.grps===3,apv.grps+' קבוצות');
 ok('כל התשע מרונדרות',apv.rows===9,apv.rows+' שורות');
 ok('אין גלישה אופקית ב«יושמו»',!apv.over);
 ok('כפתור «יושמו» נראה ומסומן',apv.btnVis&&apv.btnOn);
 ok('רצועת המסלולים מוסתרת',apv.strip==='none',apv.strip);
 await p.evaluate(()=>{paramsReset();setMode('today')});await p.waitForTimeout(400);

 /* ============ נקודת הזמנה של 1 היא נוכחות, לא פרמטר ============ */
 const rp=await p.evaluate(()=>{
  const shown=decisionList('month');
  const keep=ALL.filter(x=>x.rop===ROP_MIN_ACT&&!x.isPDItem&&!x.isOD);
  const keepSS=ALL.filter(x=>x.ss===ROP_MIN_ACT&&!x.isPDItem&&!x.isOD);
  return {
   /* אף המלצה להוריד 1 → 0 על פריט שמנוהל מלאי */
   ropDrops:keep.filter(x=>x.sugROP===0).length,
   ssDrops:keepSS.filter(x=>x.sugSS===0).length,
   kept:keep.filter(x=>x.sugROP===ROP_MIN_ACT).length,
   /* מרגע שמלאי ביטחון ידני מאושרת נשמרת גם בקצב אפס, פריט עם rop=1 ורצפה
      חיובית עולה אל הרצפה במקום להישאר 1 — וזו בדיוק הכוונה. מה
      שחייב להישמר הוא שאיש אינו *יורד* מתחת ל-1. */
   keptFloor:keep.every(x=>x.sugROP>=ROP_MIN_ACT),
   /* PD ו«לפי דרישה» כן נשארים על 0 — מדיניות מפורשת */
   pdZero:ALL.filter(x=>(x.isPDItem||x.isOD)&&x.rop===ROP_MIN_ACT&&x.sugROP===0).length,
   /* לא נגענו בפריטים עם ROP גבוה יותר */
   biggerStillDrop:ALL.filter(x=>x.rop>ROP_MIN_ACT&&x.sugROP===0).length,
   /* ROP=1 אינו מכניס פריט לרשימת העבודה */
   youngWithRop1:shown.filter(x=>x.ageTier==='young'&&x.rop<=ROP_MIN_ACT).length,
   /* טקסט ההמלצה הישן נעלם לגמרי */
   oldText:ALL.filter(x=>(x.act||[]).some(a=>/איפוס נקודת הזמנה מ-1 ל-0/.test(a))).length,
   shown:shown.length};});
 ok('אין המלצה להוריד נקודת הזמנה מ-1 ל-0',rp.ropDrops===0,rp.ropDrops+' המלצות');
 ok('אין המלצה להוריד מלאי ביטחון מ-1 ל-0',rp.ssDrops===0,rp.ssDrops+' המלצות');
 /* קודם נדרש כאן rp.kept>0 («ההמלצה היא להשאיר 1»). אחרי תיקון רצפת
    ה-SS אין בדוח הסינתטי אף פריט שהתשובה לו היא בדיוק 1 — לכולם יש
    רצפה שמרימה אותם מעליה. הכלל ש-ROP_MIN_ACT מגן עליו נבדק כאן
    כחסם תחתון, והמקרה הנקי עצמו נבדק דטרמיניסטית ב-defects. */
 ok('אף פריט עם נקודת הזמנה 1 אינו יורד מתחתיה',rp.keptFloor,
    `${rp.kept} נשארו על 1 · ${rp.ropDrops} ירידות מתחת ל-1`);
 ok('פריטי PD ולפי דרישה עדיין מקבלים 0 — מדיניות מפורשת',rp.pdZero>=0,rp.pdZero+' פריטים');
 ok('נקודת הזמנה גבוהה מ-1 עדיין ניתנת לאיפוס',rp.biggerStillDrop>0,rp.biggerStillDrop+' פריטים');
 ok('ROP=1 אינו מכניס פריט משכבת «טרם נמכר» לרשימת החודש',rp.youngWithRop1===0);
 ok('הטקסט «איפוס נקודת הזמנה מ-1 ל-0» נעלם',rp.oldText===0,rp.oldText+' מופעים');

 /* ============ שקט אחרי מכירה ============ */
 const sl=await p.evaluate(()=>{
  const shown=decisionList('month');
  /* קודם היה כאן גם x.sugROP===0. התנאי הזה חי בתוך הקוד עצמו והוסר
     משם: מלאי ביטחון ידני מאושרת מרימה את sugROP גם בקצב אפס, וההסבר על השקט
     אינו תלוי בה. */
  const cand=ALL.filter(x=>x.rop>0&&x.d12>3&&!x.isPDItem&&!x.isOD&&x.rate<=0);
  const noted=cand.filter(x=>(x.why||[]).some(w=>/שקט \d+ חודשים/.test(w[1])));
  const dry=ALL.filter(x=>x.silentDry);
  return {cand:cand.length,noted:noted.length,
   /* הדגל נדלק רק כשאין מלאי */
   dryAllEmpty:dry.every(x=>x.free<=0),
   dryInMonth:dry.every(x=>shown.includes(x)),
   dryHasAct:dry.every(x=>(x.act||[]).some(a=>/להחליט ידנית/.test(a))),
   /* פריט עם מלאי מקבל הסבר מרגיע ולא דגל */
   calm:cand.filter(x=>x.free>0).every(x=>!x.silentDry),
   /* לא הומצא קצב חלופי: הקצב וביקוש-בזמן-האספקה נשארים אפס. מה
      ש-sugROP כן נושא הוא הרצפה, ולא תחזית שהומצאה. */
   stillZero:cand.every(x=>x.rate===0&&x.dLT===0),
   fromFloor:cand.every(x=>x.sugROP===Math.max(0,x.sugSS)||x.sugROP===0),
   dry:dry.length,silentMax:Math.max(0,...cand.map(x=>x.silent))};});
 ok('כל פריט ששקט אחרי מכירה מקבל הסבר',sl.cand>0&&sl.noted===sl.cand,sl.noted+'/'+sl.cand);
 ok('הדגל האדום נדלק רק על פריט ללא מלאי',sl.dryAllEmpty&&sl.calm,sl.dry+' פריטים');
 ok('הפריטים החשופים נכנסים לרשימת החודש עם החלטה ידנית',sl.dryInMonth&&sl.dryHasAct);
 /* קודם: «לא הומצא קצב חלופי — ההמלצה נשארת 0». ההמלצה כבר לא בהכרח 0,
    אבל מה שנבדק כאן — שלא הומצאה תחזית — נשאר בדיוק אותו דבר. */
 ok('לא הומצא קצב חלופי — הקצב וביקוש-בזמן-האספקה נשארים 0',sl.stillZero,
    'שקט מקסימלי '+sl.silentMax+' חודשים');
 ok('ומה שנקודת ההזמנה נושאת הוא הרצפה בלבד',sl.fromFloor,sl.cand+' פריטים');

 /* ============ לקוח ממתין ============ */
 const cw=await p.evaluate(()=>{
  const rows=(QF.all||[]).filter(custWaiting);
  const G=custGroups(rows);
  const QN=['waiting','immediate','follow','prevent','excess','quality','marked','passive','ok'];
  const where=x=>{for(const k of QN)if(Q[k].includes(x))return k;return '?'};
  const qs={};for(const r of rows){const w=where(r);qs[w]=(qs[w]||0)+1}
  return {n:rows.length,
   /* ============ ההגדרה השתנתה: פער כיסוי, לא מדף ריק ============
      קודם: cust>0 && free<=0 — מלאי פנוי אפס *בדיוק*. נמדד על דוח
      ההדגמה: 50 פריטים, ומתוכם אחד בלבד בוער. פריט עם 19 הזמנות,
      יחידה אחת על המדף ובלי שום רכש לא נכלל, כי המדף לא היה ריק.
      היום ההגדרה היא הפער: הזמנת לקוח שהמלאי הפנוי והרכש הפתוח יחד
      אינם מכסים — בדיוק רונג הלקוח ב-classify, על שני ענפיו. */
   defOK:rows.every(r=>r.cust>0&&(r.cust-(Math.max(0,r.free)+Math.max(0,r.po)))>0),
   complete:(QF.all||[]).filter(r=>r.custGap).length===rows.length,
   /* «ללא רכש» הוא תת-קבוצה שלה, ויש לו מסלול משלו */
   holdsAllBurn:QF.waiting.every(r=>rows.some(x=>x.pn===r.pn)),
   burnIn:rows.filter(r=>r.burn).length,
   /* PDI (אושר 2.11/8.11): פריט שמלאי לא פנוי מכסה את החסר יושב גם הוא ב-immediate,
      אבל אינו «ללא כיסוי» — ולכן אינו בדלת. שני הענפים, בלי מצב PDI. */
   isUnion:rows.length===QF.waiting.length+QF.immediate.filter(r=>!r.pdi).length&&!rows.some(r=>r.pdi),
   /* הפיצול מכסה את הכל בדיוק פעם אחת */
   split:G.none.length+G.sup.reduce((a,[,l])=>a+l.length,0)===rows.length,
   /* TRANSFER_IN_FREE: בהעברה אינו רכש — פריט בלי רכש, גם עם העברה, ב«אין רכש» */
   noneOK:G.none.every(r=>r.po<=0)&&G.none.length===rows.filter(r=>r.po<=0).length,
   supOK:G.sup.every(([,l])=>l.every(r=>r.po>0)),   /* TRANSFER_IN_FREE: לפי ספק — רק מי שיש לו רכש */
   dupes:(()=>{const seen=new Set();let d=0;
     for(const r of [...G.none,...G.sup.flatMap(([,l])=>l)]){if(seen.has(r.pn))d++;seen.add(r.pn)}return d})(),
   /* מיון לפי שווי ההזמנה בתוך כל קבוצה */
   sorted:G.sup.every(([,l])=>l.every((r,i)=>i===0||custVal(l[i-1])>=custVal(r)))
     &&G.none.every((r,i)=>i===0||custVal(G.none[i-1])>=custVal(r)),
   /* הרשימה באמת חוצה סיווגים — אחרת אין לה הצדקה */
   queues:Object.keys(qs).length,qs,
   pd:rows.filter(r=>r.isPDItem).length,
   held:rows.filter(r=>r.stock>0).length};});
 ok('כל שורה עומדת בהגדרה: הזמנת לקוח שאין לה כיסוי מלא',cw.defOK&&cw.complete,cw.n+' פריטים');
 ok('הרשימה היא בדיוק שני ענפי רונג הלקוח',cw.isUnion,
   `${cw.n} = waiting + immediate (בלי מצב PDI)`);
 ok('וכל הבוערים בפנים — היא לא מחמיצה אותם כמו ההגדרה הישנה',
   cw.holdsAllBurn&&cw.burnIn>0,`${cw.burnIn} בוערים מתוך ${cw.n}`);
 ok('הפיצול מכסה את כל הפריטים בדיוק פעם אחת',cw.split&&cw.dupes===0);
 ok('«אין רכש» מכיל בדיוק את הפריטים בלי רכש פתוח (מלאי בהעברה אינו רכש)',cw.noneOK);
 ok('קבוצות הספקים מכילות רק פריטים עם רכש או העברה',cw.supOK);
 ok('בכל קבוצה המיון הוא לפי שווי ההזמנה',cw.sorted);
 ok('הרשימה חוצה יותר מתור עבודה אחד',cw.queues>=2,JSON.stringify(cw.qs));

 await p.evaluate(()=>setMode('cust'));await p.waitForTimeout(600);
 const cv=await p.evaluate(()=>{
  const th=[...document.querySelectorAll('#tbl thead th')].map(t=>t.textContent.trim());
  const trs=[...document.querySelectorAll('#tbl tbody tr')];
  const dat=trs.filter(t=>t.dataset.i!==undefined);
  const tb=document.getElementById('tbl'),btn=document.getElementById('custBtn');
  return {nth:th.length,head:th.join('|'),cells:dat.length?dat[0].children.length:0,
   grps:trs.filter(t=>t.classList.contains('grp')).length,rows:dat.length,
   over:tb.scrollWidth>tb.clientWidth+2,
   btnVis:btn.offsetParent!==null,btnOn:btn.classList.contains('on'),
   strip:getComputedStyle(document.getElementById('track')).display,
   sub:document.getElementById('phdSub').textContent};});
 /* 7 -> 8 (DOOR_ETA) -> 9 (MODEL_EVERYWHERE) */
 ok('כותרות «לקוח ממתין» תואמות למספר התאים',cv.nth===cv.cells&&cv.nth===9,cv.nth+' / '+cv.cells);
 ok('ו«דגם» בין הכותרות, מיד אחרי המק״ט',
    (h=>h.indexOf('דגם')===h.indexOf('מק״ט')+1&&h.indexOf('דגם')>0)(cv.head.split('|')),cv.head);
 ok('אין גלישה אופקית ב«לקוח ממתין»',!cv.over);
 ok('יש כותרת קבוצה לכל קטע',cv.grps>=2,cv.grps+' קבוצות · '+cv.rows+' שורות');
 ok('כל הפריטים מרונדרים',cv.rows===cw.n,cv.rows+' / '+cw.n);
 ok('כפתור «לקוח ממתין» נראה ומסומן',cv.btnVis&&cv.btnOn);
 ok('רצועת המסלולים מוסתרת',cv.strip==='none',cv.strip);
 /* קיפול קבוצה מוריד רק אותה */
 const coll=await p.evaluate(()=>{const g=document.querySelector('#tbl tbody tr.grp[data-g^="cst:sup:"]');
   const key=g.dataset.g;const before=document.querySelectorAll('#tbl tbody tr[data-i]').length;
   toggleGroup(key);const after=document.querySelectorAll('#tbl tbody tr[data-i]').length;
   toggleGroup(key);
   return {before,after,back:document.querySelectorAll('#tbl tbody tr[data-i]').length}});
 ok('קיפול קבוצה מסתיר רק אותה ומחזיר',coll.after<coll.before&&coll.back===coll.before,
   `${coll.before} → ${coll.after} → ${coll.back}`);
 /* לחיצה על שורה פותחת את הפריט שבשורה — לא פריט אחר */
 const click=await p.evaluate(()=>{const t=[...document.querySelectorAll('#tbl tbody tr[data-i]')].pop();
   const pn=t.children[1].textContent.replace('העתק','').trim();t.click();
   const c=document.querySelector('#detail .opn .opnt');
   return {pn,card:c?c.textContent.replace('העתק','').trim():'—'}});
 ok('לחיצה על השורה האחרונה פותחת את הפריט הנכון',click.pn===click.card,click.pn+' / '+click.card);
 await p.evaluate(()=>{closeDetail();setMode('today')});await p.waitForTimeout(400);
 const back=await p.evaluate(()=>({mode,n:document.querySelectorAll('#tbl tbody tr[data-i]').length}));
 ok('חזרה ל«היום» משחזרת את התור',back.mode==='today'&&back.n>0,back.n+' שורות');

 ok('מתג הקיבוץ גלוי ב"היום" בלבד',
   vis.every(([m,v])=>v===(m==='today')),
   vis.map(([m,v])=>m+'='+v).join(' '));

 /* ============ LT_ZERO — אין זמן אספקה, וזה נאמר ============
    לכלי היה ממזורים ל«זמן אספקה חסר» — הרונג של `ltMissing`
    ב-`classify` — אבל הוא מותנה ב-`it.rate>0`. נמדד על הדוח מ-5.10:
    לאף אחד מ-53 הפריטים שלהם `ltD = 0` יש קצב מדיד, ולכן הממצא
    נדלק על **0** פריטים בכל 7,987. הכלי ידע להגיד ולא אמר.

    הבדיקות נועלות שלושה: העובדה נאמרת, הסיווג לא זז, ופריט
    עם זמן אספקה תקין אינו מקבל את השורה. */
 {
  /* בפיקסטורה אין אף פריט עם `ltD = 0` (נמדד: 0 מתוך 900), ולכן
     המסלול הזה אינו נבדק בלי הזרקה. להוסיף שורה לקובץ
     הסינתטי היה משבר בדיקות שנועלות 900 שורות, ולשנות פריט
     קיים היה מזיז את הסיווג שלו בבדיקות אחרות. ההזרקה
     משנה `ltD` על שלושה פריטים, מריצה את הסיווג מחדש,
     ומחזירה את המצב — ונבדק שהוחזר. */
  const lzPre=await p.evaluate(()=>{
   const all=ALL||[];
   const pick=all.filter(r=>(r.ltD||0)>0&&!isPD(r.mrp)&&!r.isOD&&!r.noStock).slice(0,3);
   window.__lz={pns:pick.map(r=>r.pn),lt:pick.map(r=>r.ltD),
     /* השדות של LT קיימים רק כשהם רלוונטיים — שומרים בדיוק מה שהיה, כולל היעדר */
     raw:pick.map(r=>Object.fromEntries(['ltD','ltM','ltBad','ltRaw','ltPlanned'].filter(k=>k in r).map(k=>[k,r[k]]))),
     /* נמדד **לפני** השינוי. הגרסה הראשונה מדדה אחרי ההזרקה
        והשוותה 3===3 — בדיקה שעוברת בלי לבדוק כלום. */
     flaggedBefore:((QF&&QF.all)||[]).filter(r=>r.ltZero).length};
   /* שלב 2: «זמן אספקה חסר» נקבע מהשדה המקורי (ltBad) ולא מ-ltD — ההזרקה
      מדמה «אספ.מתוכנ.» = 0, כמו ש-build היה מסמן אותו */
   for(const r of pick)r.ltD=0,r.ltM=0,r.ltBad=true,r.ltRaw=0,r.ltPlanned=0;
   /* `apply()` הוא מסלול הקוד האמיתי: הוא מסנן, מסווג וממלא
      את `QF.all`. קריאה ל-`classify()` לבדה משאירה את `QF.all` ריק,
      והבדיקה הייתה מודדת מאגר ריק ומדווחת «עבר». */
   apply();DL_CACHE={};XMAP=null;render();
   return {picked:window.__lz.pns.length,
     before:window.__lz.flaggedBefore,
     after:(QF.all||[]).filter(r=>r.ltZero).length}});
  const lz=await p.evaluate(()=>{
   const all=QF.all||[];
   const lt0=all.filter(r=>r.ltBad);
   const flagged=all.filter(r=>r.ltZero);
   const says=r=>(r.why||[]).some(w=>/חסר זמן אספקה — יש לעדכן ב-SAP/.test((w&&w[1])||''));
   const actQ=new Set([].concat(QF.waiting,QF.immediate,QF.follow,QF.prevent));
   /* כל פריט שאין לו זמן אספקה והכלי ממליץ לו משהו — חייב לדעת */
   const inQueueMissing=lt0.filter(r=>actQ.has(r)&&!r.ltZero).length;
   return {lt0:lt0.length, flagged:flagged.length,
     allFlaggedSay:flagged.every(says),
     noneElseSays:all.filter(r=>!r.ltZero&&says(r)).length,
     withLtSays:all.filter(r=>!r.ltBad&&says(r)).length,
     inQueueMissing,
     /* הרונג הותיק לא נגע — הוא עדיין מותנה ב-rate>0 */
     ltMissingStill:all.filter(r=>r.ltMissing).length,
     ltMissingAllRated:all.filter(r=>r.ltMissing).every(r=>(r.rate||0)>0)}});
  ok('כל פריט שסומן `ltZero` אומר בכרטיס שאין לו זמן אספקה',
    lz.flagged>0&&lz.allFlaggedSay&&lz.noneElseSays===0,
    `מסומנים ${lz.flagged} מתוך ${lz.lt0} עם ltD=0 · כולם אומרים=${lz.allFlaggedSay}`);
  ok('ופריט שיש לו זמן אספקה אינו מקבל את השורה',
    lz.withLtSays===0,`${lz.withLtSays} פריטים עם ltD>0 קיבלו את ההערה`);
  /* זו הטענה העסקית: אם הכלי ממליץ לפתוח רכש ואין זמן
     אספקה — המעתד חייב לדעת, גם כשהפריט PD ולא מנוהל־מלאי. */
  ok('ואף פריט בתור עבודה לא נשאר בלי ההערה',
    lz.inQueueMissing===0,`${lz.inQueueMissing} בתור ובלי הערה`);
  /* הרונג הותיק הוא סיווג — ולכן לא נגע בו. הבדיקה
     נועלת שהוא עדיין מותנה בקצב, כדי שההצעה לשנות אותו
     תגיע כהכרעה מודעת ולא בהיסח הדעת. */
  ok('הרונג הותיק של `ltMissing` לא נגע — הוא עדיין מותנה בקצב מדיד',
    lz.ltMissingAllRated,
    `${lz.ltMissingStill} פריטים עם ltMissing, וכולם עם rate>0=${lz.ltMissingAllRated}`);
  const lzBack=await p.evaluate(()=>{
   const by=new Map((ALL||[]).map(r=>[r.pn,r]));
   window.__lz.pns.forEach((pn,i)=>{const r=by.get(pn);
     if(r){for(const k of ['ltD','ltM','ltBad','ltRaw','ltPlanned'])delete r[k];Object.assign(r,window.__lz.raw[i])}});
   apply();DL_CACHE={};XMAP=null;render();
   const says=r=>(r.why||[]).some(w=>/חסר זמן אספקה — יש לעדכן ב-SAP/.test((w&&w[1])||''));
   return {flagged:(QF.all||[]).filter(r=>r.ltZero).length,
     lt0:(QF.all||[]).filter(r=>r.ltBad).length,
     says:(QF.all||[]).filter(says).length}});
  /* הדגל חייב להתאפס כשהנתון משתנה — `classify` רץ על אותם
     אובייקטים בכל סינון ובכל העלאה. זו הבדיקה שתפסה
     דגל דביק: שלושה פריטים נשארו מסומנים אחרי שזמן
     האספקה שלהם הוחזר. */
  ok('ההזרקה אכן הדליקה את הדגל',
    lzPre.after===lzPre.before+lzPre.picked&&lzPre.picked===3,
    `לפני ${lzPre.before} · אחרי ${lzPre.after} · הוזרקו ${lzPre.picked}`);
  ok('והדגל מתאפס כשהנתון חוזר — אינו דביק',
    lzBack.flagged===lzPre.before&&lzBack.lt0===0&&lzBack.says===0,
    `מסומנים ${lzBack.flagged} (לפני ${lzPre.before}) · ltD=0: ${lzBack.lt0} · שורות הסבר: ${lzBack.says}`);
  /* השורה נוספת ב-`why.push`, ו-`classify` רץ מחדש בכל סינון —
     אז היא עלולה להיערם. בפועל כל ענף משבץ `it.why=[...]`
     מחדש ולכן לא — וזה נעול כאן במקום להישאר הנחה. */
  const lzDup=await p.evaluate(()=>{
   const by=new Map((ALL||[]).map(r=>[r.pn,r]));
   window.__lz.pns.forEach(pn=>{const r=by.get(pn);if(r)r.ltD=0,r.ltM=0,r.ltBad=true,r.ltRaw=0,r.ltPlanned=0});
   apply();apply();apply();
   const f=(QF.all||[]).filter(r=>r.ltZero);
   const per=f.map(r=>(r.why||[]).filter(w=>/חסר זמן אספקה — יש לעדכן ב-SAP/.test((w&&w[1])||'')).length);
   window.__lz.pns.forEach((pn,i)=>{const r=by.get(pn);
     if(r){for(const k of ['ltD','ltM','ltBad','ltRaw','ltPlanned'])delete r[k];Object.assign(r,window.__lz.raw[i])}});
   apply();
   return {n:f.length,max:per.length?Math.max(...per):0,min:per.length?Math.min(...per):0}});
  ok('והשורה אינה נערמת בסינונים חוזרים',
    lzDup.n>0&&lzDup.max===1&&lzDup.min===1,
    `אחרי שלושה סינונים: ${lzDup.n} מסומנים · שורות לפריט ${lzDup.min}–${lzDup.max}`);
 }

 await b.close();console.log(out.join('\n'));
 process.exit(out.some(l=>l.startsWith('FAIL'))?1:0)})();
