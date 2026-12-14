'use strict';
importScripts('common.js','legacy.js','reputation.js');
const recent=new Map();
async function lookup(req,received=Date.now()){
  if(typeof req!=='string')return;
  if(/^[a-f0-9]{32}:ping$/.test(req))return req.slice(0,33)+'pong';
  if(!/^[a-f0-9]{32}:(check|ensure):(exact|page):[A-F0-9]{64}:[A-F0-9]{64}$/.test(req))
    return legacyLookup(req);
  const [nonce,action,mode,hostHash,urlHash]=req.split(':');
  const reply=s=>nonce+':'+s;
  if(action==='ensure'&&mode!=='exact')return reply('denied');
  try{
    const {sites=[],open=[],full=[]}=await chrome.storage.local.get(['sites','open','full']);
    let site;
    for(const pattern of sites){
      if(await digest(nonce,pattern)===hostHash){site=pattern;break;}
    }
    if(!site||!await chrome.permissions.contains({origins:[site]}))return reply('denied');
    const tabs=await chrome.tabs.query({url:[site]});
    for(const tab of tabs){
      if(tab.incognito)continue;
      for(const raw of [tab.url,tab.pendingUrl]){
        if(!raw)continue;
        let info;
        try{info=target(raw);}catch{continue;}
        if(info.site===site&&await digest(nonce,mode==='page'?info.page:info.href)===urlHash)
          return reply('open');
      }
    }
    if(action==='check')return reply('missing');
    for(const raw of open){
      const info=target(raw);
      if(info.site!==site||await digest(nonce,info.href)!==urlHash)continue;
      try{openingHost(info.href);}catch{return reply('blocked');}
      const now=Date.now();
      for(const [k,until] of recent)if(until<=now)recent.delete(k);
      if(recent.has(info.href))return reply('pending');
      const modeVT=full.includes(raw)?'url':'domain';
      if(!await chrome.permissions.contains({origins:['https://www.virustotal.com/*']}))return reply('unavailable');
      const verdict=await reputation(info.href,modeVT);
      if(verdict!=='pass')return reply(verdict);
      // A human or another app may have opened the destination during lookup.
      const again=await chrome.tabs.query({url:[site]});
      if(again.some(t=>!t.incognito&&(t.url===info.href||t.pendingUrl===info.href)))return reply('open');
      const windows=await chrome.windows.getAll({windowTypes:['normal']});
      const win=windows.find(w=>!w.incognito&&w.focused)||windows.find(w=>!w.incognito);
      if(!win)return reply('unavailable');
      const current=await chrome.storage.local.get(['sites','open','full']);
      if(Boolean(current.full?.includes(raw))!==full.includes(raw)||!current.open?.includes(raw)||!current.sites?.includes(site)||
         !await chrome.permissions.contains({origins:[site]}))return reply('denied');
      if(!await chrome.storage.session.get('apiKey').then(s=>!!s.apiKey))return reply('unavailable');
      if(Date.now()-received>4500)return reply("unavailable");
      await chrome.tabs.create({windowId:win.id,url:info.href,active:false});
      recent.set(info.href,Date.now()+3000);
      return reply('opened');
    }
    return reply('denied');
  }catch{return reply('unavailable');}
}
let port,queue=Promise.resolve();
function connect(){
  if(port)return;
  const current=chrome.runtime.connectNative('local.tcgdiagnostics.tabcheck');
  port=current;
  current.onMessage.addListener(req=>{
    const received=Date.now();
    queue=queue.then(async()=>{
      if(current!==port)return;
      const result=await lookup(req,received);
      if(result&&current===port)current.postMessage(result);
    }).catch(()=>console.warn('Bridge request failed'));
  });
  current.onDisconnect.addListener(()=>{void chrome.runtime.lastError;if(port===current)port=null;});
}
chrome.runtime.onInstalled.addListener(connect);
chrome.runtime.onStartup.addListener(connect);
chrome.action.onClicked.addListener(()=>{connect();chrome.runtime.openOptionsPage();});
connect();
