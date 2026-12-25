// node tests/run.js [part of a name ...]   Runs the checks, four at a time.
const {spawn}=require('child_process'),fs=require('fs');
const only=process.argv.slice(2),files=fs.readdirSync(__dirname).filter(f=>f.endsWith('.test.js')&&(!only.length||only.some(o=>f.includes(o))));
const queue=[...files],failed=[];
const next=()=>new Promise(done=>{const f=queue.shift();if(!f)return done();let out='';
  const c=spawn(process.execPath,[__dirname+'/'+f]);c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>out+=d);
  const timer=setTimeout(()=>{out+='\nTook longer than 90 seconds';c.kill()},90000);
  c.on('close',code=>{clearTimeout(timer);const ok=code===0&&/PASS/.test(out);console.log((ok?'ok    ':'FAILED ')+f);if(!ok){failed.push(f);console.log(out.slice(0,1500))}done(next())})});
Promise.all([next(),next(),next(),next()]).then(()=>{console.log(`${files.length-failed.length} of ${files.length} passed`);process.exit(failed.length?1:0)});
