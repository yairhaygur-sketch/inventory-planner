/* ============ RECRIT3 — שלוש החלטות העיצוב שנשארו מהביקורת (אושר 2.12: «בכולם כן») ============
   · אין פס צבעוני בצד השורה ובכותרת הקבוצה; החומרה בגלולת המספר (critical/high/steady/calm).
   · כותרת המסך: קו דק מפריד בין «אקסל/SAP» לפעולות המשניות; כל הכפתורים נשארים במקומם ובאותם id.
   · מסך הפתיחה: «חריגים לטיפול» הגדול; שלושת האחרים שווים בגודל, ושום דבר לא גולש מהלוח.
   תצוגה בלבד. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const HTML=process.argv[2]||path.join(SD,'..','index.html');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1366,height:768}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML+'?nobrief=1');await p.evaluate(()=>localStorage.clear());await p.reload();
 await p.setInputFiles('#f',XL);await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForTimeout(400);
 const S=await p.evaluate(()=>{const o={};const tok=v=>{const d=document.createElement('i');d.style.color=getComputedStyle(document.documentElement).getPropertyValue(v);document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c};
  const T={3:tok('--critical'),2:tok('--high'),1:tok('--steady'),0:tok('--calm')};
  for(const m of ['home','line','month']){setMode(m);
   const rows=[...document.querySelectorAll('#tbl tbody tr[data-i]')].filter(tr=>tr.querySelector('td.rnk .rank'));
   const stripe=rows.filter(tr=>{const td=tr.querySelector('td.rnk'),cs=getComputedStyle(td);return parseFloat(cs.borderInlineStartWidth||cs.borderRightWidth)>0&&!/rgba\(0, 0, 0, 0\)|transparent/.test(cs.borderRightColor)}).length;
   const wrong=rows.filter(tr=>{const v=(tr.className.match(/sev(\d)/)||[])[1];return v!=null&&getComputedStyle(tr.querySelector('.rank')).color!==T[v]}).length;
   const g=[...document.querySelectorAll('#tbl tr.grp td')].filter(td=>!/rgba\(0, 0, 0, 0\)/.test(getComputedStyle(td).borderRightColor)&&parseFloat(getComputedStyle(td).borderRightWidth)>0).length;
   o[m]={n:rows.length,stripe,wrong,gStripe:g}}return o});
 ok('אין פס חומרה בצד השורה — בשלושה מסכים',Object.values(S).every(x=>x.n>0&&x.stripe===0),JSON.stringify(S));
 ok('החומרה בגלולת המספר — צבע הגלולה = טוקן החומרה של השורה',Object.values(S).every(x=>x.wrong===0),JSON.stringify(Object.entries(S).map(([m,x])=>[m,x.wrong])));
 ok('אין פס צבעוני בכותרת הקבוצה',Object.values(S).every(x=>x.gStripe===0),'');
 const H=await p.evaluate(()=>{setMode('line');const e=document.getElementById('expXls');const bf=getComputedStyle(e,'::before');
  const ids=['exportXls','sapXls','expXls','lmailBtn'].filter(i=>{const x=document.getElementById(i);return x&&!x.hidden&&x.getBoundingClientRect().width>0});
  const ph=document.querySelector('#w_queue .qpanel>.phd');return {div:bf.content!=='none'&&bf.width==='1px',ids,over:ph.scrollWidth-ph.clientWidth}});
 ok('«מעקב רכש»: קו מפריד לפני הפעולות המשניות; כל הכפתורים גלויים, והכותרת לא גולשת',H.div&&H.ids.length===4&&H.over<=0,JSON.stringify(H));
 for(const [w,h] of [[1366,768],[1440,900],[1920,1080]]){await p.setViewportSize({width:w,height:h});
  const D=await p.evaluate(()=>{doorsShow(false);const ds=[...document.querySelectorAll('.dh-door')].map(d=>{const r=d.getBoundingClientRect();
    const ov=[...d.children].filter(e=>e.getBoundingClientRect().width).some(e=>{const q=e.getBoundingClientRect();return q.left<r.left-1||q.right>r.right+1||q.top<r.top-1||q.bottom>r.bottom+1});
    return {k:d.dataset.door,a:r.width*r.height,w:Math.round(r.width),h:Math.round(r.height),ov}});doorsHide();return ds});
  const sec=D.slice(1),eq=sec.every(x=>Math.abs(x.w-sec[0].w)<=1&&Math.abs(x.h-sec[0].h)<=1);
  ok(`${w} · מסך הפתיחה: «חריגים» הגדול, שלושת האחרים שווים, ושום דבר לא גולש מהלוח`,D[0].k==='home'&&sec.every(x=>D[0].a>x.a)&&eq&&!D.some(x=>x.ov),JSON.stringify(D.map(x=>[x.k,x.w,x.h,x.ov])))}
 ok('0 שגיאות JS',!errs.length,errs.join(' | '));
 await b.close();console.log(out.join('\n'));console.log(bad?`\n${bad} FAIL`:'\nכל הבדיקות עברו');process.exit(bad?1:0)})();
