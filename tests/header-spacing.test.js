// The gap between the last backup text and the first header button is twice the gap between the buttons.
// In phone-width windows the text sits on its own line above the buttons instead.
const {APP,OUT,chromium}=require('./lib.js'),assert=require('assert'),shots=!!process.env.SHOTS;
(async()=>{const b=await chromium.launch(),x=await b.newContext({viewport:{width:1280,height:700},deviceScaleFactor:shots?2:1}),p=await x.newPage();p.setDefaultTimeout(5000);await p.goto(APP);
const check=async(what)=>{for(const w of [1280,1024,768,390,340]){await p.setViewportSize({width:w,height:700});
  const g=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),n=r('#backupNote'),t=r('#themeBtn'),s=r('#saveBtn'),i=r('#importBtn'),d=r('#dataBtn');return{above:n.bottom<=t.top,gaps:[t.left-n.right,s.left-t.right,i.left-s.right,d.left-i.right].map(Math.round),over:document.documentElement.scrollWidth-innerWidth,high:d.height,note:n.width}});
  assert(g.note>0,'text is shown');if(w>640)assert.deepEqual(g.gaps,[16,8,8,8],what+' at '+w);else{assert(g.above,'text above the buttons at '+w);assert.deepEqual(g.gaps.slice(1),[8,8,8])};assert(g.over<=0,w+' overflows');assert(g.high<45,'button text stays on one line at '+w);
  if(shots)await p.locator('header').screenshot({path:OUT+`/header-${what}-${w}.png`})}
  await p.setViewportSize({width:1280,height:700})};
await p.click('text=Load sample cases');await p.evaluate(()=>commit(s=>{s.unsaved=12},0));await check('unsaved');
await p.click('#themeBtn');await p.evaluate(()=>commit(s=>{s.unsaved=0;s.lastBackup='2026-12-24T12:00:00.000Z'},0));await check('backed-up');
console.log('HEADER SPACING PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
