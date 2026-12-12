/* ============ TP_WELCOME + TP_HOME + פחות גובה מעל הטבלה (בקשת המעתד 29.11, אושר) ============
   1. לפני טעינה: שני אזורי העלאה — ZMRP (חובה) ו-ETA (רשות), לחיצה או גרירה; מה יופיע; נתוני הדגמה.
   2. אחרי טעינה: «סקירה» — לכל נושא אורך הרשימה ותתי-הקטגוריות, אותם מספרים כמו בלשונית ובאריחים;
      לחיצה נכנסת. עם נושא בכתובת (#short) — ישר לנושא, כמו קודם.
   3. הסבר הנושא, ETA וקיצורי המקלדת בשורה אחת — הטבלה מתחילה גבוה יותר. במסך בלבד. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SD=__dirname,XL=path.join(SD,'zmrp-demo.xlsx');
const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
const out=[];let bad=0;const ok=(n,c,x)=>{if(!c)bad++;out.push((c?'PASS':'FAIL')+' · '+n+(x!=null&&x!==''?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const errs=[];const page=async(q)=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+path.join(SD,'..','index.html')+q);return p};
 const p=await page('?topics');await p.evaluate(()=>{try{localStorage.clear()}catch(_){}});await p.reload();await p.waitForSelector('#lite .tpwel');

 /* 1 · מסך ההעלאה */
 const W=await p.evaluate(()=>{const z=[...document.querySelectorAll('#lite .tpup label.drop')].map(l=>({for:l.htmlFor,t:l.textContent}));
  return {z,about:[...document.querySelectorAll('#lite .tpabout dt')].map(d=>d.textContent),demo:!!document.querySelector('#lite .tpup [data-tp="demo"]')}});
 ok('לפני טעינה: אזור ZMRP «חובה» (#f) ואזור ETA «רשות» (#fe)',W.z.length===2&&W.z[0].for==='f'&&/חובה/.test(W.z[0].t)&&W.z[1].for==='fe'&&/רשות/.test(W.z[1].t),JSON.stringify(W.z.map(x=>x.for)));
 ok('«מה יופיע אחרי הטעינה» — ארבעת הנושאים, וכפתור נתוני הדגמה',W.about.length===4&&W.demo,W.about.join(' | '));
 /* גרירה: אותו קובץ לאזור ה-ZMRP — נטען */
 const b64=fs.readFileSync(XL).toString('base64');
 await p.evaluate(b64=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  const f=new File([u],'zmrp-demo.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),dt=new DataTransfer();dt.items.add(f);
  const z=document.querySelector('#lite label.drop[data-drop="f"]');z.dispatchEvent(new DragEvent('dragover',{dataTransfer:dt,bubbles:true,cancelable:true}));
  z.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}))},b64);
 await p.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await p.waitForSelector('#lite .tpboard');

 /* 2 · «סקירה» */
 const H=await p.evaluate(()=>{const rows=[...document.querySelectorAll('#lite .tpboard tbody tr')];
  const navN=k=>{const b=document.querySelector(`#lite nav [data-tp-tab="${k}"] .n`);return b?+b.textContent.replace(/[^\d]/g,''):null};
  const data=rows.map((tr,i)=>{const k=TP_REAL[i];return {k,cnt:+tr.querySelector('.hcnt button').textContent.replace(/[^\d]/g,''),rows:TOPICS[k].rows().filter(r=>!tpDone(r)&&!isNeutral(r)).filter(TOPICS[k].main||(()=>true)).length,   /* TREND_MAIN (12.12) */nav:navN(k),
   cats:[...tr.querySelectorAll('.hc')].map(c=>({k:c.dataset.tpGocat,n:+c.querySelector('b').textContent.replace(/[^\d]/g,'')}))}});
  return {view:TP.view,pressed:document.querySelector('#lite nav [data-tp="home"]').getAttribute('aria-pressed'),n:rows.length,data}});
 ok('אחרי טעינה בלי נושא בכתובת — נוחתים ב«סקירה»',H.view==='home'&&H.pressed==='true'&&H.n===4,H.view);
 ok('לכל נושא — אורך הרשימה, ושווה למונה בלשונית',H.data.every(d=>d.cnt===d.nav&&d.cnt===d.rows),H.data.map(d=>`${d.k}:${d.cnt}/${d.nav}/${d.rows}`).join(' '));
 /* תתי-הקטגוריות — אותו מספר כמו באריח, ולחיצה נכנסת לתת-הקטגוריה */
 const C=await p.evaluate(data=>{const bad=[];for(const d of data)for(const c of d.cats){TP.view='';TP.tab=d.k;TP.cat={[d.k]:c.k};tpRender();if(TP.list.length!==c.n)bad.push(`${d.k}.${c.k}:${c.n}/${TP.list.length}`)}
  TP.view='home';TP.cat={};tpRender();return bad},H.data);
 ok('כל תת-קטגוריה בסקירה — אותו מספר כמו ברשימה שלה',C.length===0,C.join(' '));
 const pick=H.data.find(d=>d.cats.some(c=>c.n>0)),pc=pick.cats.find(c=>c.n>0);
 await p.click(`#lite .tpboard [data-tp-go="${pick.k}"][data-tp-gocat="${pc.k}"]`);await p.waitForTimeout(200);
 const G=await p.evaluate(()=>({view:TP.view,tab:TP.tab,cat:TP.cat[TP.tab],hash:location.hash,table:!!document.querySelector('#lite tbody tr.r')}));
 ok('לחיצה על תת-קטגוריה — נכנסת לנושא, מסוננת, והכתובת מתעדכנת',G.view===''&&G.tab===pick.k&&G.cat===pc.k&&G.hash==='#'+pick.k&&G.table,JSON.stringify(G));
 await p.click('#lite nav [data-tp="home"]');await p.waitForTimeout(150);
 const B=await p.evaluate(()=>({view:TP.view,hash:location.hash}));
 ok('«סקירה» בסרגל הנושאים — חוזר, והכתובת בלי נושא',B.view==='home'&&B.hash==='',JSON.stringify(B));
 await p.click('#lite .tpboard [data-tp-go="'+H.data[0].k+'"].ht');await p.waitForTimeout(150);
 ok('לחיצה על שם הנושא — נכנסת לנושא, בלי תת-קטגוריה',await p.evaluate(k=>TP.view===''&&TP.tab===k&&!TP.cat[k],H.data[0].k));
 await p.evaluate(()=>{TP.view='home';tpRender()});await p.click('#lite .tphome .hfoot [data-tp-go="all"]');await p.waitForTimeout(150);
 ok('«כל הפריטים בדוח» — ללשונית «כל הפריטים»',await p.evaluate(()=>TP.view===''&&TP.tab==='all'));

 /* 3 · פחות גובה מעל הטבלה */
 const Y=await p.evaluate(()=>{TP.view='';TP.tab='cust';TP.cat={};tpRender();const row1=document.querySelector('#lite .tprow1');
  return {y:Math.round(document.querySelector('#lite tbody tr.r').getBoundingClientRect().top),inRow:!!row1&&!!row1.querySelector('details.lead')&&!row1.querySelector('.etab')&&/אין דוח ETA/.test((document.querySelector('#lite .tph label.src.eta[for="fe"]')||{}).textContent||'')&&!!row1.querySelector('details.keys .hint'),   /* ETA_ONE (12.12): מצב ה-ETA בכותרת בלבד */
   loose:document.querySelectorAll('#lite main > p.hint').length}});
 ok('הסבר וקיצורי המקלדת בשורה אחת, מצב ה-ETA בכותרת; הקיצורים בתוך «קיצורי מקלדת»',Y.inRow&&Y.loose===0);
 ok('ב-1440×900 השורה הראשונה מתחילה עד 300px מלמעלה (היה כ-350)',Y.y<=300,Y.y+'px');

 /* עם נושא בכתובת — ישר לנושא */
 const q=await page('?topics#short');await q.setInputFiles('#f',XL);await q.waitForFunction(()=>QF&&QF.all&&QF.all.length&&!LOADJOB,null,{timeout:120000});await q.waitForSelector('#lite table');
 ok('עם #short בכתובת — נוחתים בנושא, לא בסקירה',await q.evaluate(()=>TP.view===''&&TP.tab==='short'&&!!document.querySelector('#lite tbody tr.r')));

 ok('אין שגיאות JS',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 console.log(out.join('\n'));console.log(bad?`\n${bad} כשלים`:`\nכל ${out.length} הבדיקות עברו`);
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
