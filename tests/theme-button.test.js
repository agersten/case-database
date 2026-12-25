// The moon/sun button: right icon and name in each mode, same size and gap as the save button, and still there in view-only copies.
const {APP,OUT,chromium}=require('./lib.js'),assert=require('assert'),fs=require('fs'),shots=!!process.env.SHOTS;
(async()=>{const b=await chromium.launch();const x=await b.newContext({viewport:{width:1280,height:700},deviceScaleFactor:shots?2:1,acceptDownloads:true});const p=await x.newPage();p.setDefaultTimeout(5000);
await p.goto(APP);
const check=async(page,mode)=>{const dark=mode==='dark';
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),mode);
  assert.equal(await page.isVisible('#themeBtn .sun'),dark);assert.equal(await page.isVisible('#themeBtn .moon'),!dark);
  for(const a of ['title','aria-label'])assert.equal(await page.getAttribute('#themeBtn',a),dark?'Light mode':'Dark mode');
  assert.equal((await page.textContent('#themeBtn')).trim(),'')};
const layout=async()=>{const [t,s,d]=await p.evaluate(()=>['#themeBtn','#saveBtn','#importBtn'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return {l:r.left,r:r.right,y:r.top,h:r.height}}));
  assert.equal(s.l-t.r,d.l-s.r,'equal gaps');assert.equal(t.h,s.h,'same height');assert.equal(t.y,s.y,'lined up')};
for(const mode of ['light','dark']){await check(p,mode);await layout();if(shots)await p.screenshot({path:OUT+'/theme-'+mode+'.png',clip:{x:0,y:0,width:1280,height:100}});if(mode==='light'){await p.click('#themeBtn');await p.mouse.move(2,690)}}
await p.setViewportSize({width:340,height:700});await layout();await p.setViewportSize({width:1280,height:700});
await p.click('#themeBtn');await p.click('text=Load sample cases');await p.click('#dataBtn');
const [d]=await Promise.all([p.waitForEvent('download'),p.click('text=Save view-only copy')]);const f=OUT+'/theme'+process.pid+'.html';await d.saveAs(f);
const v=await x.newPage();await v.goto('file://'+f);assert.equal(await v.locator('#saveBtn').count(),0);await check(v,'light');await v.click('#themeBtn');await check(v,'dark');fs.unlinkSync(f);
console.log('THEME BUTTON PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
