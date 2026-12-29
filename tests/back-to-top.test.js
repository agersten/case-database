// The floating Back to top button: only when scrolled down, in both views and view-only copies, never over the last case or a message.
process.env.ALL30='1';const {chromium,APP,OUT}=require('./lib.js'),assert=require('assert');const shots=!!process.env.SHOTS;(async()=>{const b=await chromium.launch();const p=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:shots?2:1,acceptDownloads:true})).newPage();p.setDefaultTimeout(5000);
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
const to=async(n,q=p)=>{await q.evaluate(n=>scrollTo(0,n),n);await q.waitForTimeout(100)},vis=(q=p)=>q.isVisible('#topBtn');
const works=async(l,q=p)=>{await to(0,q);assert(!await vis(q),l+' hidden at top');await to(700,q);assert(await vis(q),l);await q.click('#topBtn');await q.waitForTimeout(100);assert.equal(await q.evaluate(()=>scrollY),0,l);assert(!await vis(q),l+' gone')};
await p.goto(APP);assert(!await vis());await p.click('text=Load sample cases');await p.waitForTimeout(100);await works('table');
for(const w of [1280,390]){await p.setViewportSize({width:w,height:720});await p.waitForTimeout(80);await to(99999);assert(await p.evaluate(()=>document.querySelector('.scroll').getBoundingClientRect().bottom<=document.querySelector('#topBtn').getBoundingClientRect().top),'clear of the last case '+w);await works('w'+w);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
await p.setViewportSize({width:1280,height:720});await to(700);
await p.evaluate(()=>toast('A message about something that was saved.','Undo',()=>{}));assert(await p.evaluate(()=>document.querySelector('#toast').getBoundingClientRect().right<document.querySelector('#topBtn').getBoundingClientRect().left),'clear of messages');
await p.evaluate(()=>{document.querySelector('#toast').hidden=true});if(shots){await p.mouse.move(2,2);await p.screenshot({path:OUT+'/top-light.png'});await p.evaluate(()=>document.querySelector('#themeBtn').click());await p.waitForTimeout(100);await p.evaluate(()=>{document.querySelector('#toast').hidden=true});await p.screenshot({path:OUT+'/top-dark.png'})}
// fewer cases: the button goes away with the scrolling
await to(700);await p.fill('#q','fibroadenoma');await p.waitForTimeout(100);assert(!await vis());await p.evaluate(()=>clearAll());
await p.click('nav [data-view=browse]');await p.click('text=Expand all');await works('by diagnosis');
await p.click('#dataBtn');const [d]=await Promise.all([p.waitForEvent('download'),p.click('button:has-text("Save view-only copy")')]);await d.saveAs(OUT+'/top-view.html');
const v=await p.context().newPage();await v.goto('file://'+OUT+'/top-view.html');await works('view-only',v);
assert.deepEqual(errs,[]);console.log('TOP PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
