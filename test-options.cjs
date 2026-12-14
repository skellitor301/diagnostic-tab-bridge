'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(__dirname);
const html=fs.readFileSync('Extension/options.html','utf8');
function element(){return {children:[],append(...items){this.children.push(...items);},replaceChildren(){this.children=[];},reset(){}};}
const nodes=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],element()]));
const document={getElementById:id=>nodes[id]||null,createElement:element};
let state={sites:[],open:[],full:[]},grants=[],session={};
const chrome={storage:{
 local:{get:async()=>structuredClone(state),set:async data=>{state=structuredClone(data);}},
 session:{get:async()=>session,set:async data=>{session=data;},remove:async()=>{session={};}},
 onChanged:{addListener(){}}
},permissions:{request:async({origins})=>{grants.push(...origins);return true;},remove:async({origins})=>{grants=grants.filter(g=>!origins.includes(g));}}};
const ctx=vm.createContext({URL,chrome,document});
for(const name of ['common','options'])vm.runInContext(fs.readFileSync('Extension/'+name+'.js','utf8'),ctx);
async function run(){
 await ctx.render();
 const site='https://example.org/*',url='https://example.org/docs';
 await ctx.approve([site],url,true);await ctx.render();
 assert.deepEqual(state.full,[url]);assert.equal(nodes.open.children.length,1);
 assert.match(nodes.open.children[0].children[0],/full URL/);
 await ctx.approve([site],url,false);assert.deepEqual(state.full,[]);
 await ctx.approve([site],url,true);await ctx.render();
 await nodes.open.children[0].children[1].onclick();
 assert.deepEqual(state,{sites:[site],open:[],full:[]});
 await ctx.approve([site],url,true);await ctx.render();
 await nodes.sites.children[0].children[1].onclick();
 assert.deepEqual(state,{sites:[],open:[],full:[]});assert.deepEqual(grants,[]);
 nodes.key.value='x'.repeat(32);
 await nodes.vt.onsubmit({preventDefault(){}});
 assert.equal(nodes.key.value,'');assert(!state.apiKey);assert(session.apiKey);
 await nodes.forget.onclick();assert(!session.apiKey);
 console.log('PASS - options rendering, consent changes, removal and session key handling');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
