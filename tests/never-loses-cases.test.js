const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
// Real saves through the app, then reload. Log what localStorage handed the page, what the 2nd store held, what the app showed.
const {chromium}=require('./lib.js');const U=APP;(async()=>{const b=await chromium.launch();const end=Date.now()+(+process.env.MS||12000);let r={rounds:0,stale:0,lost:0,damagedRounds:0,damagedHandedStale:0,damagedLost:0,damagedNotKept:0};
while(Date.now()<end){const x=await b.newContext();const p=await x.newPage();await p.addInitScript(()=>{window.seen=localStorage['caseIndex.v1']});await p.goto(U);let want=0;
for(let i=0;i<8;i++){await p.evaluate(()=>commit(s=>{s.cases.push({id:newId(),caseNumber:'Z',diagnosis:'Z',added:'2026-01-01'})}));want++;const dmg=i%4===3;await p.waitForTimeout(150);
if(dmg){await p.evaluate(()=>{localStorage['caseIndex.v1']='{oops'});await p.waitForTimeout(150)}
await p.reload();const o=await p.evaluate(()=>({seen:window.seen,n:state.cases.length,kept:localStorage['caseIndex.v1.damaged']}));r.rounds++;let c=-1;try{c=JSON.parse(o.seen||'{"cases":[]}').cases.length}catch{}
if(dmg){r.damagedRounds++;if(o.seen!=='{oops')r.damagedHandedStale++;else if(o.kept!=='{oops')r.damagedNotKept++;if(o.n!==want)r.damagedLost++}else{if(c!==want)r.stale++;if(o.n!==want)r.lost++}}
await x.close()}if(r.lost||r.damagedLost||!r.rounds)throw Error(JSON.stringify(r));console.log('PASS',JSON.stringify(r));await b.close()})().catch(e=>{console.error(e);process.exit(1)})
