/* ============ TOKENS (23.12) — משתני העיצוב: שם אחד לכל תפקיד ============
   ביקורת מערכת העיצוב: לכל צבע היו שני שמות (‎--red‎ ו-‎--critical‎), ובכחול הבהיר הם כבר
   נפרדו. נשארו שמות התפקיד בלבד. הבדיקה נועלת: אין שם ישן, אין משתנה שלא הוגדר, אין משתנה
   שלא בשימוש, ואין צבע מקומי ברכיבי הקו «נועז» (docs/DESIGN-LINE.md). קריאת קובץ, בלי דפדפן. */
const fs=require('fs'),path=require('path');
const HTML=process.argv[2]||path.join(__dirname,'..','index.html');
let bad=0;const ok=(n,c,d)=>{if(!c)bad++;console.log((c?'PASS':'FAIL')+' · '+n+(d?'  ['+d+']':''))};
/* השורות הארוכות הן SheetJS המוטמע */
const src=fs.readFileSync(HTML,'utf8').split('\n').filter(l=>l.length<20000).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
const css=src.slice(src.indexOf('<style>'),src.indexOf('</style>'));
ok('נקרא בלוק העיצוב',css.length>100000,String(css.length));
const defs=new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(m=>m[1]));
const known=new Set([...src.matchAll(/(--[\w-]+)\s*:/g),...src.matchAll(/setProperty\(\s*['"](--[\w-]+)/g)].map(m=>m[1]));
const used=new Set([...src.matchAll(/var\((--[\w-]+)\s*[,)]/g)].map(m=>m[1]));
const OLD='bg panel panel2 panel0 dim dimmer soft line2 acc accD accL accBorder red redL org orgL grn grnL blue purple purpleL gray neutralL'.split(' ').map(x=>'--'+x);
const old=OLD.filter(x=>defs.has(x)||used.has(x));
ok('אין שמות ישנים לצבעים',!old.length,old.join(' '));
const undef=[...used].filter(x=>!known.has(x));
ok('כל משתנה שבשימוש מוגדר',used.size>60&&!undef.length,undef.join(' ')||String(used.size));
/* ‎--bl-r‎ מתועד בקו כרדיוס הכרטיס, וממתין לרכיב הבא */
const idle=[...defs].filter(x=>!used.has(x)&&x!=='--bl-r'&&!src.includes('var('+x));
/* שמות שנבנים בזמן ריצה: var(--${c}) ו-var(--${c}-bg) */
const dyn=/var\(--\$\{/.test(src)?new Set([...src.matchAll(/['"]([a-z][\w-]*)['"]/g)].flatMap(m=>['--'+m[1],'--'+m[1]+'-bg'])):new Set();
ok('אין משתנה שהוגדר ואינו בשימוש',!idle.filter(x=>!dyn.has(x)).length,idle.filter(x=>!dyn.has(x)).join(' '));
const loc=[];for(const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)){if(!m[2].includes('var(--bl-'))continue;
 const body=m[2].replace(/--[\w-]+:[^;]*/g,'');if(/#[0-9a-f]{3,8}\b|rgba?\(/i.test(body))loc.push(m[1].trim().slice(-40))}
ok('אין צבע מקומי ברכיבי הקו «נועז»',!loc.length,loc.join(' ; '));
/* הסרגל כהה בשני המצבים ומגדיר לעצמו ערכים. צבע לשונית שאינו מוגדר שם נופל לערך של הדף, ונעלם על הרקע הכהה */
const rail=new Set([...css.matchAll(/(?:^|\})\s*\.rail\{([^}]*)\}/g)].flatMap(m=>[...m[1].matchAll(/(--[\w-]+)\s*:/g)].map(x=>x[1])));
const NAVC=[...((src.match(/const NAV=\[([\s\S]*?)\]\];/)||[])[1]||'').matchAll(/var\((--[\w-]+)\)/g)].map(m=>m[1]);
const off=[...new Set(NAVC)].filter(x=>!rail.has(x));
ok('צבע כל לשונית בסרגל מוגדר בסרגל עצמו',NAVC.length>=8&&!off.length,off.join(' ')||String(NAVC.length));
console.log(bad?`\n${bad} FAIL`:'\nכל הבדיקות עברו');process.exit(bad?1:0);
