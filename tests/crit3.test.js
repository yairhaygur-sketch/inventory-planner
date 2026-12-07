/* ============ CRIT-3/4 — אייקונים, ניווט, סרגל פעולות, צבעים (ביקורת עיצוב 2.12, אושר) ============
   · סט אייקונים אחד (SVG, קו אחיד) במסילה ובסרגל — במקום ◱ ⚠ ⇄ ◆ ❤ ⚒ ☰ ⭳ ⇪ ☎ ✉ ◷.
   · «בקרה תקופתית» מקופלת לשורה אחת (פתוחה כשעומדים על אחת מהדלתות שלה, ובלחיצה).
   · «דלג לרשימה», aria-current למסך הפעיל, «?» פותח את קיצורי המקלדת, קלט הקובץ מחוץ ל-Tab.
   · ב-1366 לכל כפתור ייצוא יש מילה, לא רק אייקון.
   · מבטא אחד (פטרול) — בלי הצהוב; «חדש» אפור; רצועת הרכש בשפת אזור העבודה.
   תצוגה בלבד — המונים והרשימות נבדקים כזהים. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
const GLYPHS=/[◱⚠⇄◆❤⚒☰⭳⇪☎✉◷▦⚑]/;
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1366,height:768}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML+'?nobrief=1');await p.evaluate(()=>{try{localStorage.removeItem('planner_railgrp')}catch(_){}});
 await p.setInputFiles('#f',XL);
 await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});
 const GL=GLYPHS;await p.evaluate(g=>window.GLYPHS=new RegExp(g),GL.source);
 const R2=await p.evaluate(()=>{setMode('month');
  const tabs=[...document.querySelectorAll('#tabs .navtab')],vis=e=>!!(e.offsetWidth||e.offsetHeight);
  const links=[...document.querySelectorAll('#tabs .navtab, #railsub .railsub2, #railsub .railgrp')].filter(vis);
  const grp=document.getElementById('railGrpBtn');const tb=[...document.querySelectorAll('#phdExp .btn')].filter(vis);
  return {svg:tabs.every(t=>t.querySelector('.nico svg.ico')),glyph:tabs.filter(t=>GLYPHS.test(t.querySelector('.nico').textContent)).length,
   cur:tabs.filter(t=>t.getAttribute('aria-current')==='page').map(t=>t.dataset.nav),
   links:links.length,grpExp:grp&&grp.getAttribute('aria-expanded'),hidden:[...document.querySelectorAll('#railsub .railsub2.ingrp')].filter(e=>e.hidden).length,
   tbGlyph:tb.filter(x=>GLYPHS.test(x.textContent)).map(x=>x.id),tbBare:tb.filter(x=>!x.textContent.replace(/\s/g,'')).map(x=>x.id),
   fTab:document.getElementById('f').tabIndex,skip:!!document.querySelector('a.skiplink[href="#tbl"]'),
   acc:getComputedStyle(document.body).getPropertyValue('--mark').trim().toLowerCase()}});
 ok('מסילה: כל תחום עם אייקון SVG, בלי תווי Unicode',R2.svg&&R2.glyph===0,R2.glyph);
 ok('המסך הפעיל מסומן aria-current',JSON.stringify(R2.cur)==='["month"]',R2.cur.join(','));
 /* PEAKNOW (6.12): «פיק החודש» נוספה לקבוצה — 7 מוסתרות */
 ok('«בקרה תקופתית» מקופלת: 7 דלתות מוסתרות, 11 קישורים במסילה (היו 18)',R2.grpExp==='false'&&R2.hidden===7&&R2.links===11,`${R2.links} · ${R2.hidden} · ${R2.grpExp}`);
 ok('סרגל הייצוא ב-1366: בלי תווי Unicode, ולכל כפתור טקסט',!R2.tbGlyph.length&&!R2.tbBare.length,R2.tbGlyph.concat(R2.tbBare).join(','));
 ok('קלט הקובץ מחוץ ל-Tab, ויש «דלג לרשימה»',R2.fTab===-1&&R2.skip,`${R2.fTab} · ${R2.skip}`);
 ok('מבטא אחד — פטרול, בלי הצהוב',R2.acc==='#5bbad0',R2.acc);
 /* פתיחת הקבוצה, ופתיחה אוטומטית כשעומדים על דלת שבתוכה */
 const G=await p.evaluate(()=>{document.getElementById('railGrpBtn').click();const a=document.getElementById('railGrpBtn').getAttribute('aria-expanded'),
   h=[...document.querySelectorAll('#railsub .railsub2.ingrp')].filter(e=>e.hidden).length;
  document.getElementById('railGrpBtn').click();setMode('floor');const g2=document.getElementById('railGrpBtn').getAttribute('aria-expanded');
  return {a,h,g2,lt:document.getElementById('lt').textContent}});
 ok('לחיצה פותחת את הקבוצה',G.a==='true'&&G.h===0,JSON.stringify(G));
 ok('עמידה על דלת שבקבוצה — הקבוצה פתוחה',G.g2==='true',G.g2);
 /* המונים לא זזו: כל דלת בקבוצה עדיין נושאת navCount */
 const C=await p.evaluate(()=>[...document.querySelectorAll('#railsub .railsub2 .bdg')].every(b=>+b.dataset.count===navCount(b.closest('[data-nav]').dataset.nav).n));
 ok('כל מונה בדלתות = navCount',C);
 /* «?» פותח את קיצורי המקלדת; Esc סוגר */
 await p.evaluate(()=>{setMode('today');document.activeElement&&document.activeElement.blur()});
 await p.keyboard.press('Shift+Slash');await p.waitForTimeout(150);
 const K=await p.evaluate(()=>({open:document.getElementById('modalwrap').classList.contains('open'),t:document.getElementById('mtitle').textContent,n:document.querySelectorAll('#mbody .keystbl tr').length}));
 await p.keyboard.press('Escape');
 const K2=await p.evaluate(()=>document.getElementById('modalwrap').classList.contains('open'));
 ok('«?» פותח את קיצורי המקלדת, Esc סוגר',K.open&&K.t==='קיצורי מקלדת'&&K.n>=8&&!K2,JSON.stringify(K));
 /* «דלג לרשימה» מעביר לשורה הראשונה */
 const S=await p.evaluate(()=>{document.querySelector('a.skiplink').click();return {sel:selIndex()}});
 ok('«דלג לרשימה» בוחר את השורה הראשונה',S.sel===0,JSON.stringify(S));
 /* «חדש» אפור; רצועת הרכש בהירה */
 const V=await p.evaluate(()=>{const n=document.querySelector('.ag.new');setMode('line');const l=document.querySelector('.lband');
  return {newC:n?getComputedStyle(n).color:null,ink3:getComputedStyle(document.body).getPropertyValue('--ink-3').trim(),
   band:l?getComputedStyle(l).backgroundColor:null,surf:getComputedStyle(document.body).getPropertyValue('--surface').trim()}});
 const hex=c=>c&&('#'+c.match(/\d+/g).slice(0,3).map(x=>(+x).toString(16).padStart(2,'0')).join('')).toLowerCase();
 ok('«חדש» באפור ולא בירוק',!V.newC||hex(V.newC)===V.ink3.toLowerCase(),`${V.newC} · ${V.ink3}`);
 ok('רצועת הרכש על משטח אזור העבודה, לא כהה',hex(V.band)===V.surf.toLowerCase(),`${V.band} · ${V.surf}`);
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(`\n${out.length-bad}/${out.length}`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
