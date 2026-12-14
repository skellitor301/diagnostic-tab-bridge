'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
process.chdir(__dirname);
const {target,digest}=require('./Extension/common.js');
const {request}=require('./client.cjs');
const noop={addListener(){}};
let handler,allowed=true,tabs=[],opened=[],replies=[];
const data={sites:['https://example.org/*','http://localhost/*'],open:['https://example.org/a']};
const port={onDisconnect:noop,onMessage:{addListener(f){handler=f;}},postMessage(msg){replies.push(msg);}};
let apiKey,verdict='clean',calls=[];
async function mockFetch(url,opt){
 calls.push(url);
 assert.equal(opt.method,'GET');assert.equal(opt.redirect,'error');assert.equal(opt.credentials,'omit');
 if(verdict==='timeout')throw Error('timed out');
 if(verdict==='quota')return {ok:false};
 const stats={malicious:verdict==='malicious'?1:0,suspicious:verdict==='suspicious'?1:0,harmless:verdict==='unknown'?0:4};
 const a={last_analysis_date:Math.floor(Date.now()/1000)-(verdict==='stale'?864000:0),last_analysis_stats:stats};
 return {ok:true,json:async()=>({data:{id:'example.org',type:url.includes('/domains/')?'domain':'url',attributes:a}})};
}
const chrome={runtime:{connectNative:()=>port,onInstalled:noop,onStartup:noop},action:{onClicked:noop},
 storage:{session:{get:async()=>({apiKey}),set:async()=>{}},local:{get:async()=>data}},permissions:{contains:async()=>allowed},
 windows:{getAll:async()=>[{id:1,incognito:true},{id:2,incognito:false}]},
 tabs:{query:async()=>tabs,create:async t=>opened.push(t)}};
const ctx=vm.createContext({chrome,fetch:mockFetch,btoa,AbortSignal,URL,crypto,TextEncoder,console,importScripts(...files){files.forEach(load);}});
function load(f){vm.runInContext(fs.readFileSync('Extension/'+f,'utf8'),ctx);}
load('background.js');
const nonce='a'.repeat(32);
async function msg(raw,action='check',mode='exact'){
 const t=target(raw);
 return [nonce,action,mode,await digest(nonce,t.site),await digest(nonce,mode==='page'?t.page:t.href)].join(':');
}
async function test(){
 const u=data.open[0];
 assert.throws(()=>target('https://*.example.org/'));
 assert.throws(()=>target('file:///tmp/x'));assert.throws(()=>target('javascript:alert(1)'));assert.throws(()=>target('https://user:pass@example.org'));
 assert.equal(await ctx.lookup(nonce+':ping'),nonce+':pong');
 assert.equal(await ctx.lookup('bad'),undefined);
 assert.equal(await ctx.lookup(await msg('https://other.org/')),nonce+':denied');
 tabs=[{url:u,incognito:true}];
 assert.equal(await ctx.lookup(await msg(u)),nonce+':missing');
 tabs=[{url:u+'?a=3#view'}];
 assert.equal(await ctx.lookup(await msg(u)),nonce+':missing');
 assert.equal(await ctx.lookup(await msg(u,'check','page')),nonce+':open');
 assert.equal(await ctx.lookup(await msg(u,'ensure','page')),nonce+':denied');
 assert.equal(await ctx.lookup(await msg(u+'/other','ensure')),nonce+':denied');
 allowed=false;assert.equal(await ctx.lookup(await msg(u,'ensure')),nonce+':denied');allowed=true;
 tabs=[{url:'http://localhost:8080/a',pendingUrl:u}];
 assert.equal(await ctx.lookup(await msg('http://localhost:8081/a')),nonce+':missing');
 assert.equal(await ctx.lookup(await msg('http://localhost:8080/a')),nonce+':open');
 assert.equal(await ctx.lookup(await msg(u,'ensure')),nonce+':open');
 assert.equal(opened.length,0);tabs=[];
 const req=await msg(u,'ensure');
 for(const raw of ['http://example.org/a','https://127.0.0.1/','https://localhost/','https://x.internal/','https://example.org/a.exe','https://example.org/a?key=1','https://example.org:9090/a','https://example.org/%61.cmd']){
   assert.throws(()=>ctx.openingHost(raw));
 }
 assert.equal(await ctx.lookup(req),nonce+':unavailable');
 assert.equal(calls.length,0);
 apiKey='mock key';
 for(const result of ['malicious','suspicious','stale','unknown','timeout','quota']){
  verdict=result;
  assert.equal(await ctx.lookup(req),nonce+(['malicious','suspicious'].includes(result)?':blocked':':unavailable'));
 }
 assert(calls.every(x=>x==='https://www.virustotal.com/api/v3/domains/example.org'));
 data.full=[u];verdict='malicious';
 assert.equal(await ctx.lookup(req),nonce+':blocked');
 assert.equal(calls.at(-1),'https://www.virustotal.com/api/v3/urls/'+Buffer.from(u).toString('base64url'));
 data.full=[];verdict='clean';assert.equal(opened.length,0);
 handler(req);handler(req);
 await vm.runInContext('queue',ctx);
 assert.deepEqual(replies,[nonce+':opened',nonce+':pending']);
 assert.equal(opened.length,1);assert.equal(opened[0].windowId,2);assert.equal(opened[0].active,false);
 data.sites.push('https://chatgpt.com/*','https://drive.google.com/*');
 tabs=[{url:'https://chatgpt.com/c/123?x=1'},{url:'https://drive.google.com/drive/u/0/folders/example'}];
 const old=[nonce,await digest(nonce,'drive.google.com/example'),await digest(nonce,'chatgpt.com/123')].join(':');
 assert.equal(await ctx.lookup(old),nonce+':1:1');
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'bridge-test-'));
 process.env.LOCALAPPDATA=temp;
 const dir=path.join(temp,'DiagnosticTabBridge','v2');fs.mkdirSync(dir,{recursive:true});
 try{
  const clients=Promise.all([request(u),request(u+'2')]);tabs=[{url:u}];
  for(let i=0;i<50&&fs.readdirSync(dir).filter(x=>x.endsWith('.req')).length!==2;i++)await new Promise(r=>setTimeout(r,10));
  for(const f of fs.readdirSync(dir)){
   const line=fs.readFileSync(path.join(dir,f),'utf8');assert(!line.includes('example.org'));
   fs.writeFileSync(path.join(dir,f.replace('.req','.res')),await ctx.lookup(line));
  }
  assert.deepEqual(await clients,['open','missing']);assert.deepEqual(fs.readdirSync(dir),[]);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
 let saved={};
 chrome.storage.session={get:async()=>saved,set:async v=>Object.assign(saved,v)};
 for(let i=0;i<4;i++)assert.equal(await ctx.reserveLookup(),true);
 assert.equal(await ctx.reserveLookup(),false);
 console.log('PASS - simulated Chrome, legacy adapter and concurrent file clients');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
