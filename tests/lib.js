// Shared by every check. Waits for the app to finish starting, and trims the sample cases to 8 unless ALL30 is set.
const path=require('path'),fs=require('fs');
exports.APPFILE=path.resolve(process.env.APP||path.join(__dirname,'..','case-database.html'));
exports.APP='file://'+exports.APPFILE;
exports.FIX=path.join(__dirname,'fixtures');
exports.PREV=path.resolve(process.env.PREV||exports.FIX+'/old-case-index.html'); // the version being replaced
exports.OUT=path.join(__dirname,'.out');fs.mkdirSync(exports.OUT,{recursive:true});
const pw=require('playwright');let done=false;
function patch(page){if(done)return page;done=true;const pr=Object.getPrototypeOf(page);for(const m of ['goto','reload']){const o=pr[m];pr[m]=async function(...a){const r=await o.apply(this,a);await this.waitForSelector('html[data-ready]',{state:'attached',timeout:8000});return r}}const c=pr.click;pr.click=async function(sel,...a){if(/^nav /.test(sel))await this.evaluate(()=>{const d=document.querySelector('dialog.add');d&&d.open&&d.close()});const r=await c.call(this,sel,...a);if(sel==='text=Load sample cases'&&!process.env.ALL30)await this.evaluate(()=>{if(state.cases.filter(c=>c.sample).length>8)commit(s=>{s.cases=s.cases.filter(c=>!c.sample||/SAMPLE-0[1-8]$/.test(c.caseNumber))},0)});return r};return page}
const NOPICK=()=>{window.showSaveFilePicker=undefined};
const ctx=c=>{if(!process.env.PICK)c.addInitScript(NOPICK);const o=c.newPage.bind(c);c.newPage=async()=>patch(await o());return c};
const br=b=>{const c=b.newContext.bind(b),n=b.newPage.bind(b);b.newContext=async o=>ctx(await c(o));b.newPage=async o=>{const p=await n(o);if(!process.env.PICK)await p.addInitScript(NOPICK);return patch(p)};return b};
exports.wipe=`(async()=>{localStorage.clear();await new Promise(k=>{const q=indexedDB.open('caseIndex',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>{const t=q.result.transaction('kv','readwrite');t.objectStore('kv').clear();t.oncomplete=()=>{q.result.close();setTimeout(k,500)}}})})()`;
exports.chromium={launch:async o=>br(await pw.chromium.launch(o)),launchPersistentContext:async(...a)=>ctx(await pw.chromium.launchPersistentContext(...a))};
// choose exactly these labels in one filter, like a person: open, tick, close
exports.setFilter=async(p,k,...labels)=>{await p.click('#flt-'+k);const rows=p.locator('#menu-'+k+' .opts label');for(let i=0;i<await rows.count();i++){const r=rows.nth(i);await r.locator('input').setChecked(labels.includes(await r.textContent()))}await p.keyboard.press('Escape')};
