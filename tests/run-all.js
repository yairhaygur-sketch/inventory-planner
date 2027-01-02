/* ============ למה יש כאן רץ ולא שרשרת && ============
   `npm test` היה שרשרת של שבעה־עשר `node tests/X && node tests/Y`.
   משמעות ה-&& היא שהכישלון הראשון עוצר הכול: בהרצת ה-CI שנפלה
   ב-7.10 נקראו 686 בדיקות, נפלה אחת ב-`ui.test.js` — והקבצים
   הבאים, שתים־עשרה במספר, **לא הורצו בכלל**. כלומר לוג הכישלון
   הוכיח תקלה אחת והשאיר אלף בדיקות לא נמדדות, ואי אפשר היה לדעת
   אם יש עוד.

   הרץ הזה מריץ את כולם, מדפיס את הפלט של כל אחד, ומסכם בסוף.
   קוד היציאה נשאר 1 אם מישהו נפל — הוא לא מרפה על אמינות
   ה-CI, הוא רק מפסיק להסתיר. */
const {spawnSync}=require('child_process');const path=require('path');
const FILES=['offline.test.js','engine.test.js','defects.test.js','bulk.test.js',
 'ui.test.js','onboarding.test.js','search.test.js','brief.test.js','routes.test.js',
 'statuses.test.js','nlq.test.js','explain.test.js','eta.test.js','ledger.test.js',
 'expedite.test.js','day2.test.js','sig.test.js','ux.test.js','contrast.js',
 'business-golden.test.js','keys.test.js','sap-preview.test.js',
 'counts.test.js','view-sheet.test.js','d1-type.test.js','virtual.test.js',
 'selectall.test.js',
 'colsearch.test.js',
 'worker-load.test.js',
 'export-base.test.js',
 'export-expected.test.js',
 'export-worker.test.js',
 'profile-sim.test.js',
 'hooks.test.js',
 'shell-a11y.test.js',
 'shell-contrast.test.js',
 'topics.test.js',
 'rate-decay.test.js',
 'rate-decay-export.test.js',
 'tabs.test.js',
 'base-month.test.js',
 'pd-lt.test.js',
 'topics-eta.test.js',
 'pdi.test.js',
 'topics-round2.test.js',
 'ss-ltvar.test.js',
 'topics-ux.test.js',
 'sharp-drop.test.js',
 'topics-short-fob.test.js',
 'topics-cols.test.js',
 'topics-arrivals.test.js',
 'rate-weighted.test.js',
 'topics-burn.test.js',
 'neutral.test.js',
 'ss-stat.test.js',
 'full-cols.test.js',
 'full-arrivals.test.js',
 'full-first.test.js',
 'full-peak.test.js',
 'full-short-act.test.js',
 'zmc-pr2.test.js',
 'topics-zmc.test.js',
 'terms.test.js',
 'terms2.test.js',
 'eta-ship.test.js',
 'topics-stock.test.js',
 'topics-param.test.js',
 'topics-colfilt.test.js',
 'topics-all.test.js',
 'topics-donenext.test.js',
 'topics-search.test.js',
 'prof-note.test.js',
 'topics-ui4.test.js',
 'topics-home.test.js',
 'transfer-in-free.test.js',
 'topics-zero-sparse.test.js',
 'handled-worse.test.js',
 'rop3y-noraise.test.js',
 'pd-onemonth.test.js',
 'card-calm.test.js',
 'line-po.test.js',
 'hold-excess.test.js',
 'xlsx-reform.test.js',
 'terms3.test.js',
 'crit1.test.js',
 'crit2.test.js',
 'crit3.test.js',
 'crit5.test.js',
 'home-doors.test.js','open7.test.js','recrit.test.js','recrit2.test.js','recrit3.test.js','recrit4.test.js','today1.test.js','why1.test.js','pos1.test.js','color1.test.js','eta0.test.js','tpdone-topic.test.js','fix4-main.test.js','fix4-topics.test.js','d2gap.test.js','hfit.test.js',
 'excl-file.test.js',
 'nostock-trend.test.js',
 'topics-clarity.test.js',
 'signfix.test.js',
 'trend-main.test.js',
 'zd-zero.test.js',
 'figma4.test.js',
 'tokens.test.js',
 'vehicle-ui.test.js',
 'vehicle-look.test.js',
 'ss-matrix.test.js',
 'slow-window.test.js',
 'mx-cost.test.js'];
const SD=__dirname;const res=[];
for(const f of FILES){
 process.stdout.write(`\n========== ${f} ==========\n`);
 const t0=Date.now();
 const r=spawnSync(process.execPath,[path.join(SD,f)],{stdio:'inherit',env:process.env});
 const code=r.status===null?1:r.status;
 res.push({f,code,sec:Math.round((Date.now()-t0)/1000),sig:r.signal||''});
}
const bad=res.filter(r=>r.code!==0);
process.stdout.write('\n========== סיכום ==========\n');
for(const r of res)process.stdout.write(
 `${r.code===0?'עבר ':'נפל '} ${r.f.padEnd(20)} ${String(r.sec).padStart(4)}s`
 +(r.sig?` (אות ${r.sig})`:'')+'\n');
process.stdout.write(`\n${res.length-bad.length}/${res.length} קבצים עברו`
 +(bad.length?` · נפלו: ${bad.map(r=>r.f).join(', ')}`:'')+'\n');
process.exit(bad.length?1:0);
