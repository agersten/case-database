const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium}=require('./lib.js'),assert=require('assert');const U=APP;(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(U);await p.click('text=Load sample cases');await p.waitForTimeout(100);const isOpen=()=>p.evaluate(()=>dlg.open);const open=()=>p.click('.slide:text-is("SAMPLE-01")');
for(const [x,y] of [[30,400],[1260,400],[640,20],[640,790],[600,250]].slice(0,4)){await open();assert(await isOpen());await p.mouse.click(x,y);assert(!await isOpen(),x+','+y)} // each side; nothing behind gets clicked
await open();const r=await p.evaluate(()=>dlg.getBoundingClientRect().toJSON());
await p.mouse.click(r.left+8,r.top+8);assert(await isOpen(),'padding');await p.mouse.click(r.left+300,r.top+200);assert(await isOpen(),'inside');
await p.mouse.move(r.left+400,r.top+200);await p.mouse.down();await p.mouse.move(20,400,{steps:4});await p.mouse.up();assert(await isOpen(),'drag out');
await p.mouse.move(20,400);await p.mouse.down();await p.mouse.move(r.left+400,r.top+200,{steps:4});await p.mouse.up();assert(await isOpen(),'drag in');
await p.click('dialog >> text=Edit');await p.click('text=Save changes');await p.mouse.click(10,400);assert(!await isOpen(),'after save');
for(const [x,y] of [[30,400],[1260,400],[640,4],[640,796]]){await p.click('#dataBtn');const q=await p.evaluate(()=>dlg.getBoundingClientRect().toJSON());if(y<q.top||y>q.bottom||x<q.left||x>q.right){await p.mouse.click(x,y);assert(!await isOpen(),'backup '+x+','+y)}else await p.keyboard.press('Escape')}
await p.click('#dataBtn');const q=await p.evaluate(()=>dlg.getBoundingClientRect().toJSON());await p.mouse.click(q.left+8,q.top+60);assert(await isOpen(),'backup inside');await p.locator('dialog >> text=Include comments').click();assert(await isOpen());
await p.mouse.move(q.left+200,q.top+90);await p.mouse.down();await p.mouse.move(20,400,{steps:4});await p.mouse.up();assert(await isOpen(),'backup drag out');
await p.click('dialog >> text=Remove sample cases');assert(await isOpen());await p.click('dialog >> text=Load sample cases');assert(await isOpen());await p.waitForTimeout(100);
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('dialog >> text=Save backup file')]);assert(dl);assert(await isOpen());await p.mouse.click(10,400);assert(!await isOpen(),'after buttons');await p.waitForSelector('#toast',{state:'visible',timeout:1000});await p.click('#dataBtn');await p.click('dialog >> text="Close"');assert(!await isOpen());
await p.click('#pickAll');await p.click('#pickEdit');assert(await isOpen());await p.mouse.click(10,400);assert(!await isOpen(),'edit several, nothing typed');
// edit windows opened from ticked cases: close at once if untouched, ask first if anything is typed, and the ticks stay
const saved=()=>p.evaluate(()=>JSON.stringify(state.cases)),before=await saved(),ticked=()=>p.locator('tr.picked').count(),out=()=>p.mouse.click(10,400);let asked=[],yes=false;p.on('dialog',d=>{asked.push(d.message());yes?d.accept():d.dismiss()});
for(const [many,type,msg] of [[true,()=>p.fill('#bValue','Zzz'),/^Discard this change/],[false,()=>p.locator('#dlg textarea').last().fill('Zzz'),/^Discard your changes/]]){const n=await ticked();if(!many){await p.click('#pickAll');await p.locator('td.box').first().click()}const t=await ticked();assert.equal(t,many?n:1);
await p.click('#pickEdit');const q=await p.evaluate(()=>dlg.getBoundingClientRect().toJSON());await p.mouse.click(q.left+8,q.top+8);assert(await isOpen(),'inside');await out();assert(!await isOpen(),'untouched');assert.deepEqual(asked,[]);
await p.click('#pickEdit');await type();yes=false;await out();assert(await isOpen(),'kept');assert.equal(asked.length,1);assert.match(asked[0],msg);
await p.mouse.move(q.left+100,q.top+20);await p.mouse.down();await p.mouse.move(10,400,{steps:4});await p.mouse.up();assert(await isOpen(),'drag out');assert.equal(asked.length,1);
yes=true;await out();assert(!await isOpen(),'discarded');assert.equal(asked.length,2);assert.equal(await saved(),before);assert.equal(await ticked(),t);asked=[]}
// the same when editing from an opened case; Cancel still goes back to the case
const edit=async()=>{await open();await p.click('#dlg >> text=Edit');assert.equal(await p.textContent('#dlg h2'),'Edit case')};
await edit();await out();assert(!await isOpen(),'from a case, untouched');assert.deepEqual(asked,[]);
await edit();await p.locator('#dlg textarea').last().fill('Zzz');yes=false;await out();assert(await isOpen(),'from a case, kept');assert.equal(await p.locator('#dlg textarea').last().inputValue(),'Zzz');yes=true;await out();assert(!await isOpen(),'from a case, discarded');assert.equal(asked.length,2);assert.equal(await saved(),before);
await edit();await p.click('#dlg >> text=Cancel');assert(await p.evaluate(()=>dlg.open&&dlg.className==='case'),'Cancel goes back to the case');await out();assert(!await isOpen());
await p.click('#pickDelete');await out();assert(await isOpen(),'delete question stays');await p.keyboard.press('Escape');await p.locator('td.box').first().click();
await open();await p.keyboard.press('Escape');assert(!await isOpen());
assert.deepEqual(errs,[]);console.log('OUTSIDE PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
