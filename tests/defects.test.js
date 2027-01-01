const XLSX=require('xlsx'),{chromium}=require('playwright'),fs=require('fs'),path=require('path');
const SD=__dirname, MON=Array.from({length:11},(_,i)=>'צר.חודש-'+(i+1));
const hdr=['מק"ט מוביל','תיאור חומר','תיאור חומר2','שם ספק','סטטוס חומר','תיאור','סוג MRP','ABC','רמת שרות',
 'מלאי בטחון','נק.הז.מחדש','אספ.מתוכנ.','זמ.עב.קבלת','מל.בט.מינ.','מחיר FOB','מטבע FOB','סה"כ מלאי','מלאי פנוי',
 'מלאי מרלוג','הז. רכש','בהעברה','אספקות פת.','כמות בהז.פ','סוג חומר','תיא.קבוצ.חומרים','קב.חו.חיצו','טקסט ארוך',
 'תב.אח.הש.','ת.היר.1 מח','ת.היר.2 מח','היררכייה1','היררכייה1','היררכייה2','היררכייה2','היררכייה3','היררכייה3',
 'צר.השנה','צר.שנה-1','צר.שנה-2','צר.החודש',...MON,"תאר' מכירה","תאר' כניסה"];
const D=n=>{const d=new Date(Date.now()-n*864e5);return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`};
// months[0] = חודש-1 (הקרוב ביותר)
const mk=(pn,o)=>{const m=o.months;const y=m.reduce((a,b)=>a+b,0);
 return [pn,'פריט מבחן '+pn,'Test '+pn,'ספק',o.status||'01',o.stx||'פעיל',o.mrp||'ND','A',o.srv||95,
  o.ss||0,o.rop||0,o.lt||30,2,o.ssMin||0,o.price!=null?o.price:100,o.cur||'USD',o.free,o.free,0,o.po||0,0,0,o.cust||0,'Z004','מנוע','ZT','מתכנן','0',
  o.mkt1||'שיווק','מערכת','100','ZT','200','דגם','300','מערכת',
  o.y0!=null?o.y0:y, o.y1!=null?o.y1:y, o.y2!=null?o.y2:y, 0, ...m, D(o.saleAgo||10), D(o.entAgo||60)]};

const rows=[
 // A · סטיית תקן: ביקוש שטוח לגמרי, חודש אזילה בודד
 mk('FLAT-CLEAN',{months:[10,10,10,10,10,10,10,10,10,10,10],free:60}),
 mk('FLAT-STOCKOUT',{months:[10,10,10,10,10,0,10,10,10,10,10],free:60}),
 // B · אזילה של 3 חודשים רצופים באמצע, ביקוש בריא סביב
 mk('RUN-STOCKOUT',{months:[20,20,20,0,0,0,20,20,20,20,20],free:100}),
 // B1 · אותה אזילה בדיוק, אבל הפריט חשוף גם היום — כאן זו כן מניעת חוסר
 mk('RUN-STOCKOUT-OPEN',{months:[20,20,20,0,0,0,20,20,20,20,20],free:4,lt:90}),
 // C · ביקוש 2 יח׳/שנה, מעט מלאי, ROP ענק ב-SAP
 mk('LOW-DEMAND',{months:[0,0,1,0,0,0,1,0,0,0,0],y0:2,y1:2,y2:2,free:3,rop:200,ss:80}),
 // C1 · אותו פריט בדיוק, אבל 5 דולר ליחידה — רצפת מדיניות של 1 במקום אפס
 mk('LOW-CHEAP',{months:[0,0,1,0,0,0,1,0,0,0,0],y0:2,y1:2,y2:2,free:3,rop:200,ss:80,price:5,lt:120}),
 // C2 · זול, ביקוש זעום, ובלי שום נוכחות ב-SAP — הצד השני של אותה מדיניות
 mk('LOW-CHEAP-ZERO',{months:[0,0,1,0,0,0,1,0,0,0,0],y0:2,y1:2,y2:2,free:0,rop:0,ss:0,price:5,lt:120}),
 // C4 · מלאי איטי עם נקודת הזמנה שגבוהה מכל מה שנמכר בשלוש שנים —
 //      הקטנת המלאי לבדה לא תחזיק כי SAP יזמין בחזרה
 mk('SLOW-BAD-ROP',{months:[0,0,0,0,0,0,0,0,0,0,0],y0:2,y1:0,y2:0,free:198,rop:6,ss:0,price:0.18}),
 mk('SLOW-OK-ROP',{months:[0,0,0,0,0,0,0,0,0,0,0],y0:2,y1:0,y2:0,free:198,rop:1,ss:0,price:0.18}),
 // C5 · צריכה בודדת (יחידה אחת בשנה) ומחיר זניח — בורג/קליפס.
 //      המדרגה חייבת לתת לו את רצפת המדרגה ולא 1. ראה LOWDEM_TIERS.
 mk('LOW-ONE-A',{months:[0,0,0,0,0,1,0,0,0,0,0],y0:1,y1:1,y2:1,free:0,rop:0,ss:0,price:2,lt:120}),
 // C6 · שלוש מדרגות, אותה צריכה בדיוק — רק המחיר משתנה
 mk('TIER-A',{months:[0,0,1,0,0,0,1,0,0,0,0],y0:2,y1:2,y2:2,free:0,rop:0,ss:0,price:9,lt:120}),
 mk('TIER-B',{months:[0,0,1,0,0,0,1,0,0,0,0],y0:2,y1:2,y2:2,free:0,rop:0,ss:0,price:29,lt:120}),
 mk('TIER-C',{months:[0,0,1,0,0,0,1,0,0,0,0],y0:2,y1:2,y2:2,free:0,rop:0,ss:0,price:79,lt:120}),
 mk('TIER-OUT',{months:[0,0,1,0,0,0,1,0,0,0,0],y0:2,y1:2,y2:2,free:0,rop:0,ss:0,price:81,lt:120}),
 // C3 · אותו מחיר בדיוק בשני מטבעות — הסף לכל מטבע בנפרד, בלי המרה
 mk('LOW-150-ILS',{months:[0,0,1,0,0,0,1,0,0,0,0],y0:2,y1:2,y2:2,free:3,rop:200,ss:80,price:150,cur:'ILS'}),
 mk('LOW-150-USD',{months:[0,0,1,0,0,0,1,0,0,0,0],y0:2,y1:2,y2:2,free:3,rop:200,ss:80,price:150,cur:'USD'}),
 // D · ביקוש בירידה חדה שבה ה-ROP המוצע דווקא גבוה מהקיים
 mk('DECLINE',{months:[2,2,3,2,3,20,25,22,24,23,25],free:40,rop:1,ss:0,lt:120}),
 // B2 · ספורדי: חודשי האפס הם היעדר ביקוש, לא אזילה
 mk('SPORADIC',{months:[0,0,10,0,0,0,0,10,0,0,10],free:200}),
 // TODAY_RULE · שני הכשלים ההפוכים של הכלל הישן (miss>0)
 //   A: מלאי על המדף שמכסה את החודש, אבל מתחת לנקודת ההזמנה ב-SAP.
 //      הכלל הישן הכניס אותו לרשימת הבוקר. הוא לא חסר.
 mk('TODAY-STOCKED',{months:[20,20,20,20,20,20,20,20,20,20,20],free:60,lt:120,rop:400,ss:200,price:80}),
 //   B: אפס על המדף ולקוח ממתין, אבל יש רכש פתוח שמכסה "על הנייר".
 //      הכלל הישן השאיר אותו בחוץ. רכש בלי ETA אינו כיסוי.
 mk('TODAY-CUST-COVERED',{months:[1,1,0,1,1,0,1,1,0,1,1],free:0,po:50,cust:2,price:5000}),
 // B3 · גושי עם פיק בודד גדול. רצפת-הגנת-פיק הישנה נתנה לו ⌈0.5×30⌉=15
 //      בלי קשר לנוסחה — כולל על פריט שהכלי עצמו לא זיהה בו פיק.
 mk('LUMPY-PEAK',{months:[0,2,30,0,0,0,0,0,0,0,0],free:200,srv:50,rop:0,ss:0}),
 mk('EDGE-ONLY',{months:[5,0,0,0,0,0,0,0,0,0,6],free:200}),
 // ETA · רכש פתוח שמכסה את הלקוח, מלאי אפס. הרכש חסר ETA ולכן אינו כיסוי:
 // ההחלטה חייבת להיות הכמות, לא "לבדוק Back Order אצל היצרן"
 mk('PO-NO-ETA',{months:[20,20,20,20,20,20,20,20,20,20,20],free:0,po:500,cust:10}),
 // אותו מבנה בדיוק אבל עם מלאי שנשחק — חומרה 2 ולא 3
 mk('PO-SOME-STOCK',{months:[20,20,20,20,20,20,20,20,20,20,20],free:12,po:500,cust:10}),
 // אותו מבנה בדיוק, אבל הצריכה מתחת לסף — נשאר מעקב אספקה
 mk('FOLLOW-OK',{months:[1,1,1,1,1,1,1,1,1,1,1],free:0,po:100,cust:5}),
 // COVERED · מלאי גדול, בלי הזמנות לקוח — כמו הדוח האמיתי שבו אין חוסרים
 mk('COVERED-1',{months:[8,8,8,8,8,8,8,8,8,8,8],free:900,cust:0,rop:5,ss:2}),
 mk('COVERED-2',{months:[6,6,6,6,6,6,6,6,6,6,6],free:800,cust:0,rop:5,ss:2}),
 // מטבעות — עודף מלאי זהה בשלושה מטבעות שונים
 mk('CUR-USD',{months:[2,2,2,2,2,2,2,2,2,2,2],free:500,cur:'USD'}),
 mk('CUR-EUR',{months:[2,2,2,2,2,2,2,2,2,2,2],free:500,cur:'EUR'}),
 mk('CUR-ILS',{months:[2,2,2,2,2,2,2,2,2,2,2],free:500,cur:'ILS'}),
 // שני פריטי דולר בשווי שונה — לבדיקת סדר יורד בתוך בלוק המטבע
 mk('CUR-USD2',{months:[2,2,2,2,2,2,2,2,2,2,2],free:500,cur:'USD',price:250}),
 // SAP ss=1 ו-rop=3 בלי קצב: הרצפות מרימות SS, והכלל SS≤ROP חייב לרוץ אחריהן
 mk('SSROP-GUARD',{months:[0,0,1,0,0,0,0,0,0,0,0],y0:1,y1:0,y2:0,free:3,rop:3,ss:1,price:5000,cur:'USD'}),
 /* ============ מלאי ביטחון ידני — ששת המקרים ============
    מלאי ביטחון ידני מאושרת היא כרית *מעבר* לצריכה בזמן האספקה, ולא יעד למלאי
    הכולל. לכן קצב מחושב אפס אינו עילה לאפס אותה. שש השורות האלה הן
    בדיוק ששת המצבים שבהם max(סטטיסטי, ssMin, מדיניות) יכול להיחתך. */
 // 1 · ביקוש זעום בפריט יקר עם ssMin חיובי — המקרה שדווח
 mk('SSF-EXPENSIVE',{months:[0,0,0,0,0,1,0,0,0,0,0],y0:1,y1:1,y2:1,free:0,rop:0,ss:0,ssMin:5,price:200,lt:120}),
 // 2 · אותו ביקוש, פריט זול — רצפת המחיר (3) נמוכה מ-ssMin (5)
 mk('SSF-CHEAP',{months:[0,0,0,0,0,1,0,0,0,0,0],y0:1,y1:1,y2:1,free:0,rop:0,ss:0,ssMin:5,price:5,lt:120}),
 // 3 · קצב מחושב אפס לחלוטין, רצפת ssMin חיובית
 mk('SSF-ZERO-RATE',{months:[0,0,0,0,0,0,0,0,0,0,0],y0:0,y1:0,y2:0,free:0,rop:0,ss:0,ssMin:4,price:200,lt:120}),
 // 4 · SS סטטיסטי גבוה משתי הרצפות — נצרך ב-5 מתוך 11, ולכן מחוץ למטריצה (SS_FREQ)
 mk('SSF-STAT-WINS',{months:[30,0,28,0,25,0,30,0,27,0,0],free:50,rop:0,ss:0,ssMin:2,price:200,lt:120,srv:95}),
 // 4ב · נצרך כל חודש: 3 חודשי ביטחון גבוהים מכל שלושת המרכיבים (SS_FREQ, 1.1.2027)
 mk('SSF-FREQ-WINS',{months:[30,2,28,3,25,4,30,2,27,3,26],free:50,rop:0,ss:0,ssMin:2,price:200,lt:120,srv:95}),
 // 5 · רצפת מדיניות גבוהה משני המרכיבים האחרים
 mk('SSF-POLICY-WINS',{months:[0,0,1,0,0,0,1,0,0,0,1],y0:3,y1:3,y2:3,free:0,rop:0,ss:0,ssMin:1,price:5,lt:120}),
 // 6 · שלוש ההחרגות — ssMin זהה, והרצפה אינה חלה על אף אחת מהן
 mk('SSF-PD',{months:[0,0,0,0,0,1,0,0,0,0,0],y0:1,y1:1,y2:1,free:0,rop:0,ss:0,ssMin:5,price:200,lt:120,mrp:'PD',srv:50}),
 mk('SSF-ONDEMAND',{months:[0,0,0,0,0,1,0,0,0,0,0],y0:1,y1:1,y2:1,free:0,rop:0,ss:0,ssMin:5,price:200,lt:120,mkt1:'כלי עבודה'}),
 /* נוכחות מינימלית — המקרה הנקי: אין רצפה בכלל, אין קצב, וב-SAP
    יושבים 1/1. ⌈0+0⌉=0, ו-ROP_MIN_ACT מחזיק אותם על 1. הבדיקה הזו
    ישבה קודם על הדוח הסינתטי, שבו היא הפכה ריקה אחרי תיקון הרצפה. */
 mk('ROPMIN-KEEP',{months:[0,0,0,0,0,0,0,0,0,0,0],y0:0,y1:0,y2:0,free:5,rop:1,ss:1,ssMin:0,price:200,lt:120}),
 /* ============ הרצפה מול המלצת הקטנת המלאי ============
    מלאי איטי גדול, צריכה 1 יח׳ בשלוש שנים, ומחיר שמעמיד רצפת
    מדיניות של 3. «כמה להשאיר» נגזר קודם מהקצב התלת-שנתי בלבד —
    ⌈(1/36)×24⌉ = 1 — ולכן ההמלצה הייתה להקטין ל-1, מתחת לרצפה
    שהכלי עצמו מחשב. */
 mk('FLOOR-SLOW',{months:[0,0,1,0,0,0,0,0,0,0,0],y0:1,y1:0,y2:0,free:200,rop:0,ss:0,price:5,lt:120,saleAgo:120,entAgo:400}),
 /* אותו מבנה, אבל ב-SAP כבר יושבים פרמטרים מעל הרצפה — אסור שייכנס
    להערה החדשה, כדי שהיא לא תהפוך לרעש על כל שורת מלאי איטי. */
 mk('FLOOR-SLOW-OK',{months:[0,0,1,0,0,0,0,0,0,0,0],y0:1,y1:0,y2:0,free:200,rop:9,ss:9,price:5,lt:120,saleAgo:120,entAgo:400}),
 /* ============ שלוש התנגשויות שהרונג החדש יכול לייצר ============
    כל אחת מהן היא «שתי הוראות על אותה שורה», וזה בדיוק מה שמתכנן
    לא יכול לבצע. */
 // 1 · מלאי מת עם רצפה: «לוודא ש-ROP/SS מאופסים» מול «להעלות ל-5»
 mk('DEAD-FLOOR',{months:[0,0,0,0,0,0,0,0,0,0,0],y0:0,y1:0,y2:0,free:20,rop:0,ss:0,ssMin:5,price:200,lt:120,saleAgo:1300,entAgo:1400}),
 /* אותם 20 יח׳ ואותה רצפה 5, בשני מצבי פרמטרים שמפעילים מסלולי
    המלצה *אחרים*:
      10/10 — מלאי פנוי (20) גבוה מ-ROP, ולכן אין ropRisk. מה שכן
              נפתח הוא רונג «הפרמטר שמחזיר את המלאי» (10 > LOW_PARAM_FLOOR),
              שהוסיף «לעדכן נקודת הזמנה ל-5 ומלאי ביטחון ל-5».
      30/10 — מלאי פנוי ≤ ROP, ולכן ropRisk דלק ואיתו paramFix.
              הפריט נספר כתיקון פרמטרים שהוחלט עליו, לפני שהוכרע. */
 mk('DEAD-FLOOR-1010',{months:[0,0,0,0,0,0,0,0,0,0,0],y0:0,y1:0,y2:0,free:20,rop:10,ss:10,ssMin:5,price:200,lt:120,saleAgo:1300,entAgo:1400}),
 mk('DEAD-FLOOR-3010',{months:[0,0,0,0,0,0,0,0,0,0,0],y0:0,y1:0,y2:0,free:20,rop:30,ss:10,ssMin:5,price:200,lt:120,saleAgo:1300,entAgo:1400}),
 // 2 · פריט שיסומן ידנית בבדיקה עצמה — חייב להישאר בלי המלצת פרמטר
 mk('MARK-FLOOR',{months:[0,0,1,0,0,0,0,0,0,0,0],y0:1,y1:1,y2:1,free:0,rop:0,ss:0,ssMin:5,price:200,lt:120}),
 // 3 · פריט שיסומן «לפי דרישה» — הייצוא חייב לשקף את המדיניות בתוקף
 mk('ODMARK-FLOOR',{months:[0,0,1,0,0,0,0,0,0,0,0],y0:1,y1:1,y2:1,free:0,rop:0,ss:0,ssMin:5,price:200,lt:120}),
 mk('SSF-NOSTOCK',{months:[0,0,0,0,0,1,0,0,0,0,0],y0:1,y1:1,y2:1,free:0,rop:0,ss:0,ssMin:5,price:200,lt:120,status:'04',stx:'גמר המלאי'}),
];
XLSX.writeFile((()=>{const wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['ZMRP'],[],hdr,...rows]),'ZMRP');return wb})(),
 SD+'/defects.xlsx');

(async()=>{
 const sheetjs=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await b.newContext({viewport:{width:1512,height:860}});
 await ctx.route('**/cdn.sheetjs.com/**',r=>r.fulfill({contentType:'application/javascript',body:sheetjs}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.join(SD,'..','index.html')+'?nobrief=1');
 await p.setInputFiles('#f',SD+'/defects.xlsx');await p.waitForTimeout(2200);
 /* הכלי נוחת ב«מרכז עבודה» — מסך סדר יום, לא טבלה. הבדיקה הזאת
    עוסקת בטבלה ולכן היא נכנסת אליה במפורש, במקום להישען על
    ברירת המחדל כפי שעשתה קודם. */
 await p.evaluate(()=>{try{setMode('today')}catch(_){}});await p.waitForTimeout(500);
 const o=await p.evaluate(()=>{const g=pn=>{const r=ALL.find(x=>x.pn===pn);if(!r)return null;
   const q=Object.keys(Q).find(k=>Q[k].includes(r))||'—';
   return {cat:r.cat,sd:+r.A.sd.toFixed(2),drops:r.A.drops.length,sugSS:r.sugSS,mxOld:r.mxOldSS??null,mxSS:r.mxA!=null?Math.ceil(+(r.mxM*r.mxA).toFixed(6)):null,supSS:Math.ceil((r.zEff??r.z)*(r.sdSup||0)),sugROP:r.sugROP,rop:r.rop,ss:r.ss,lowFloor:r.lowFloor,
     act:(r.act||[])[0]||'',acts:(r.act||[]).join(' | '),actN:(r.act||[]).length,paramFix:r.paramFix,tierFloor:!!r.tierFloor,why:(r.why||[]).map(w=>w[1]).join(' | '),q,sev:r.sev,cov:r.covA,trend:r.A.trend.pct}};
  return {clean:g('FLAT-CLEAN'),so:g('FLAT-STOCKOUT'),run:g('RUN-STOCKOUT'),
          runOpen:g('RUN-STOCKOUT-OPEN'),eta:g('PO-NO-ETA'),etaWet:g('PO-SOME-STOCK'),fok:g('FOLLOW-OK'),low:g('LOW-DEMAND'),slowBad:g('SLOW-BAD-ROP'),slowOk:g('SLOW-OK-ROP'),cheap:g('LOW-CHEAP'),cheap0:g('LOW-CHEAP-ZERO'),ils150:g('LOW-150-ILS'),usd150:g('LOW-150-USD'),
          oneA:g('LOW-ONE-A'),tA:g('TIER-A'),tB:g('TIER-B'),tC:g('TIER-C'),tOut:g('TIER-OUT'),
          dec:g('DECLINE'),spor:g('SPORADIC'),edge:g('EDGE-ONLY'),
          today:(()=>{const g=pn=>ALL.find(x=>x.pn===pn);
            const A=g('TODAY-STOCKED'),B=g('TODAY-CUST-COVERED');
            const list=decisionList('short');
            const inList=pn=>list.some(x=>x.pn===pn);
            return {aMiss:A.miss||0,aRop:A.rop,aFree:A.free,aRate:+A.rate.toFixed(1),
              aIn:inList('TODAY-STOCKED'),aUns:A.unsQty,
              bMiss:B.miss||0,bCust:B.cust,bFree:B.free,bPo:B.po,
              bIn:inList('TODAY-CUST-COVERED'),bTier:tGroup(B),
              marked:list.filter(x=>x.mark).length}})(),
          lumpy:(()=>{const r=ALL.find(x=>x.pn==='LUMPY-PEAK');
            return {peak:r.A.peak,pattern:r.A.pattern,spikes:r.A.spikes.length,
              ssStat:r.ssStat,ssMin:r.ssMin,sugSS:r.sugSS,halfPeak:Math.ceil(0.5*r.A.peak),
              formula:Math.ceil((r.zEff??r.z)*Math.sqrt(r.sdLT*r.sdLT+(r.sdSup||0)**2))}})(),
          /* SS_FREQ (1.1.2027): מקור רביעי אחד ויחיד — המטריצה. לפניו (mxOldSS) — שלושת המקורות בלבד, כמו קודם */
          noThirdSource:ALL.filter(x=>{const m3=Math.max(x.ssStat||0,x.ssMin||0,x.lowFloor||0,x.ss||0),mx=x.mxA!=null?Math.ceil(+(x.mxM*x.mxA).toFixed(6)):0;
              return (x.mxOldSS??x.sugSS)>m3||x.sugSS>Math.max(m3,mx)})
            .map(x=>`${x.pn}: SS=${x.sugSS} (לפני המטריצה ${x.mxOldSS}) מול max(${x.ssStat},${x.ssMin},${x.lowFloor},${x.ss})`),
          guard:g('SSROP-GUARD'),
          /* ============ מלאי ביטחון ידני ============
             כל מקרה נאסף פעם אחת ומשרת את שלושת הפלטים: המנוע (sugSS),
             הכרטיס (explain) והייצוא (XCOLS) — כי המפרט דורש שיציגו
             את אותה תוצאה, ולא רק שהמספר בפנים יהיה נכון. */
          ssf:(()=>{const pick=pn=>{const r=ALL.find(x=>x.pn===pn);if(!r)return null;
             explain(r);const card=(document.getElementById('mbody').innerText||'').replace(/\s+/g,' ');
             const h=XCOLS.map(c=>c[0]),v=XCOLS.map(c=>{try{return c[1](r)}catch(_){return ''}});
             const at=n=>v[h.indexOf(n)];
             return {sugSS:r.sugSS,sugROP:r.sugROP,ssStat:r.ssStat,ssMin:r.ssMin,ssMinEff:r.ssMinEff,
               lowFloor:r.lowFloor,ssSrc:r.ssSrc,rate:+r.rate.toFixed(3),dLT:+r.dLT.toFixed(2),
               noStock:!!r.noStock,isOD:!!r.isOD,card,
               xSS:at('SS מוצע'),xROP:at('ROP מוצע'),xStat:at('SS סטטיסטי'),
               xSap:at('רצפת ssMin בתוקף'),xPol:at('רצפת מדיניות'),xSrc:at('מקור SS'),xDlt:at('ביקוש בזמן האספקה')}};
            const o={};
            for(const pn of ['SSF-EXPENSIVE','SSF-CHEAP','SSF-ZERO-RATE','SSF-STAT-WINS','SSF-FREQ-WINS',
                             'SSF-POLICY-WINS','SSF-PD','SSF-ONDEMAND','SSF-NOSTOCK'])o[pn]=pick(pn);
            document.getElementById('modalwrap').classList.remove('open');
            o.violations=ALL.filter(x=>!x.isOD&&!x.noStock&&x.ssMin>0&&x.sugSS<x.ssMin).map(x=>x.pn);
            o['ROPMIN-KEEP']=pick('ROPMIN-KEEP');
            /* ============ הפער מול SAP — האם מישהו מדווח עליו ============ */
            const note=/רצפת המדיניות לביקוש זעום אומרת|רצפת ssMin שהוגדרה ב-SAP אומרת/;
            const act=/לעדכן מלאי ביטחון ל-|לעדכן נקודת הזמנה ל-/;
            const detail=pn=>{const r=ALL.find(x=>x.pn===pn);if(!r)return null;
              return {cat:r.cat,sev:r.sev,stock:r.stock,free:r.free,sugSS:r.sugSS,sugROP:r.sugROP,
                ss:r.ss,rop:r.rop,excessQty:r.excessQty,paramFix:!!r.paramFix,
                keepsFloor:r.stock-(r.excessQty||0),
                noted:(r.why||[]).some(w=>note.test(w[1])),
                acted:(r.act||[]).some(a=>act.test(a)),
                why:(r.why||[]).map(w=>w[1]).join(' | '),acts:(r.act||[]).join(' | ')}};
            o.slow=detail('FLOOR-SLOW');o.slowOk=detail('FLOOR-SLOW-OK');
            /* פער שאיש לא מדווח עליו — חייב להיות ריק */
            /* paramFix הוא הסמן של הכלי עצמו ל«השורה הזו נושאת החלטת
               פרמטר» — לא חשוב איזה רונג שם אותו, חשוב שמישהו שם. */
            /* ============ RATE_3Y — השער `rate<=0` איבד אוכלוסייה ============
               האינווריאנט נכתב כשכל פריט דליל היה rate<=0. ג5 מוציא 89
               פריטים מהשער הזה *בדיוק* ברגע שהרונג שלהם משתנה, ולכן
               הכיסוי נעלם בשקט על האוכלוסייה שהשינוי יצר. ההרחבה כאן
               מחזירה אותו: גם rate<=0 וגם rateFrom3y.
               `thinGap` מוחרג כמו «התנגשות מדיניות» שמעל — PARAM_BAND
               מכבה `paramFix` *במתכוון* ואומר «הפער קטן מכדי להצדיק
               עדכון», כלומר הוא כן מדווח. לפני ג5 אף פריט rate<=0 לא
               יכול היה להגיע ל-thinGap (paramThin דורש rate>0), ולכן
               לא היה צורך להחריג אותו. נמדד: פריט אחד, PN-03. */
            o.unreported=ALL.filter(x=>!x.isOD&&!x.noStock&&(x.rate<=0||x.rateFrom3y)&&x.sugSS>0
              &&(x.ss<x.sugSS||x.rop<x.sugROP)&&!x.mark&&!x.paramFix
              /* מלאי מת מדווח דרך שורת ההתנגשות, לא דרך paramFix:
                 שם השאלה אינה «לעדכן פרמטר» אלא «איזו מדיניות חלה». */
              &&!x.thinGap
              &&!(x.why||[]).some(w=>/התנגשות מדיניות/.test(w[1])))
              .map(x=>`${x.pn} [${x.cat}] ss ${x.ss}→${x.sugSS} rop ${x.rop}→${x.sugROP}`);
            /* המלצת הקטנה שיורדת מתחת לרצפה — חייב להיות ריק */
            o.cutsBelow=ALL.filter(x=>(x.excessQty||0)>0&&x.stock-(x.excessQty||0)<(x.sugSS||0))
              .map(x=>`${x.pn}: מלאי ${x.stock} − ${x.excessQty} < רצפה ${x.sugSS}`);
            /* סתירה על אותה שורה: «אין פעולה נדרשת» לצד המלצת פרמטר */
            o.contradict=ALL.filter(x=>(x.act||[]).includes('אין פעולה נדרשת')
              &&(x.act||[]).some(a=>act.test(a))).map(x=>x.pn);
            /* «SAP לא יחזיר» נאמר רק כשנקודת ההזמנה באמת מתחת לרצפה */
            o.falseAlarm=ALL.filter(x=>(x.why||[]).some(w=>/הכרית לא תשוחזר|לא יזמין את הפריט מעצמו/.test(w[1]))
              &&!(x.rop<x.sugROP)).map(x=>`${x.pn} rop ${x.rop} ≥ ${x.sugROP}`);
            /* ============ שלוש ההתנגשויות ============ */
            /* יעד פרמטרים «מחייב» = כל ניסוח שאומר לאן להעמיד את
               ROP/SS. «להכריע» אינו יעד — הוא בקשת החלטה. */
            const BIND=/לעדכן (מלאי ביטחון|נקודת הזמנה) ל-|לאפס נקודת הזמנה|להקטין (נקודת הזמנה|מלאי ביטחון)|ROP\/SS מאופסים/;
            const dead=pn=>{const r=ALL.find(x=>x.pn===pn);if(!r)return null;
              const w=(r.why||[]).map(x=>x[1]);
              return {cat:r.cat,floorClash:!!r.floorClash,paramFix:!!r.paramFix,
                rop:r.rop,ss:r.ss,sugSS:r.sugSS,sugROP:r.sugROP,free:r.free,stock:r.stock,
                bind:(r.act||[]).filter(a=>BIND.test(a)),
                decide:(r.act||[]).some(a=>/להכריע/.test(a)),
                clash:w.some(x=>/התנגשות מדיניות/.test(x)),
                ropRisk:w.some(x=>/סיכון להזמנה חוזרת/.test(x)),
                reorder:w.some(x=>/סיכון להזמנה חוזרת|SAP יזמין בחזרה/.test(x)),
                inSnap:Object.prototype.hasOwnProperty.call(paramSnap(ALL),pn),
                why:w.join(' | '),acts:(r.act||[]).join(' | ')}};
            o.deadCases={base:dead('DEAD-FLOOR'),p1010:dead('DEAD-FLOOR-1010'),p3010:dead('DEAD-FLOOR-3010')};
            /* אינווריאנטה: התנגשות = אין יעד מחייב, אין paramFix, אין מעקב */
            {const snap=paramSnap(ALL);
             o.clashLeak=ALL.filter(x=>x.floorClash&&((x.act||[]).some(a=>BIND.test(a))
               ||x.paramFix||Object.prototype.hasOwnProperty.call(snap,x.pn)))
               .map(x=>`${x.pn} paramFix=${!!x.paramFix} act="${(x.act||[]).filter(a=>BIND.test(a)).join(' / ')}"`);
             o.clashN=ALL.filter(x=>x.floorClash).length;}
            o.dead=detail('DEAD-FLOOR');
            o.deadWhy=(()=>{const r=ALL.find(x=>x.pn==='DEAD-FLOOR');
              return r?(r.why||[]).map(w=>w[1]).join(' | '):''})();
            /* אף שורה אינה נושאת גם «לאפס/לוודא שמאופסים» וגם «להעלות» */
            o.bothWays=ALL.filter(x=>{const a=(x.act||[]).join(' | ');
              return /לאפס נקודת הזמנה|ROP\/SS מאופסים/.test(a)&&act.test(a)})
              .map(x=>`${x.pn}: ${(x.act||[]).join(' | ')}`);

            /* HOLD_EXCESS (22.11): בפריט מושהה ההמלצה היא הערך שב-SAP בכוונה; החוק נבדק על הערך המחושב (holdRaw) */
            o.ropFormula=ALL.filter(x=>!x.isOD&&(x.holdRaw?x.holdRaw.rop:x.sugROP)<Math.ceil(x.dLT+(x.holdRaw?x.holdRaw.ss:x.sugSS))).map(x=>x.pn);
            return o})(),
          inv:{ssGtRop:ALL.filter(x=>x.sugSS>x.sugROP).length,
               header:(COLS.find(c=>c[0]==='risk')||[])[1]},
          rank:(()=>{const ex=Q.excess.filter(x=>x.expCap>0);
            const ord=[...ex].sort((a,b)=>cmpMoneyDesc(a,b,'expCap'))
              .map(x=>({pn:x.pn,cur:curKey(x),cap:x.expCap}));
            const blocks=[];for(const r of ord){if(!blocks.length||blocks[blocks.length-1][0]!==r.cur)blocks.push([r.cur,[]]);
              blocks[blocks.length-1][1].push(r)}
            return {ord,blocks:blocks.map(([c,l])=>[c,l.length]),
              desc:blocks.every(([c,l])=>l.every((r,i)=>i===0||l[i-1].cap>=r.cap)),
              cut:cut80(ex.slice().sort((a,b)=>cmpMoneyDesc(a,b,'expCap')),'cap')}})(),
          cur:{usd:g('CUR-USD'),eur:g('CUR-EUR'),ils:g('CUR-ILS')}}});
 const out=[],ok=(n,c,x)=>out.push((c?'PASS':'FAIL')+' · '+n+(x?'  ['+x+']':''));
 // A · חודש אזילה אינו יוצר מלאי ביטחון יש מאין
 /* SS_LTVAR (12.11): גם ביקוש שטוח נושא את סיכון הספק, ולכן SS אינו 0 — הוא
    בדיוק ⌈Z × קצב·p·LT⌉, בלי שום תרומה מתנודת הביקוש. חודש אזילה שהיה
    מנפח את σ (3.02 לפני התיקון) היה מעלה את SS מעל החלק הזה, והבדיקה תיפול. */
 /* SS_FREQ (1.1.2027): שני הפריטים נצרכים כמעט כל חודש, ולכן ההמלצה היא 3 ו-2.75 חודשי ביטחון.
    הטענה על הנוסחה הסטטיסטית נבדקת כמו קודם, על החישוב שלפני המטריצה (mxOldSS). */
 ok('ביקוש שטוח → סטיית תקן 0, וה-SS הסטטיסטי הוא סיכון הספק בלבד',o.clean.sd===0&&o.clean.mxOld===o.clean.supSS,
    `sd=${o.clean.sd} SS=${o.clean.mxOld} · סיכון ספק בלבד ${o.clean.supSS}`);
 ok('חודש אזילה אינו מנפח את סטיית התקן',o.so.sd===0&&o.so.mxOld===o.so.supSS,
    `sd=${o.so.sd} SS=${o.so.mxOld} · סיכון ספק בלבד ${o.so.supSS} (לפני התיקון: σ 3.02 / SS 6)`);
 ok('ובשניהם ההמלצה היא חודשי הביטחון לפי התדירות: 11 ו-10 מתוך 11',o.clean.sugSS===30&&o.clean.mxSS===30&&o.so.sugSS===28&&o.so.mxSS===28,
    `${o.clean.sugSS} · ${o.so.sugSS}`);
 // TODAY_RULE — מי נכנס לרשימת הבוקר ומי לא
 ok('מלאי שמכסה את החודש אינו ברשימת הבוקר, גם מתחת לנקודת ההזמנה',
    !o.today.aIn,
    `מלאי ${o.today.aFree} · קצב ${o.today.aRate} · ROP ב-SAP ${o.today.aRop} · חסר לפי הכלל הישן ${o.today.aMiss}`);
 ok('ובאמת אין לו מה שלא יסופק החודש',o.today.aUns===0,'לא יסופק '+o.today.aUns);
 ok('לקוח ממתין ואפס על המדף נכנס — גם כשהרכש הפתוח "מכסה"',
    o.today.bIn,
    `לקוח ${o.today.bCust} · מדף ${o.today.bFree} · רכש ${o.today.bPo} · חסר לפי הכלל הישן ${o.today.bMiss}`);
 ok('והוא בשכבה 1',o.today.bTier==='t1',o.today.bTier);
 ok('פריט מסומן «טופל» אינו ברשימת הבוקר',o.today.marked===0,o.today.marked+' מסומנים');
 // B3 · פיק היסטורי אינו מקור עצמאי למלאי ביטחון
 /* עד SS_LTVAR ההוכחה הייתה SS < ⌈½·פיק⌉. מאז, פריט פעיל (≥5 יח׳/חודש) ב-95%,
    ו-SS של הפריט הזה (16) עובר את רצפת-הפיק הישנה (15) מסיבה שאינה הפיק:
    σ × Z בתוקף. ההוכחה המדויקת: SS שווה בדיוק לנוסחה, בלי איבר פיק. */
 ok('פיק גדול אינו מייצר מלאי ביטחון מחוץ לנוסחה',
    o.lumpy.ssStat===o.lumpy.formula&&o.lumpy.sugSS===Math.max(o.lumpy.formula,o.lumpy.ssMin),
    `פיק ${o.lumpy.peak} · ${o.lumpy.pattern} · SS=${o.lumpy.sugSS} = נוסחה ${o.lumpy.formula} (רצפת-הפיק הישנה: ${o.lumpy.halfPeak})`);
 ok('ומלאי הביטחון הוא בדיוק max(סטטיסטי, ssMin)',
    o.lumpy.sugSS===Math.max(o.lumpy.ssStat,o.lumpy.ssMin),
    `max(${o.lumpy.ssStat}, ${o.lumpy.ssMin}) = ${o.lumpy.sugSS}`);
 ok('הכלי לא זיהה כאן פיק — ולכן גם לא הגן מפניו',o.lumpy.spikes===0,
    `${o.lumpy.spikes} פיקים`);
 ok('לאף פריט אין מלאי ביטחון ממקור רביעי',o.noThirdSource.length===0,
    o.noThirdSource.join(' | '));
 // B · רצף אזילה מזוהה ואינו נראה כירידת ביקוש
 ok('אזילה של 3 חודשים מזוהה',o.run.drops===3,`drops=${o.run.drops} (לפני: 0)`);
 ok('רצף אזילה אינו מוצג כירידה בביקוש',o.run.trend===0,`מגמה ${o.run.trend}% (לפני: -40%)`);
 // B1 · אזילה בעבר מול חשיפה היום — שני מצבים שונים, שני מסלולים שונים
 ok('אזילה בעבר + מכוסה היום → לא במניעת חוסר',o.run.q!=='prevent',
    `מסלול ${o.run.q} · ${o.run.cat} (לפני: prevent · ייתכן שאזל ולא נרשם)`);
 ok('ומקבל את הלקח הפרמטרי כהחלטה הראשונה',/נקודת הזמנה|מלאי ביטחון|אין פעולה/.test(o.run.act),o.run.act);
 ok('אימות מול המוסך יורד ממקום ההחלטה',!/סגירת מוסך/.test(o.run.act)&&/סגירת מוסך/.test(o.run.acts),o.run.act);
 ok('אינו מדורג כחומרה 2',o.run.sev<2,`sev=${o.run.sev} (לפני: 2)`);
 ok('אותה אזילה כשהפריט חשוף היום → כן ייתכן שאזל ולא נרשם',
    o.runOpen.q==='prevent'&&o.runOpen.cat==='ייתכן שאזל ולא נרשם',`${o.runOpen.q} · ${o.runOpen.cat}`);
 ok('ואז ההחלטה היא השלמת הכמות',/להשלים/.test(o.runOpen.act),o.runOpen.act);
 ok('ההודעה מציינת את אורך הרצף',/3 החודשים/.test(o.runOpen.acts),o.runOpen.acts);
 // B2 · פריט ספורדי אינו אזילה — חודשי אפס הם היעדר ביקוש, לא חוסר מלאי
 ok('פריט ספורדי (3 מתוך 11) אינו מסווג אזילה',o.spor.drops===0,
    `drops=${o.spor.drops} · ${o.spor.cat}`);
 ok('פריט בשני קצוות בלבד אינו מסווג אזילה',o.edge.drops===0,
    `drops=${o.edge.drops} · ${o.edge.cat}`);
 // E · רכש פתוח בלי ETA אינו כיסוי — ההחלטה היא הכמות, לא בירור מול הספק
 ok('מלאי שלא מכסה חודש אינו מסווג מעקב אספקה',o.eta.q!=='follow'&&o.eta.cat!=='מעקב אספקה',
    `${o.eta.q} · ${o.eta.cat} (לפני: follow · מעקב אספקה)`);
 ok('וההחלטה היא הכמות החסרה',/^להשלים \d+ יח׳/.test(o.eta.act),o.eta.act);
 ok('בירור ה-ETA יורד לפעולה נלווית',!/ETA|Back Order/.test(o.eta.act)&&/ETA/.test(o.eta.acts),o.eta.act);
 ok('הלקוח הממתין והרכש הפתוח מוזכרים בהסבר',/500/.test(o.eta.acts),o.eta.acts.slice(0,60));
 // חומרה 3 רק כשאין מה למכור מחר בבוקר
 ok('"אוזל החודש" עם מלאי אפס מקבל חומרה 3',o.eta.sev===3,`sev=${o.eta.sev} (לפני: 2)`);
 ok('אותו מבנה עם מלאי שנשחק נשאר חומרה 2',o.etaWet.sev===2,`sev=${o.etaWet.sev} · ${o.etaWet.cat}`);
 ok('אותו מבנה מתחת לסף הצריכה נשאר מעקב אספקה',o.fok.cat==='מעקב אספקה',
    `${o.fok.q} · ${o.fok.cat}`);

 // C · ביקוש זעום עם פרמטרים גבוהים ב-SAP
 ok('פריט 2 יח׳/שנה עם ROP=200 אינו "תקין"',o.low.cat!=='תקין',o.low.cat);
 ok('ומוצע לו אפס',o.low.sugROP===0&&o.low.sugSS===0&&/ל-0/.test(o.low.act),o.low.act);
 /* C1–C6 · מדרגות זמינות לפי מחיר — ראה LOWDEM_TIERS.
    הכלל הקודם היה בינארי (מתחת ל-50$ → 1, אחרת 0) וענה על «להחזיק או
    לא» ולא על «כמה». עם זמן אספקה 120 יום, רצפה של 1 על פריט שנצרך
    שלוש פעמים בשנה משאירה את המדף ריק שני שלישים מהשנה.
    הרצפה = min(תקרה, max(רצפת המדרגה, צריכה שנתית)). */
 ok('פריט זול בלהקה מקבל את רצפת המדרגה ולא 1',
    o.cheap.sugROP===3&&o.cheap.sugSS===3,`sugROP=${o.cheap.sugROP} sugSS=${o.cheap.sugSS} (לפני: 1/1, ולפני כן 0/0)`);
 ok('וההמלצה אומרת את המספר החדש',/ל-3/.test(o.cheap.act),o.cheap.act);
 ok('ההסבר מנמק במחיר וללא המרת מטבע',/\$5/.test(o.cheap.acts+o.cheap.why),o.cheap.why);
 ok('ההסבר נוקב בשם המדרגה',/מדרגת/.test(o.cheap.why+o.cheap.acts),o.cheap.why);
 /* הסיווג השתנה בכוונה (ראה SAP_SPLIT ב-index.html): «מינימום לפי מחיר»
    יצאה מ«מספר לתקן ב-SAP» לדלת משלה, ו-paramFix כבוי שם כדי שההחלטה
    הזאת — שהיא מדיניות אחת לכל המדרגה — לא תיכנס לקובץ הפרמטרים
    ל-SAP. כוונת הבדיקה נשמרת ומתחדדת: הפריט אינו «תקין», יש לו
    שורת עבודה, והיא בדלת הנכונה. */
 ok('פריט זול בלי נוכחות ב-SAP מקבל שורת עבודה',
    o.cheap0.cat==='מינימום לפי מחיר'&&o.cheap0.q==='tier',
    `${o.cheap0.q} · ${o.cheap0.cat} (לפני: quality · מספר לתקן ב-SAP)`);
 /* ‎paramFix‎ כן דלוק — הוא הסמן ש«מישהו נושא את ההחלטה», ובדיקת
    «אין פער שאיש אינו מדווח עליו» נשענת עליו. ההפרדה מקובץ ה-SAP
    נעשית לפי הסיווג, ולכן זו הבדיקה הנכונה כאן. */
 ok('ושורת העבודה אינה נכנסת לקובץ הפרמטרים השוטף ל-SAP',
    o.cheap0.paramFix===true&&o.cheap0.tierFloor===true,
    `paramFix=${o.cheap0.paramFix} tierFloor=${o.cheap0.tierFloor}`);
 ok('וההחלטה היא לקבוע 3',/לקבוע נקודת הזמנה 3/.test(o.cheap0.act),o.cheap0.act);
 /* הבקשה המפורשת: «פריטים עם צריכה בודדת עם FOB נמוך, אני רוצה
    להחזיק במלאי». יחידה אחת בשנה ב-2$ — הרצפה היא 3, לא 1. */
 ok('צריכה בודדת במחיר זניח מקבלת 3 ולא 1',
    o.oneA.sugROP===3&&o.oneA.sugSS===3,`d12=1 · $2 → sugROP=${o.oneA.sugROP}`);
 /* אותה צריכה בדיוק (2 יח׳), רק המחיר משתנה — כל מדרגה ותשובתה */
 ok('מדרגה A ($9) → 3',o.tA.sugROP===3,`sugROP=${o.tA.sugROP}`);
 ok('מדרגה B ($29) → 2',o.tB.sugROP===2,`sugROP=${o.tB.sugROP}`);
 ok('מדרגה C ($79) → 2',o.tC.sugROP===2,`sugROP=${o.tC.sugROP}`);
 ok('מעל הסף ($81) → 0, אין רצפה',o.tOut.lowFloor===0&&o.tOut.sugROP===0,
    `lowFloor=${o.tOut.lowFloor} sugROP=${o.tOut.sugROP}`);
 ok('הרצפה עולה כשהמחיר יורד, ולעולם לא להפך',
    o.tA.sugROP>=o.tB.sugROP&&o.tB.sugROP>=o.tC.sugROP&&o.tC.sugROP>o.tOut.sugROP,
    `${o.tA.sugROP} ≥ ${o.tB.sugROP} ≥ ${o.tC.sugROP} > ${o.tOut.sugROP}`);
 ok('150 ש"ח נופל במדרגת ILS ומקבל 2',o.ils150.lowFloor===2,`lowFloor=${o.ils150.lowFloor}`);
 ok('150 דולר אינו זול — מעל סף ה-USD',o.usd150.lowFloor===0&&o.usd150.sugROP===0,
    `lowFloor=${o.usd150.lowFloor} sugROP=${o.usd150.sugROP}`);
 ok('אותו מספר, שני מטבעות, שתי תשובות — אין המרה',
    o.ils150.sugROP!==o.usd150.sugROP,`ILS→${o.ils150.sugROP} · USD→${o.usd150.sugROP}`);
 // C4 · הפרמטר שמחזיר את המלאי — ראה הפוסט-פאס ב-classify
 ok('מלאי איטי עם נקודת הזמנה חורגת נשאר באותו תור',o.slowBad.q==='excess',
    `${o.slowBad.q} · ${o.slowBad.cat}`);
 ok('אך מקבל גם את ההחלטה על הפרמטר',/לעדכן נקודת הזמנה/.test(o.slowBad.acts),o.slowBad.acts);
 ok('וההסבר אומר למה הקטנת מלאי לבדה לא תחזיק',/יזמין בחזרה/.test(o.slowBad.why),o.slowBad.why);
 ok('והוא נכנס למעקב היישום',o.slowBad.paramFix===true,`paramFix=${o.slowBad.paramFix}`);
 ok('אותו פריט עם נקודת הזמנה 1 אינו מקבל את ההערה',
    !/לעדכן נקודת הזמנה/.test(o.slowOk.acts)&&o.slowOk.paramFix!==true,
    `paramFix=${o.slowOk.paramFix} · ${o.slowOk.acts}`);
 ok('ההחלטות נשארות עד 4',o.slowBad.actN<=4,`${o.slowBad.actN} החלטות`);
 // D · כיוון ההמלצה נגזר מהמספרים — אבל בדלת «ירידה בביקוש» אין «העלאת»
 // (DROP_NO_RAISE, 18.11): ROP מחושב מעל SAP → להשאיר את ערך SAP
 ok('ירידה בביקוש, ROP מוצע גבוה → «להשאיר», לא «העלאת»',
    o.dec.sugROP>o.dec.rop&&!/העלאת/.test(o.dec.act)&&o.dec.act.startsWith(`להשאיר את נקודת ההזמנה ב-SAP (${o.dec.rop}) — לא מעלים בזמן ירידה בביקוש`),o.dec.act);
 // מטבע — BZ נקוב במטבע של BE, ואסור להציג אותו כשקלים או לחבר מטבעות
 const cur=await p.evaluate(()=>{
  const cap=ALL.filter(r=>r.expCap>0);
  const one=ALL.find(r=>r.pn==='CUR-USD');
  return {itemCell:(()=>{const i=ALL.indexOf(one);return i<0?'':(one.currency||'')})(),
   mix:moneyMix(cap,r=>r.expCap),
   usdTxt:money(one.expCap,one.currency),
   ilsTxt:money(one.expCap,'ILS'),
   symbols:[...new Set(cap.map(r=>curSym(r.currency)))].sort().join('')}});
 // תקלה 1 · הכלל SS≤ROP רץ אחרי הרצפות
 ok('אין שום פריט שבו מלאי הביטחון המוצע גדול מנקודת ההזמנה המוצעת',
    o.inv.ssGtRop===0,`${o.inv.ssGtRop} חריגים`);
 ok('SAP ss=1 rop=3 בלי קצב → ההמלצה קוהרנטית',
    o.guard.sugSS<=o.guard.sugROP&&o.guard.sugROP>=1,
    `sugSS=${o.guard.sugSS} sugROP=${o.guard.sugROP} (לפני: 1 / 0)`);
 // תקלה 8 · כותרת ההון הכלוא בלי סימן מטבע
 ok('כותרת "כסף תקוע" אינה נוקבת מטבע',!/[₪$€]/.test(o.inv.header||''),o.inv.header);
 // תקלה 2 · דירוג כספי בבלוקים לפי מטבע, בלי המרה
 ok('כל מטבע יושב בבלוק רציף אחד',
    o.rank.blocks.length===new Set(o.rank.blocks.map(b=>b[0])).size,
    JSON.stringify(o.rank.blocks));
 ok('בתוך כל בלוק הסדר יורד לפי הסכום',o.rank.desc,
    o.rank.ord.slice(0,4).map(r=>`${r.cur} ${r.cap}`).join(' · '));
 ok('קו ה-80% מחושב לכל מטבע בנפרד',
    !!o.rank.cut.byCur&&Object.keys(o.rank.cut.byCur).length>1,
    JSON.stringify(Object.entries(o.rank.cut.byCur||{}).map(([c,v])=>`${c}: ${v.n}/${v.count}`)));
 ok('פריט דולרי מוצג ב-$ ולא ב-₪',/^\$/.test(cur.usdTxt),`${cur.usdTxt} (היה ${cur.ilsTxt})`);
 ok('סכום מפוצל לפי מטבע ולא מחובר',cur.mix.split(' · ').length>1,cur.mix);
 ok('כל המטבעות בקטלוג מיוצגים',cur.symbols.length>1,cur.symbols);
 // פקיעת סימונים — ראה MARK_TTL
 const mkx=await p.evaluate(()=>{
  const t=ALL.find(x=>x.sev>0)||ALL[0], k=markKey(t), ago=d=>Date.now()-d*864e5;
  const snap=()=>{const r=ALL.find(x=>x.pn===t.pn);
    return {cat:r.cat,q:Object.keys(Q).find(z=>Q[z].includes(r)),stale:!!r.markStale,
      note:(r.why||[]).map(w=>w[1]).find(x=>/פג/.test(x))||''}};
  const run=(type,days)=>{MARKS[k]={t:type,ts:ago(days)};Q=classify(ALL);return snap()};
  const o={base:(()=>{delete MARKS[k];Q=classify(ALL);return snap()})(),
   ttl:{handled:markTTL('handled')/864e5,campaign:markTTL('campaign')===Infinity?'∞':markTTL('campaign')/864e5,
        ignore:markTTL('ignore')/864e5,ondemand:markTTL('ondemand')/864e5},
   handledFresh:run('handled',2), handledStale:run('handled',10),
   campFresh:run('campaign',100), campStale:run('campaign',200), campOld:run('campaign',2000),
   ignoreStale:run('ignore',200)};
  MARKS[k]={t:'ondemand',ts:ago(200)};Q=classify(ALL);
  o.odStale=(()=>{const r=ALL.find(x=>x.pn===t.pn);return {cat:r.cat,odStale:!!r.odStale}})();
  delete MARKS[k];Q=classify(ALL);o.after=snap();
  return o});
 ok('«טופל» פג אחרי שבוע — נגזר מקצב של שני דוחות ביום',mkx.ttl.handled===7,`${mkx.ttl.handled} ימים`);
 /* NEUTRAL (19.11): «קמפיין» הוא נטרול — אינו פג, עד שהמעתד מבטל. «התעלם» ו«לפי דרישה» — חצי שנה כמו קודם */
 ok('«התעלם» ו«לפי דרישה» פגים אחרי חצי שנה; «קמפיין» — בלי תפוגה',
    mkx.ttl.campaign==='∞'&&mkx.ttl.ignore===183&&mkx.ttl.ondemand===183,JSON.stringify(mkx.ttl));
 ok('«טופל» בן יומיים עדיין מסתיר',mkx.handledFresh.q==='marked'&&mkx.handledFresh.cat==='טופל',
    `${mkx.handledFresh.q} · ${mkx.handledFresh.cat}`);
 ok('«טופל» בן 10 ימים מחזיר את הפריט לסיווג האמיתי',
    mkx.handledStale.q!=='marked'&&mkx.handledStale.cat===mkx.base.cat,
    `${mkx.handledStale.q} · ${mkx.handledStale.cat} (בסיס: ${mkx.base.cat})`);
 ok('וההסבר אומר שהסימון פג',/פג/.test(mkx.handledStale.note),mkx.handledStale.note);
 ok('«קמפיין» בן 100 יום עדיין מסתיר',mkx.campFresh.q==='marked',mkx.campFresh.q);
 ok('«קמפיין» בן 200 יום — וגם בן 2000 — עדיין מסתיר (נטרול עד ביטול)',mkx.campStale.q==='marked'&&mkx.campOld.q==='marked'&&!mkx.campStale.stale&&!mkx.campOld.stale,
    `${mkx.campStale.q} · ${mkx.campOld.q}`);
 ok('«הוצא ידנית מהרשימה» בן 200 יום פג',mkx.ignoreStale.q!=='marked'&&mkx.ignoreStale.stale,
    `${mkx.ignoreStale.q} · ${mkx.ignoreStale.note}`);
 ok('«לפי דרישה» שפג ממשיך למסלול שלו ולא לסיווג רגיל',
    mkx.odStale.odStale===true&&mkx.odStale.cat==='עדכון פרמטרים',JSON.stringify(mkx.odStale));
 /* TERMS שלב 3 (23.11): הסיווג «מספר לתקן ב-SAP» נקרא עכשיו «עדכון פרמטרים» — אותו ענף, אותו paramFix */
 ok('הסרת הסימון מחזירה את המצב המקורי',
    mkx.after.cat===mkx.base.cat&&!mkx.after.stale,`${mkx.after.cat} (בסיס ${mkx.base.cat})`);
 // המסך הראשי לא נשאר ריק כשאין חוסרים
 const scr=await p.evaluate(()=>({track,shortN:decisionList('short').length,
   rows:document.querySelectorAll('#tbl tbody tr[data-i]').length,
   empty:(document.querySelector('#tbl tbody .empty')||{}).textContent||''}));
 ok('כשאין חוסרים — המסך עובר למסלול שיש בו עבודה',
    scr.shortN===0?(scr.track!=='short'&&scr.rows>0):true,
    `מסלול=${scr.track} · חוסרים=${scr.shortN} · שורות=${scr.rows}`);
 // ============ מלאי ביטחון ידני — ששת המקרים של המפרט ============
 {const F=o.ssf, E=F['SSF-EXPENSIVE'];
  ok('1 · ביקוש זעום בפריט יקר — רצפת ssMin נשמרת',
     E.sugSS===5&&E.sugROP===5&&E.ssSrc==='sap',
     `rate=${E.rate} ssStat=${E.ssStat} ssMin=${E.ssMin} → SS=${E.sugSS} ROP=${E.sugROP} (לפני התיקון: 0 / 0)`);
  const C=F['SSF-CHEAP'];
  ok('2 · אותו ביקוש בפריט זול — רצפת המחיר (3) נמוכה מ-ssMin (5), ו-ssMin גובר',
     C.lowFloor===3&&C.sugSS===5&&C.ssSrc==='sap',
     `מדיניות=${C.lowFloor} ssMin=${C.ssMinEff} → SS=${C.sugSS} (לפני התיקון: 3)`);
  const Z=F['SSF-ZERO-RATE'];
  ok('3 · קצב מחושב אפס עם רצפה חיובית — הרצפה אינה מתאפסת',
     Z.rate===0&&Z.ssStat===0&&Z.sugSS===4&&Z.sugROP===4,
     `rate=${Z.rate} ssStat=${Z.ssStat} → SS=${Z.sugSS} ROP=${Z.sugROP}`);
  const S=F['SSF-STAT-WINS'];
  ok('4 · SS סטטיסטי גבוה משתי הרצפות — הוא שקובע',
     S.ssSrc==='stat'&&S.sugSS===S.ssStat&&S.sugSS>S.ssMinEff&&S.sugSS>S.lowFloor,
     `ssStat=${S.ssStat} ssMin=${S.ssMinEff} מדיניות=${S.lowFloor} → SS=${S.sugSS}`);
  const FR=F['SSF-FREQ-WINS'];
  ok('4ב · נצרך כל חודש — 3 חודשי ביטחון גבוהים מהסטטיסטי ומשתי הרצפות, והם שקובעים',
     FR.ssSrc==='freq'&&FR.sugSS===60&&FR.sugSS>FR.ssStat&&FR.sugSS>FR.ssMinEff&&FR.sugSS>FR.lowFloor&&FR.xSS===60&&FR.xSrc==='חודשי ביטחון לפי תדירות'&&/קבע: חודשי ביטחון לפי תדירות/.test(FR.card),
     `ssStat=${FR.ssStat} ssMin=${FR.ssMinEff} מדיניות=${FR.lowFloor} → SS=${FR.sugSS} · ${FR.xSrc} · ${(FR.card.match(/קבע: [^ ]+( [^ ]+){0,4}/)||[''])[0]}`);
  const P=F['SSF-POLICY-WINS'];
  ok('5 · רצפת מדיניות גבוהה משני המרכיבים האחרים — היא שקובעת',
     P.ssSrc==='policy'&&P.sugSS===P.lowFloor&&P.lowFloor>P.ssMinEff&&P.lowFloor>P.ssStat,
     `ssStat=${P.ssStat} ssMin=${P.ssMinEff} מדיניות=${P.lowFloor} → SS=${P.sugSS}`);
  // 6 · ההחרגות — אותה ssMin=5, ואף אחת מהן אינה מקבלת המלצת רכש חדשה
  for(const [pn,why] of [['SSF-PD','PD'],['SSF-ONDEMAND','לפי דרישה'],['SSF-NOSTOCK','גמר המלאי']]){
   const x=F[pn];
   ok(`6 · ההחרגה «${why}» נשמרה — ssMin=5 אינו יוצר SS/ROP`,
      x&&x.sugSS===0&&x.sugROP===0,
      x?`SS=${x.sugSS} ROP=${x.sugROP} ssMin=${x.ssMin} ssMinEff=${x.ssMinEff}`:'לא נמצא');}
  {const K=F['ROPMIN-KEEP'];
   ok('נוכחות מינימלית — בלי רצפה ובלי קצב, ROP ו-SS נשארים 1 ולא 0',
      K&&K.sugROP===1&&K.sugSS===1&&K.ssStat===0&&K.ssMinEff===0&&K.lowFloor===0,
      K?`ssStat=${K.ssStat} ssMin=${K.ssMinEff} מדיניות=${K.lowFloor} → SS=${K.sugSS} ROP=${K.sugROP}`:'לא נמצא');}
 // ============ הפער מול SAP — 350 הפריטים ששתקו ============
 ok('המלצת הקטנת המלאי נעצרת ברצפה ולא באפס',
    F.slow&&F.slow.keepsFloor===F.slow.sugSS&&F.slow.sugSS>0,
    F.slow?`מלאי ${F.slow.stock} · להקטין ${F.slow.excessQty} · נשאר ${F.slow.keepsFloor} · רצפה ${F.slow.sugSS} (לפני התיקון נשארה 1)`:'לא נמצא');
 ok('ואותה שורה אומרת גם מה לעשות עם הפרמטר',
    F.slow&&F.slow.noted&&F.slow.acted&&F.slow.paramFix,
    F.slow?F.slow.acts:'לא נמצא');
 /* «ההערה» היא שורת ה-why של הרונג החדש. הפריט הזה כן מקבל החלטת
    פרמטר — מהרונג ההפוך, «הפרמטר שמחזיר את המלאי» — וזה בדיוק הנכון. */
 ok('פריט שהפרמטרים שלו כבר מעל הרצפה אינו מקבל את ההערה החדשה',
    F.slowOk&&!F.slowOk.noted,
    F.slowOk?`ss ${F.slowOk.ss}→${F.slowOk.sugSS} rop ${F.slowOk.rop}→${F.slowOk.sugROP} · ${F.slowOk.acts}`:'לא נמצא');
 ok('אין פער בין הרצפה ל-SAP שאיש אינו מדווח עליו',
    F.unreported.length===0,F.unreported.slice(0,5).join(' · '));
 ok('אין המלצת הקטנה שמורידה מתחת לרצפה',
    F.cutsBelow.length===0,F.cutsBelow.slice(0,5).join(' · '));
 ok('אין שורה שאומרת «אין פעולה נדרשת» לצד המלצת פרמטר',
    F.contradict.length===0,F.contradict.join(' · '));
 ok('«הכרית לא תשוחזר» נאמר רק כשנקודת ההזמנה מתחת לרצפה',
    F.falseAlarm.length===0,F.falseAlarm.slice(0,5).join(' · '));
 /* ============ שתי ההתנגשויות שדורשות סימון בפועל ============
    הסימון מוחל, נמדד, ומוסר — כדי ששאר הקובץ ימשיך על לוח נקי. */
 const mrk=await p.evaluate(()=>{
  const act=/לעדכן מלאי ביטחון ל-|לעדכן נקודת הזמנה ל-/;
  const kM=markKey(ALL.find(x=>x.pn==='MARK-FLOOR')),
        kO=markKey(ALL.find(x=>x.pn==='ODMARK-FLOOR'));
  MARKS[kM]={t:'ignore',ts:Date.now()};MARKS[kO]={t:'ondemand',ts:Date.now()};
  Q=classify(ALL);
  const xp=pn=>{const r=ALL.find(x=>x.pn===pn);
    const h=XCOLS.map(c=>c[0]),v=XCOLS.map(c=>{try{return c[1](r)}catch(_){return ''}});
    const at=n=>v[h.indexOf(n)];
    return {odMarked:!!r.odMarked,mark:r.mark?r.mark.t:null,cat:r.cat,
      ssMinEff:r.ssMinEff,lowFloor:r.lowFloor,ssSrc:r.ssSrc,paramFix:!!r.paramFix,
      acts:(r.act||[]).join(' | '),
      xSS:at('SS מוצע'),xEff:at('רצפת ssMin בתוקף'),xRaw:at('רצפת ssMin מ-SAP'),
      xPol:at('רצפת מדיניות'),xSrc:at('מקור SS')}};
  const o={marked:xp('MARK-FLOOR'),odMark:xp('ODMARK-FLOOR'),
   markedActs:Q.marked.filter(x=>(x.act||[]).some(a=>act.test(a)))
     .map(x=>`${x.pn} [${x.cat}]: ${(x.act||[]).join(' | ')}`),
   markedFix:Q.marked.filter(x=>x.paramFix).map(x=>x.pn),
   odLeak:ALL.filter(x=>x.isOD&&((x.ssMinEff||0)>0||(x.lowFloor||0)>0))
     .map(x=>`${x.pn} ssMinEff=${x.ssMinEff} lowFloor=${x.lowFloor}`)};
  /* הסרת הסימון חייבת להחזיר את השדות הנגזרים לערכם המקורי */
  delete MARKS[kM];delete MARKS[kO];Q=classify(ALL);
  o.restored=(()=>{const r=ALL.find(x=>x.pn==='ODMARK-FLOOR');
    return {ssMinEff:r.ssMinEff,lowFloor:r.lowFloor,ssSrc:r.ssSrc,sugSS:r.sugSS}})();
  return o});

 const ACTRE=/לעדכן מלאי ביטחון ל-|לעדכן נקודת הזמנה ל-/;
 // ============ שלוש ההתנגשויות שנמצאו בביקורת ============
 // 1 · מלאי מת עם רצפה מאושרת
 ok('מלאי מת עם רצפה אינו מקבל שתי הוראות הפוכות',
    F.dead&&!ACTRE.test(F.dead.acts||'')&&/להכריע/.test(F.dead.acts||''),
    F.dead?F.dead.acts:'לא נמצא');
 ok('וההתנגשות נאמרת במפורש',/התנגשות מדיניות/.test(F.deadWhy),
    (F.deadWhy.match(/התנגשות מדיניות[^|]*/)||[''])[0].slice(0,110));
 /* שלושת מצבי הפרמטרים — אותם 20 יח׳ ואותה רצפה 5 */
 for(const [k,lbl] of [['base','0/0'],['p1010','10/10'],['p3010','30/10']]){
  const c=F.deadCases[k];
  ok(`התנגשות ${lbl} · אין יעד פרמטרים מחייב לפני ההכרעה`,
     c&&c.floorClash&&c.bind.length===0&&c.decide,
     c?`ROP/SS ${c.rop}/${c.ss} · רצפה ${c.sugSS} · ${c.acts}`:'לא נמצא');
  ok(`התנגשות ${lbl} · אינה נספרת כתיקון פרמטרים שהוחלט עליו`,
     c&&!c.paramFix&&!c.inSnap,
     c?`paramFix=${c.paramFix} · במעקב היישום=${c.inSnap}`:'לא נמצא');
  /* עם ROP=0 אין סיכון להזמנה חוזרת — SAP לא יזמין מעצמו כלל, ולכן
     אזהרה שם הייתה שקר. היא נדרשת בדיוק במצבים שבהם ROP פעיל. */
  const wantReorder=k!=='base';
  ok(`התנגשות ${lbl} · ההתנגשות נאמרת${wantReorder?' וסיכון ההזמנה החוזרת נשאר גלוי':' (ROP=0 — אין סיכון להזמנה חוזרת)'}`,
     c&&c.clash&&c.reorder===wantReorder,
     c?`התנגשות=${c.clash} · סיכון=${c.reorder} · ${c.why.slice(-150)}`:'לא נמצא');}
 ok('ב-30/10, שבו המלאי הפנוי ≤ ROP, נשארת האזהרה החריפה עצמה',
    F.deadCases.p3010&&F.deadCases.p3010.ropRisk,
    F.deadCases.p3010?F.deadCases.p3010.why:'לא נמצא');
 ok('אף פריט בהתנגשות אינו נושא יעד, paramFix או מעקב יישום',
    F.clashLeak.length===0,`${F.clashN} בהתנגשות · ${F.clashLeak.slice(0,3).join(' · ')}`);
 ok('אין שורה בקטלוג שאומרת גם לאפס וגם להעלות',
    F.bothWays.length===0,F.bothWays.slice(0,3).join(' · '));
 // 2 · סימון ידני תקף
 ok('פריט עם סימון תקף אינו מקבל המלצת פרמטר',
    mrk.markedActs.length===0,mrk.markedActs.slice(0,3).join(' · '));
 ok('ואינו נושא paramFix',mrk.markedFix.length===0,mrk.markedFix.join(' · '));
 ok('והסימון עצמו עדיין מוצג',mrk.marked.cat==='הוצא ידנית מהרשימה'&&mrk.marked.mark==='ignore',
    `${mrk.marked.cat} · ${mrk.marked.acts}`);
 // 3 · ייצוא אחרי סימון «לפי דרישה»
 ok('סימון «לפי דרישה» מאפס את הרצפה שבתוקף ואת מקור ה-SS',
    mrk.odMark&&mrk.odMark.odMarked&&mrk.odMark.ssMinEff===0&&mrk.odMark.lowFloor===0&&mrk.odMark.ssSrc==='od',
    mrk.odMark?`ssMinEff=${mrk.odMark.ssMinEff} lowFloor=${mrk.odMark.lowFloor} src=${mrk.odMark.ssSrc}`:'לא נמצא');
 ok('הייצוא עקבי — בתוקף 0, מקור «לפי דרישה»',
    mrk.odMark&&mrk.odMark.xSS===0&&mrk.odMark.xEff===0&&mrk.odMark.xPol===0&&mrk.odMark.xSrc==='לפי דרישה — ללא מלאי ביטחון',
    mrk.odMark?`SS=${mrk.odMark.xSS} בתוקף=${mrk.odMark.xEff} מדיניות=${mrk.odMark.xPol} מקור=${mrk.odMark.xSrc}`:'לא נמצא');
 ok('והערך הגולמי מ-SAP נשמר לתיעוד',mrk.odMark&&mrk.odMark.xRaw===5,
    mrk.odMark?'רצפת ssMin מ-SAP = '+mrk.odMark.xRaw:'לא נמצא');
 ok('הסרת הסימון מחזירה את הרצפה שבתוקף',
    mrk.restored.ssMinEff===5&&mrk.restored.ssSrc==='sap'&&mrk.restored.sugSS===5,
    `ssMinEff=${mrk.restored.ssMinEff} src=${mrk.restored.ssSrc} SS=${mrk.restored.sugSS}`);
 ok('אף פריט מוחרג אינו מתאר רצפה בתוקף',mrk.odLeak.length===0,mrk.odLeak.slice(0,3).join(' · '));
 ok('רצפת ssMin שהוגדרה אינה נחתכת לאף פריט מנוהל־מלאי',
     F.violations.length===0,F.violations.join(' · '));
  ok('ROP לעולם אינו נמוך מ-⌈ביקוש בזמן האספקה + SS⌉',
     F.ropFormula.length===0,F.ropFormula.join(' · '));
  // שקיפות — ארבעת המרכיבים בנפרד בכרטיס, ואותה תוצאה בייצוא
  ok('הכרטיס מציג את ארבעת המרכיבים בנפרד',
     /SS סטטיסטי/.test(E.card)&&/רצפת ssMin מ-SAP/.test(E.card)
     &&/רצפת מדיניות נוספת/.test(E.card)&&/SS סופי = max/.test(E.card),
     E.card.slice(0,160));
  ok('והוא אומר מי קבע את התוצאה',/קבע: רצפת ssMin מ-SAP/.test(E.card),
     (E.card.match(/SS סופי = max[^·]*· קבע: [^ ]+( [^ ]+)*/)||[''])[0].slice(0,80));
  ok('הכרטיס כבר לא טוען «SS=0» לפריט עם קצב אפס ורצפה',
     !/קצב חודשי = 0 SS=0/.test(Z.card)&&/SS סופי = max/.test(Z.card)
     &&/הרצפה נשמרת/.test(Z.card),Z.card.slice(0,120));
  ok('הפער מוצג כמידע לבחינה ולא כהמלצה לאפס את הרצפה',
     /מידע לבחינה/.test(E.card)&&!/שקול לאפס/.test(E.card),
     (E.card.match(/מידע לבחינה[^.]*/)||[''])[0].slice(0,80));
  ok('הייצוא מציג את אותם מספרים כמו הכרטיס',
     E.xSS===E.sugSS&&E.xROP===E.sugROP&&E.xStat===E.ssStat
     &&E.xSap===E.ssMinEff&&E.xPol===E.lowFloor&&E.xSrc==='רצפת ssMin מ-SAP',
     `ייצוא: SS=${E.xSS} ROP=${E.xROP} סטטיסטי=${E.xStat} ssMin=${E.xSap} מדיניות=${E.xPol} מקור=${E.xSrc}`);
  ok('וגם להחרגה — הייצוא לא נותן לה רצפה בתוקף',
     F['SSF-PD'].xSap===0&&F['SSF-NOSTOCK'].xSap===0,
     `PD=${F['SSF-PD'].xSap} · גמר מלאי=${F['SSF-NOSTOCK'].xSap}`);}
 if(errs.length)ok('אין שגיאות JS',false,errs.join(' | '));else ok('אין שגיאות JS',true);
 await b.close();console.log(out.join('\n'));
 process.exit(out.some(l=>l.startsWith('FAIL'))?1:0)})();
