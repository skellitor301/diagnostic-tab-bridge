'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {randomBytes}=require('node:crypto');
const {setTimeout:wait}=require('node:timers/promises');
const {target,digest}=require('./Extension/common.js');
async function request(url,{action='check',mode='exact'}={}){
  if(!['check','ensure'].includes(action)||!['exact','page'].includes(mode)||action==='ensure'&&mode!=='exact')
    throw Error('Use check exact, check page or ensure exact.');
  const t=target(url),nonce=randomBytes(16).toString('hex');
  const line=[nonce,action,mode,await digest(nonce,t.site),await digest(nonce,mode==='page'?t.page:t.href)].join(':');
  const base=path.join(process.env.LOCALAPPDATA,'DiagnosticTabBridge','v2',nonce);
  const tmp=base+'.tmp',req=base+'.req',res=base+'.res';
  try{
    await fs.writeFile(tmp,line,{flag:'wx'});await fs.rename(tmp,req);
    for(let i=0;i<60;i++){
      await wait(100);
      try{
        const reply=await fs.readFile(res,'utf8');
        if(!reply.startsWith(nonce+':'))return 'unavailable';
        const status=reply.slice(33);
        return ['open','missing','opened','pending','denied','blocked','unavailable'].includes(status)?status:'unavailable';
      }catch(e){if(e.code!=='ENOENT')throw e;}
    }
    return 'unavailable';
  }catch{return 'unavailable';}
  finally{await Promise.allSettled([tmp,req,res].map(f=>fs.unlink(f)));}
}
module.exports={request};
if(require.main===module){
 const [action,url,mode='exact']=process.argv.slice(2);
 request(url,{action,mode}).then(status=>{
   console.log(status);process.exitCode=['open','opened'].includes(status)?0:status==='missing'?1:2;
 }).catch(e=>{console.error(e.message);process.exitCode=2;});
}
