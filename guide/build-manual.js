// Makes guide/case-database-manual.pdf from manual.html, with fresh pictures of the app (made-up cases only).
// Run after a version that looks or works differently: node guide/build-manual.js
// It stops with an error if anything on a page doesn't fit.
process.env.ALL30='1';
const fs=require('fs'),path=require('path'),{chromium,APP,APPFILE,setFilter}=require('../tests/lib.js');
const at=f=>path.join(__dirname,f),src=fs.readFileSync(APPFILE,'utf8'),img={};
const LIST=[['Case number','Diagnosis','Organ system','Organ','Specimen type','Stains and IHC','Molecular'],
['SAMPLE-41','Mantle cell lymphoma','Hematopathology','Lymph node','Excision','CD20+, CD5+, Cyclin D1+','t(11;14)'],
['SAMPLE-42','Hepatocellular carcinoma','Gastrointestinal','Liver','Core biopsy','HepPar-1+, Arginase-1+',''],
['SAMPLE-43','Leiomyoma','Gynecologic','Uterus','Resection','Desmin+, SMA+',''],
['SAMPLE-44','Papillary urothelial carcinoma','Genitourinary','Bladder','Biopsy','GATA3+',''],
['SAMPLE-45','Synovial sarcoma','Bone and soft tissue','Thigh','Core biopsy','TLE1+','SS18 rearrangement']];
(async()=>{const b=await chromium.launch();
const open=async({w=1240,h=760,samples=true,note=false}={})=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,acceptDownloads:true,colorScheme:'light',locale:'en-US'}),p=await c.newPage();p.setDefaultTimeout(8000);await p.goto(APP);if(samples)await p.click('text=Load sample cases');
 await p.addStyleTag({content:(samples?'#toast{display:none!important}':'')+(note?'':'#backupNote{visibility:hidden}')});return p};
const rest=async p=>{await p.evaluate(()=>{document.activeElement.blur();scrollTo(0,0)});await p.mouse.move(2,2);await p.waitForTimeout(200)};
// part: what to show (a list of elements; the picture covers all of them). marks: numbered circles, each [element, place on it across, down], where {edge:n} means n from the picture's own edge. ring: an element to circle
const shot=async(name,p,{part,pad=0,marks=[],ring,clip}={})=>{await p.waitForTimeout(150);
 const size=p.viewportSize(),boxes=await Promise.all((part||[]).map(s=>p.locator(s).first().boundingBox()));
 if(boxes.length){const x=Math.max(0,Math.min(...boxes.map(b=>b.x))-pad),y=Math.max(0,Math.min(...boxes.map(b=>b.y))-pad);clip={x,y,width:Math.min(size.width,Math.max(...boxes.map(b=>b.x+b.width))+pad)-x,height:Math.min(size.height,Math.max(...boxes.map(b=>b.y+b.height))+pad)-y}}
 clip||={x:0,y:0,width:size.width,height:size.height};
 const spots=[];for(const [s,fx=0,fy=0] of marks){const r=await p.locator(s).first().boundingBox();const px=(v,start,len,from,size)=>typeof v==='object'?(v.edge<0?size+v.edge+1:v.edge):start+len*v-from;spots.push([px(fx,r.x,r.width,clip.x,clip.width)/clip.width*100,px(fy,r.y,r.height,clip.y,clip.height)/clip.height*100])}
 const r=ring&&await p.locator(ring).boundingBox(),circle=r&&[(r.x-6-clip.x)/clip.width,(r.y-6-clip.y)/clip.height,(r.width+12)/clip.width,(r.height+12)/clip.height].map(v=>v*100+'%');
 img[name]={url:'data:image/jpeg;base64,'+(await p.screenshot({clip,type:'jpeg',quality:93})).toString('base64'),spots,circle,w:clip.width,h:clip.height}};
