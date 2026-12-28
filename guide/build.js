// Makes guide/about-case-database.html: takes fresh pictures of the app (made-up cases only) and puts them, with the fonts, into page.html. Also retakes the README pictures in docs/.
// Run after a version that looks different: node guide/build.js
process.env.ALL30='1';
const fs=require('fs'),path=require('path'),{chromium,APP,APPFILE,setFilter}=require('../tests/lib.js');
// a made-up list, as someone might keep it in Excel
const LIST=[['Case number','Diagnosis','Organ system','Organ','Specimen type','Stains and IHC','Molecular','Comments'],
['SAMPLE-41','Mantle cell lymphoma','Hematopathology','Lymph node','Excision','CD20+, CD5+, Cyclin D1+','t(11;14)','Made-up example.'],
['SAMPLE-42','Hepatocellular carcinoma','Gastrointestinal','Liver','Core biopsy','HepPar-1+, Arginase-1+','','Made-up example.'],
['SAMPLE-43','Leiomyoma','Gynecologic','Uterus','Resection','Desmin+, SMA+','',''],
['SAMPLE-44','Papillary urothelial carcinoma','Genitourinary','Bladder','Biopsy','GATA3+','','Made-up example.'],
['SAMPLE-45','Synovial sarcoma','Bone and soft tissue','Thigh','Core biopsy','TLE1+','SS18 rearrangement','']];
const at=f=>path.join(__dirname,f),img={};let csv='';
(async()=>{const b=await chromium.launch();
const conv=await b.newPage();
const store=async(name,buf)=>{img[name]=await conv.evaluate(async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/webp',.86)},buf.toString('base64'))};
// every picture is taken twice, light and dark; the page shows the one that matches
const keep=async(name,p,shot=()=>p.screenshot())=>{for(const t of ['dark','light']){await p.evaluate(t=>{document.documentElement.dataset.theme=t},t);await p.waitForTimeout(250);await store(name+'-'+t,await shot())}};
const open=async(h=760,samples=true)=>{const c=await b.newContext({viewport:{width:1240,height:h},deviceScaleFactor:2,acceptDownloads:true}),p=await c.newPage();p.setDefaultTimeout(8000);await p.goto(APP);if(samples)await p.click('text=Load sample cases');
 await p.evaluate(samples=>{const s=document.createElement('style');s.textContent=(samples?'#toast{display:none!important}':'')+'#backupNote{visibility:hidden}';document.head.append(s)},samples);return p};
const rest=async p=>{await p.evaluate(()=>{document.activeElement.blur();scrollTo(0,0)});await p.mouse.move(2,2)};
const tick=async p=>{for(const i of [0,2])await p.locator('td.box').nth(i).click()}; // Edit and Delete only show while something is ticked
const save=async(p,click)=>{const [d]=await Promise.all([p.waitForEvent('download'),click()]);return fs.readFileSync(await d.path(),'utf8')};
const box=p=>p.locator('#dlg').screenshot();
await Promise.all([
 (async()=>{const p=await open();await rest(p);await keep('table',p);await p.click('td.diagnosis >> nth=0');await keep('case1',p,()=>box(p));await p.keyboard.press('Escape');await p.evaluate(()=>commit(s=>{s.cases.find(c=>c.diagnosis==='Follicular lymphoma').comments='Made-up example. Back-to-back follicles without tingible body macrophages. Good low-power view of the lost mantle zones. BCL2 is strong within the follicles, so this pairs well with a reactive node for teaching.'},0));await p.click('text="Follicular lymphoma"');await keep('case',p,()=>box(p))})(),
 (async()=>{const p=await open();await setFilter(p,'organSystem','Breast','Gastrointestinal','Hematopathology');await p.click('#sort-diagnosis');await tick(p);await rest(p);await keep('filtered',p)})(),
 // the two pictures on the GitHub front page: a filter on and two cases ticked, so every button shows
 (async()=>{const p=await open(720);await p.setViewportSize({width:1280,height:720});await setFilter(p,'organSystem','Thoracic','Gastrointestinal');await tick(p);await rest(p);for(const t of ['light','dark']){await p.evaluate(t=>{document.documentElement.dataset.theme=t},t);await p.waitForTimeout(250);await p.screenshot({path:path.join(__dirname,'../docs/table-'+t+'.png')})}})(),
 (async()=>{const p=await open();await setFilter(p,'organSystem','Breast','Hematopathology');await setFilter(p,'specimen','Core biopsy');await p.click('#sort-diagnosis');await rest(p);await keep('export',p);csv=await save(p,()=>p.click('#csvBtn'))})(),
 (async()=>{const p=await open();await p.click('nav [data-view=browse]');for(const n of ['Breast','Gastrointestinal'])await p.click(`.organ h2 button:has-text("${n}")`);await rest(p);await keep('browse',p)})(),
 (async()=>{const p=await open(570,false);const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('#importBtn')]);
  await f.setFiles({name:'my cases.csv',mimeType:'text/csv',buffer:Buffer.from(LIST.map(r=>r.map(v=>/,/.test(v)?`"${v}"`:v).join(',')).join('\r\n'))});await p.waitForSelector('td.diagnosis');await rest(p);
  console.log('Import message:',await p.textContent('#toast'));await keep('import',p)})(),
 (async()=>{const p=await open();await p.click('#dataBtn');await p.uncheck('#inc-caseNumber');await p.uncheck('#inc-comments');const f=path.join(__dirname,'.view.html');fs.writeFileSync(f,await save(p,()=>p.click('text=Save view-only copy')));
  try{const v=await p.context().newPage();await v.goto('file://'+f);await rest(v);await keep('view',v)}finally{fs.unlinkSync(f)}})()]);
// the spreadsheet is the real saved file, without the date added
const rows=(await conv.evaluate(t=>{const out=[[]];let s='',q=false;for(const c of t.replace(/^\ufeff/,'')){if(c==='"')q=!q;else if(!q&&(c===','||c==='\n')){out.at(-1).push(s);s='';if(c==='\n')out.push([])}else if(c!=='\r')s+=c}out.at(-1).push(s);return out},csv)).filter(r=>r.length>1).map(r=>r.slice(0,9));
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;'),cls=i=>[3,5,6,7,8].includes(i)?' class="opt"':i===4?' class="opt2"':i===2?' class="opt3"':'';
const grid=rows=>'<table><colgroup><col><col><col><col></colgroup><thead><tr><th></th>'+rows[0].map((_,i)=>`<th${cls(i)}>${'ABCDEFGHI'[i]}</th>`).join('')+'</tr></thead><tbody>'+rows.map((r,n)=>`<tr><th>${n+1}</th>`+r.map((v,i)=>`<td${cls(i)}>${esc(v)}</td>`).join('')+'</tr>').join('')+'</tbody></table>';
const html=fs.readFileSync(at('page.html'),'utf8').replace(/<img(?: class="(\w+)")? src="{{img:(\w+)}}"([^>]*)>/g,(m,c,n,rest)=>['light','dark'].map(t=>`<img class="${c?c+' ':''}${t}" src="{{img:${n}-${t}}}"${rest}>`).join('')).replace(/{{(\w+)(?::([\w-]+))?}}/g,(m,k,n)=>{
 const v=k==='img'?img[n]:k==='font'?'data:font/woff2;base64,'+fs.readFileSync(at(`fonts/${n}.woff2`),'base64'):k==='sheet'?grid(rows):k==='importsheet'?grid(LIST):k==='logo'?fs.readFileSync(APPFILE,'utf8').match(/<h1>(<svg.*?<\/svg>)/)[1]:null;
 if(!v)throw Error('nothing for '+m);return v});
fs.writeFileSync(at('about-case-database.html'),html);console.log('Made guide/about-case-database.html,',Math.round(html.length/1024),'KB');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
