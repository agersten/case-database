// The version and author at the bottom of Backup and sharing, and that the release automation can read the same number.
const {APP,APPFILE,OUT,chromium}=require('./lib.js'),assert=require('assert'),fs=require('fs'),shots=!!process.env.SHOTS;
(async()=>{const line=fs.readFileSync(APPFILE,'utf8').match(/^const VERSION = '(\d+\.\d+)';/m);assert(line,'VERSION line in the form the automation reads');
const b=await chromium.launch(),x=await b.newContext({viewport:{width:900,height:1100},deviceScaleFactor:shots?2:1}),p=await x.newPage();p.setDefaultTimeout(5000);await p.goto(APP);
for(const mode of ['light','dark']){await p.click('#dataBtn');
  assert.deepEqual(await p.locator('#dlg .about > div').allTextContents(),['Case Database Version '+line[1],'Created by Adam Gersten']);
  assert(await p.evaluate(()=>document.querySelector('#dlg').lastElementChild.className==='about'),'at the very bottom');
  if(shots)await p.locator('#dlg').screenshot({path:OUT+'/version-'+mode+'.png'});
  await p.click('#dlg >> text=Close');if(mode==='light')await p.click('#themeBtn')}
await p.setViewportSize({width:340,height:700});await p.click('#dataBtn');
assert(await p.evaluate(()=>{const d=document.querySelector('#dlg').getBoundingClientRect(),a=document.querySelector('.about');return a.scrollWidth<=a.clientWidth&&a.getBoundingClientRect().right<=d.right}),'fits a narrow window');
console.log('VERSION PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
