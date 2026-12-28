const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium}=require('./lib.js'),assert=require('assert');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:850}});p.setDefaultTimeout(5000);
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));
await p.goto(APP);await p.click('text=Load sample cases');
const cs=()=>p.evaluate(()=>JSON.parse(localStorage['caseIndex.v1']).cases);const S=()=>cs().then(a=>JSON.stringify(a.map(({updated,...c})=>c).sort((x,y)=>x.id<y.id?-1:1)));
const cnt=()=>p.textContent('#pickBar > span');const undo=()=>p.click('#toast button');const eff=()=>p.textContent('#bEffect');const get=async(n,k)=>(await cs()).find(c=>c.caseNumber==='SAMPLE-0'+n)[k];
const orig=await S();const edit=async(f,a,v)=>{await p.click('#pickEdit');await p.selectOption('#bField',f);await p.selectOption('#bAction',a);if(v!=null)await p.fill('#bValue',v)};
assert(!await p.isVisible('#pickBar'));await p.click('#selectBtn');assert(await p.isDisabled('#pickEdit'));
// row click, checkbox click, shift range
await p.locator('td.site').nth(0).click();assert.match(await cnt(),/^1 selected/);assert(!await p.isVisible('#dlg'));
await p.locator('td.site').nth(2).click({modifiers:['Shift']});assert.match(await cnt(),/^3 selected/);
await p.locator('td.box input').nth(1).click();assert.match(await cnt(),/^2 selected/);await p.locator('td.box input').nth(1).focus();await p.keyboard.press('Space');assert.match(await cnt(),/^3 selected/);
// persists over search
await p.fill('#q','celiac');assert.match(await cnt(),/3 selected \(3 not shown/);await p.click('#pickAll');assert.match(await cnt(),/^4 selected/);await p.click('#clear');assert.match(await cnt(),/^4 selected$/);
// text set with canonical spelling, summary, undo (cases 1,2,3 thoracic, 4 GI)
await edit('organSystem','set','head AND neck');assert.match(await eff(),/4 cases will change. Replaces: Gastrointestinal \(1\), Thoracic \(3\)/);await p.click('#bGo');assert.equal(await get(1,'organSystem'),'Head and neck');assert.equal(await get(5,'organSystem'),'Gastrointestinal');assert.match(await cnt(),/^4 selected/);
await undo();assert.equal(await S(),orig);
await edit('organSystem','set','Thoracic');assert.match(await eff(),/1 case will change. 1? ?3 will stay|1 case will change. 3 will stay/);await p.keyboard.press('Enter');assert.equal(await get(4,'organSystem'),'Thoracic');await undo();
await edit('site','clear');await p.click('#bGo');assert.equal(await get(2,'site'),'');await undo();assert.equal(await S(),orig);
// tags
await edit('stains','add','ttf-1+, CK7+');await p.click('#bGo');assert.deepEqual(await get(1,'stains'),['TTF-1+','Napsin A+','p40-','CK7+']);assert.deepEqual(await get(4,'stains'),['CD3+','ttf-1+','CK7+']);await undo();
await edit('stains','remove','P40-');assert.match(await eff(),/2 cases will change/);await p.click('#bGo');assert.deepEqual(await get(2,'stains'),['TTF-1+']);await undo();assert.equal(await S(),orig);
await edit('comments','append','Teaching set');await p.click('#bGo');assert.match(await get(1,'comments'),/edge\.\nTeaching set$/);assert.equal(await get(2,'comments'),'Teaching set');await undo();
await p.click('#pickEdit');assert.equal(await p.locator('#bField option[value=caseNumber]').count(),0);assert.equal(await p.locator('#bAction option[value=clear]').count(),0);assert(await p.isDisabled('#bGo'));await p.keyboard.press('Escape');
// undo leaves later edits alone
await edit('specimen','set','Cytology');await p.click('#bGo');await p.evaluate(()=>{const s=JSON.parse(localStorage['caseIndex.v1']);const c=s.cases.find(c=>c.caseNumber==='SAMPLE-01');c.specimen='Later';c.updated='2099';localStorage['caseIndex.v1']=JSON.stringify(s)});await undo();assert.equal(await get(1,'specimen'),'Later');assert.equal(await get(2,'specimen'),'Core biopsy');
// delete
const pre=await S();await p.click('#pickDelete');await p.click('dialog >> text=Cancel');assert.equal(await S(),pre);await p.click('#pickDelete');await p.click('#bDelete');assert.equal((await cs()).length,4);assert(await p.isDisabled('#pickEdit'));await undo();assert.equal(await S(),pre);
// one case ticked: the normal edit window, then back to the list with the case still ticked
await p.click('#pickAll');if(!/^Click/.test(await cnt()))await p.click('#pickAll');assert.match(await cnt(),/^Click/);
await p.locator('td.site').first().click();assert.match(await cnt(),/^1 selected/);const one=await p.locator('tr.picked').getAttribute('data-id');
await p.click('#pickEdit');assert.equal(await p.textContent('#dlg h2'),'Edit case');assert.equal(await p.locator('#bField').count(),0);
const com=p.locator('#dlg textarea').last();if(process.env.SHOTS)await p.screenshot({path:OUT+'/edit-one.png'});
await p.click('#dlg >> text=Cancel');assert(!await p.isVisible('#dlg'));assert.match(await cnt(),/^1 selected/);assert.equal(await S(),pre);
await p.click('#pickEdit');await com.fill('Changed one');p.once('dialog',d=>d.dismiss());await p.click('#dlg >> text=Cancel');assert(await p.isVisible('#dlg'),'kept when not discarded');
await p.click('#dlg form .btn.primary');assert(!await p.isVisible('#dlg'));assert.match(await cnt(),/^1 selected/);assert.match(await p.textContent('#toast'),/^Saved SAMPLE/);
assert.equal((await cs()).find(c=>c.id===one).comments,'Changed one');assert.equal((await cs()).filter(c=>c.comments==='Changed one').length,1);
await p.locator('td.site').nth(1).click();await p.click('#pickEdit');assert.equal(await p.textContent('#dlg h2'),'Edit 2 cases');await p.keyboard.press('Escape');
// done / leaving
await p.click('text=Done');assert.equal(await p.locator('td.box').count(),0);await p.locator('td.site').first().click();assert(await p.isVisible('#dlg'));await p.keyboard.press('Escape');
await p.click('#selectBtn');await p.click('nav [data-view=browse]');assert(!await p.isVisible('#pickBar'));assert(!await p.isVisible('#selectBtn'));
assert.deepEqual(errs,[]);console.log('BATCH PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