// everything from the top of one element down to the end of a table row, so no row is cut in half
const upTo=async(p,top,row,width)=>{const a=await p.locator(top).first().boundingBox(),z=await p.locator('tbody tr').nth(row).boundingBox();return {clip:{x:0,y:a.y-10,width,height:z.y+z.height-a.y+10}}};
const tick=async(p,...rows)=>{for(const i of rows)await p.locator('td.box').nth(i).click()};
const csv=(rows)=>({name:'my cases.csv',mimeType:'text/csv',buffer:Buffer.from(rows.map(r=>r.map(v=>/,/.test(v)?`"${v}"`:v).join(',')).join('\r\n'))});
await Promise.all([
 (async()=>{const p=await open();await rest(p);await shot('cover',p);
  await setFilter(p,'organSystem','Thoracic','Gastrointestinal');await tick(p,0,2);await rest(p);
  await shot('main',p,{marks:[['nav',.5,{edge:0}],['#themeBtn',.5,{edge:0}],['#saveBtn',.5,{edge:0}],['#importBtn',.5,{edge:0}],['#dataBtn',.5,{edge:0}],['#q',.82,.5],['#flt-site',.6,.5],['#status',.9,.5],['#count',{edge:0},.5],['#pickDelete',1.35,.5],['#csvBtn',-.17,.5],['#flt-columns',{edge:-1},.5],['th.diagnosis',.72,.5],['td.box',{edge:0},.5]]});
  await shot('ticked',p,await upTo(p,'#listBar',2,560));
  await p.locator('td.box').nth(1).click();await p.click('#pickEdit');await p.selectOption('#bField','recut');await p.fill('#bValue','Teaching box 3');await rest(p);await shot('batch',p,{part:['#dlg']})})(),
 (async()=>{const p=await open({samples:false,h:420});await rest(p);await shot('empty',p)})(),
 (async()=>{const p=await open({h:900});await p.click('nav [data-view=add]');await p.fill('.add [id$=caseNumber]','SAMPLE-46');await p.fill('.add [id$=diagnosis]','Chromophobe renal cell carcinoma');await p.fill('.add [id$=organSystem]','Genitourinary');await p.fill('.add [id$=site]','Kidney');await p.fill('.add [id$=specimen]','Resection');
  for(const t of ['CK7+','CD117+'])await p.locator('.add [id$=stains]').pressSequentially(t+',');await p.fill('.add [id$=recut]','Teaching box 1');await p.fill('.add [id$=comments]','Made-up example. Clear cell borders and perinuclear halos.');await rest(p);await shot('add',p,{part:['#dlg']})})(),
 (async()=>{const p=await open({w:1240,h:640});await p.click('#flt-stains');await p.fill('#menu-stains .find','pax');
  await p.fill('#menu-stains .find','');await p.check('#menu-stains label:has-text("ER+") input');await p.fill('#menu-stains .find','a');await p.check('#menu-stains label:has-text("PAX8+") input');await p.fill('#menu-stains .find','pax');await p.waitForTimeout(100);await shot('orand',p,{part:['#flt-stains','#menu-stains'],pad:10});
  await p.keyboard.press('Escape');await p.click('#clear');await setFilter(p,'organSystem','Breast','Endocrine');await p.fill('#q','carcinoma');await rest(p);console.log('Filtered bar picture says',await p.textContent('#count'));await shot('chips',p,await upTo(p,'#q',1,900))})(),
 (async()=>{const p=await open();await p.click('#sort-diagnosis');await rest(p);await shot('sorted',p,await upTo(p,'thead',1,800));
  await p.click('#flt-columns');await p.uncheck('#menu-columns input[value=specimen]');await p.uncheck('#menu-columns input[value=molecular]');await p.mouse.move(2,2);await shot('columns',p,{part:['#flt-columns','#menu-columns'],pad:12})})(),
 (async()=>{const p=await open({w:1240,h:560});await p.click('nav [data-view=browse]');await p.click('.organ h2 button:has-text("Gastrointestinal")');await rest(p);await shot('browse',p)})(),
 (async()=>{const p=await open();await p.evaluate(()=>commit(s=>{s.cases.find(c=>c.diagnosis==='Follicular lymphoma').comments='Made-up example. Back-to-back follicles without tingible body macrophages. Good low-power view of the lost mantle zones.'},0));await p.click('text="Follicular lymphoma"');await rest(p);await shot('case',p,{part:['#dlg'],marks:[['#dlg .copy',1.7,.5],['.step',.78,1.35],['#dlg .actions button:has-text("Edit")',.5,{edge:-1}],['#dlg .actions .danger',.5,{edge:-1}]]})})(),
 (async()=>{const p=await open({h:1150});await p.click('#dataBtn');await rest(p);await shot('backup',p,{part:['#dlg'],marks:[1,2,3,4,5].map(n=>[`.job:nth-of-type(${n}) h3`,{edge:0},.5])});await p.keyboard.press('Escape');
  await p.click('#dataBtn');await p.uncheck('#inc-caseNumber');await p.uncheck('#inc-comments');const [d]=await Promise.all([p.waitForEvent('download'),p.click('text=Save view-only copy')]),f=at('.manual-view.html');fs.copyFileSync(await d.path(),f);
  try{const v=await p.context().newPage();await v.setViewportSize({width:1240,height:372});await v.goto('file://'+f);await rest(v);await shot('view',v)}finally{fs.unlinkSync(f)}})(),
 (async()=>{const p=await open({note:true});await p.evaluate(()=>commit(()=>{},3));await rest(p);const part=['#backupNote','#dataBtn'];await shot('unsaved',p,{part,pad:10});await Promise.all([p.waitForEvent('download'),p.click('#saveBtn')]);await rest(p);await shot('saved',p,{part,pad:10})})(),
 (async()=>{const p=await open({samples:false,h:356});const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('#importBtn')]);await f.setFiles(csv(LIST));await p.waitForSelector('td.diagnosis');await rest(p);await shot('import',p)})(),
 (async()=>{const p=await open({h:450});await setFilter(p,'organSystem','Breast','Hematopathology');await setFilter(p,'specimen','Core biopsy');await p.click('#sort-diagnosis');await rest(p);await shot('export',p,{ring:'#csvBtn'});
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('#csvBtn')]);const t=fs.readFileSync(await d.path(),'utf8');img.rows=await p.evaluate(t=>parseCSV(t.replace(/^\ufeff/,'')),t)})()]);
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const sheet=rows=>`<div class="sheet"><table><thead><tr><th></th>${rows[0].map((_,i)=>`<th>${'ABCDEFGHI'[i]}</th>`).join('')}</tr></thead><tbody>${rows.map((r,n)=>`<tr><th>${n+1}</th>${r.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const kinds={
 img:n=>{const i=img[n];return `<div class="pic" style="aspect-ratio:${i.w}/${i.h}"><img src="${i.url}" alt="">${i.spots.map(([x,y],k)=>`<i class="n" style="left:${x}%;top:${y}%">${k+1}</i>`).join('')}${i.circle?`<i class="ring" style="left:${i.circle[0]};top:${i.circle[1]};width:${i.circle[2]};height:${i.circle[3]}"></i>`:''}</div>`},
 font:n=>'data:font/woff2;base64,'+fs.readFileSync(at(`fonts/${n}.woff2`),'base64'),
 icon:n=>'<span class="ico">'+(n==='copy'?src.match(/innerHTML = '(<svg viewBox="0 0 16 16".*?<\/svg>)/)[1]:src.match(new RegExp(`id="${n}"[^>]*>(<svg.*?</svg>)`))[1])+'</span>',
 sheet:n=>sheet(n==='import'?LIST:img.rows.map(r=>r.slice(0,7))),
 logo:()=>src.match(/<h1>(<svg.*?<\/svg>)/)[1],
 version:()=>src.match(/const VERSION = '([^']+)'/)[1]};
const html=fs.readFileSync(at('manual.html'),'utf8').replace(/{{(\w+)(?::([\w-]+))?}}/g,(m,k,n)=>{if(!kinds[k]||(k==='img'&&!img[n]))throw Error('nothing for '+m);return kinds[k](n)});
const p=await b.newPage({viewport:{width:816,height:1056}});await p.setContent(html,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);
const bad=await p.evaluate(()=>[...document.querySelectorAll('.page')].flatMap((s,i)=>{const lim=s.querySelector('footer')?.getBoundingClientRect().top??s.getBoundingClientRect().bottom,low=Math.max(...[...s.querySelectorAll('.body *')].map(e=>e.getBoundingClientRect().bottom),0);const wide=[...s.querySelectorAll('.body *')].some(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'&&!e.closest('.sheet,.pic'));return [...(low>lim-4?[`page ${i+1} is ${Math.round(low-lim)} too long`]:[]),...(wide?[`page ${i+1} is too wide`]:[])]}));
if(process.env.HTML)fs.writeFileSync(process.env.HTML,await p.content());
if(bad.length)throw Error(bad.join('; '));
await p.pdf({path:at('case-database-manual.pdf'),width:'8.5in',height:'11in',printBackground:true,tagged:true,outline:true});
console.log('Made guide/case-database-manual.pdf,',await p.locator('.page').count(),'pages,',Math.round(fs.statSync(at('case-database-manual.pdf')).size/1024),'KB');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
