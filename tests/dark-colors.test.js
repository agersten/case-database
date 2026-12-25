// Dark mode uses the near-black neutral grays, and its text stays easy to read on them. Light mode is unchanged.
const {APP,OUT,chromium}=require('./lib.js'),assert=require('assert'),shots=!!process.env.SHOTS;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800},deviceScaleFactor:shots?2:1});p.setDefaultTimeout(5000);
await p.goto(APP);await p.click('text=Load sample cases');
const look=()=>p.evaluate(()=>{const g=(q,e)=>getComputedStyle(document.querySelector(q),e).backgroundColor;return {page:g('body'),table:g('.scroll'),behind:g('#dlg','::backdrop')}});
assert.deepEqual(await look(),{page:'rgb(246, 245, 248)',table:'rgb(255, 255, 255)',behind:'rgba(18, 14, 30, 0.6)'});
await p.click('#themeBtn');
const d=await look();assert.equal(d.page,'rgb(12, 12, 12)');assert.equal(d.table,'rgb(25, 25, 25)');assert.match(d.behind,/^rgba\(5, 5, 5, 0\.6/);
const low=await p.evaluate(()=>{const v=n=>getComputedStyle(document.documentElement).getPropertyValue('--'+n).trim();
  const L=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
  const bad=[];for(const t of ['ink','muted','accent'])for(const g of ['bg','surface','tint','hl']){const [x,y]=[L(v(t)),L(v(g))].sort((a,b)=>b-a);const r=(x+.05)/(y+.05);if(!(r>=4.5))bad.push(t+' on '+g+' '+r)}return bad});
assert.deepEqual(low,[]);
if(shots){await p.screenshot({path:OUT+'/dark-colors.png'});await p.click('tbody tr td.diagnosis');await p.screenshot({path:OUT+'/dark-colors-case.png'})}
console.log('DARK COLORS PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
