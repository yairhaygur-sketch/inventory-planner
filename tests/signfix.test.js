/* ============ SIGNFIX (12.12) — תצוגה בלבד, בתצוגת 4 הנושאים ============
   מהסקירה ב-Figma:
   1 · עמודת «שינוי» (נושא 2) ושורת «3 ח׳ מול 3 קודמים» בכרטיס: בעמוד RTL «+84%» הוצג «84%+»
       ו«-60%» הוצג «60%-». עכשיו הסימן לפני המספר (<bdi dir="ltr">), ומינוס אמיתי (−).
   2 · «תיאור · דגם»: הקידומת «גם ב…» עמדה לפני התיאור ודחקה אותו מהתא. עכשיו התיאור ראשון,
       אחריו הדגם, ו«· גם ב…» בסוף.
   3 · «פעולה»: נחתכה באמצע המשפט בכל שורה. תוקן ב-main (TREND_SHORT, #249): בתא הנוסח הקצר,
       והמשפט המלא בבועית. כשהנוסח הקצר לא נכנס (בגופני ה-CI: 7 תאים ב-1366/1440) — שורה שנייה
       במקום «…». מוודאים שאף תא לא נחתך, בשלושה רוחבים.
   ה-CSV לא משתנה: «שינוי» נשאר מספר, ו«פעולה» נשארת המשפט המלא. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});const errs=[];
 for(const W of [1366,1440,1920]){
 const ctx=await b.newContext({viewport:{width:W,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(W+': '+e.message));
 await p.goto('file://'+path.join(SD,'..','index.html')+'?topics');await p.setInputFiles('#f',XL);
 await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForSelector('#lite table');
 await p.evaluate(()=>{TP.view='';TP.tab='trend';TP.cat={};tpRender()});

 /* 1 · הסימן */
 const P=await p.evaluate(()=>{const th=[...document.querySelectorAll('#lite thead th')].map(t=>t.textContent.trim());const i=th.indexOf('שינוי');
  const rows=[...document.querySelectorAll('#lite tbody tr.r')];
  const cells=rows.map((tr,k)=>{const r=TP.shown[k],td=tr.children[i],bd=td.querySelector('bdi');
   const pc=r.tRatio==null?null:Math.round((r.tRatio-1)*100);
   const want=pc==null?'—':(pc>0?'+':pc<0?'−':'')+Math.abs(pc).toLocaleString('he-IL')+'%';
   /* הסימן חייב להיות משמאל למספר על המסך: הקצה השמאלי של התא-הפנימי הוא הסימן */
   return {txt:td.textContent.trim(),want,ltr:pc==null||(!!bd&&getComputedStyle(bd).direction==='ltr')}});
  return {i,n:cells.length,neg:cells.filter(c=>c.want.startsWith('−')).length,pos:cells.filter(c=>c.want.startsWith('+')).length,
   bad:cells.filter(c=>c.txt!==c.want||!c.ltr).slice(0,3)}});
 ok(W+' · «שינוי»: «+N%» / «−N%» — הסימן לפני המספר, בבידוד LTR',P.i>=0&&P.n>0&&P.neg>0&&P.pos>0&&!P.bad.length,JSON.stringify(P));

 /* …ובכרטיס */
 const K=await p.evaluate(()=>{const k=TP.shown.findIndex(r=>r.tRatio!=null&&r.tRatio<1);if(k<0)return null;
  document.querySelector(`#lite tr.r[data-tp-row="${k}"]`).click();
  const d=[...document.querySelectorAll('#tpd div')].find(x=>{const i=x.querySelector(':scope>i');return i&&/^3 ח׳ מול 3 קודמים/.test(i.textContent)});
  const r=TP.shown[k],pc=Math.round((r.tRatio-1)*100);
  return {txt:d?d.querySelector('b').textContent:'',want:'−'+Math.abs(pc).toLocaleString('he-IL')+'%',bdi:!!(d&&d.querySelector('b bdi[dir="ltr"]'))}});
 ok(W+' · בכרטיס: «−N%» בשורת «3 ח׳ מול 3 קודמים»',K&&K.txt===K.want&&K.bdi,JSON.stringify(K));
 await p.evaluate(()=>{TP.open=null;tpRender()});

 /* 2 · התיאור ראשון, «גם ב…» בסוף — ונראה בתא */
 const D=await p.evaluate(()=>{const R={};
  for(const t of ['cust','trend','short','fix']){TP.tab=t;TP.cat={};tpRender();
   const th=[...document.querySelectorAll('#lite thead th')].map(x=>x.textContent.trim());const i=th.findIndex(h=>h.startsWith('תיאור'));
   const rows=[...document.querySelectorAll('#lite tbody tr.r')];let also=0,order=0,hid=0,n=0;
   rows.forEach((tr,k)=>{const r=TP.shown[k];if(!r.desc)return;n++;const td=tr.children[i],sp=td.firstElementChild,al=td.querySelector('.also');
    if(al){also++;if(td.lastElementChild===al&&sp!==al)order++}
    const a=sp.getBoundingClientRect(),c=td.getBoundingClientRect();if(!(sp.textContent.includes(r.desc))||a.right>c.right+1||a.left<c.left+8)hid++});
   R[t]={n,also,order,hid}}return R});
 ok(W+' · «תיאור · דגם»: התיאור ראשון ונראה במלואו, «גם ב…» אחרון — בכל ארבעת הנושאים',
  Object.values(D).every(v=>v.n>0&&v.hid===0&&v.order===v.also)&&Object.values(D).some(v=>v.also>0),JSON.stringify(D));

 /* 3 · «פעולה» — עד שתי שורות, לא נחתכת, המשפט המלא בבועית; בלי גלילה הצידה */
 const A=await p.evaluate(()=>{const R={};
  for(const t of ['cust','trend','short','fix']){TP.tab=t;TP.cat={};tpRender();
   const th=[...document.querySelectorAll('#lite thead th')].map(x=>x.textContent.trim());const i=th.findIndex(h=>h.startsWith('פעולה'));
   const rows=[...document.querySelectorAll('#lite tbody tr.r')];let cut=0,ttl=0,lines=0;
   rows.forEach((tr,k)=>{const td=tr.children[i],s=td.querySelector('span');if(td.scrollWidth>td.clientWidth+1||s.scrollHeight>s.clientHeight+1)cut++;
    if(s.title===tpTopicAct(t,TP.shown[k]))ttl++;const lh=parseFloat(getComputedStyle(s).lineHeight)||17;lines=Math.max(lines,Math.round(s.getBoundingClientRect().height/lh))});
   const w=document.querySelector('#lite table').parentElement;
   R[t]={n:rows.length,cut,ttl,lines,h:w.scrollWidth-w.clientWidth,doc:document.documentElement.scrollWidth-innerWidth}}return R});
 ok(W+' · «פעולה»: אף תא לא נחתך (לרוחב ולגובה), עד שתי שורות, המשפט המלא בבועית, ואין גלילה הצידה',
  Object.values(A).every(v=>v.n>0&&v.cut===0&&v.ttl===v.n&&v.lines<=2&&v.h<=0&&v.doc<=0),JSON.stringify(A));

 /* ה-CSV: «שינוי» מספר, «פעולה» המשפט המלא */
 if(W===1440){const C=await p.evaluate(()=>{TP.tab='trend';TP.cat={};tpRender();let txt='';
   const B=window.Blob;window.Blob=function(parts,o){txt=parts.join('');return new B(parts,o)};
   const cu=URL.createObjectURL;URL.createObjectURL=()=>'blob:x';try{tpCsv()}finally{window.Blob=B;URL.createObjectURL=cu}
   const L=txt.replace(/^﻿/,'').split('\r\n').map(l=>l.split('","').map(s=>s.replace(/^"|"$/g,'')));
   const h=L[0],ip=h.indexOf('שינוי'),ia=h.indexOf('פעולה בנושא');const rows=tpSorted('trend',tpRows('trend',false));
   return {ip,ia,n:L.length-1,num:L.slice(1).every(r=>r[ip]===''||/^-?\d+$/.test(r[ip])),
    full:L.slice(1).every((r,k)=>r[ia]===tpTopicAct('trend',rows[k])),paren:L.slice(1).some(r=>/\)$/.test(r[ia]))}});
  ok('CSV: «שינוי» נשאר מספר (בלי % וסימן), ו«פעולה בנושא» המשפט המלא עם הסוגריים',C.ip>=0&&C.ia>=0&&C.n>0&&C.num&&C.full&&C.paren,JSON.stringify(C))}
 await ctx.close()}
 ok('אפס שגיאות JS',errs.length===0,errs.slice(0,3).join(' | '));
 console.log(out.join('\n'));console.log(bad?`\n${bad} FAIL`:'\nכל הבדיקות עברו');await b.close();process.exit(bad?1:0)})();
