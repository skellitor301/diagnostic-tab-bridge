'use strict';
const el=id=>document.getElementById(id);
const say=msg=>el('message').textContent=msg;
async function settings(){return {sites:[],open:[],full:[],...await chrome.storage.local.get(['sites','open','full'])};}
async function approve(origins,link,full){
  try{
    if(!await chrome.permissions.request({origins}))return say('Site access was not granted.');
    const s=await settings();
    s.sites=[...new Set([...s.sites,...origins])];
    if(link){
      if(!s.open.includes(link))s.open.push(link);
      s.full=s.full.filter(x=>x!==link);
      if(full)s.full.push(link);
    }
    await chrome.storage.local.set(s);
    el('form').reset();el('full').disabled=true;say('Permissions saved.');
  }catch(e){say(e.message);}
}
el('form').onsubmit=e=>{
  e.preventDefault();
  try{
    const t=target(el('url').value);
    if(el('allow').checked)openingHost(t.href);
    approve([t.site],el('allow').checked?t.href:null,el('full').checked);
  }
  catch(err){say(err.message);}
};
el('legacy').onclick=()=>approve(['https://chatgpt.com/*','https://drive.google.com/*']);
async function render(){
 const s=await settings();
 for(const key of ['sites','open']){
  const list=el(key);list.replaceChildren();
  if(!s[key].length)list.textContent='None approved';
  for(const value of s[key]){
   const li=document.createElement('li'),button=document.createElement('button');
   li.append(value+(key==='open'?(s.full.includes(value)?' (full URL)':' (domain only)'):''),button);button.textContent='Remove';list.append(li);
   button.onclick=async()=>{
    try{
     const next=await settings();next[key]=next[key].filter(x=>x!==value);
     if(key==='sites')next.open=next.open.filter(x=>target(x).site!==value);
     next.full=next.full.filter(x=>next.open.includes(x));
     await chrome.storage.local.set(next);
     if(key==='sites')await chrome.permissions.remove({origins:[value]});
     say('Removed.');
    }catch(e){say(e.message);}
   };
  }
 }
}
chrome.storage.onChanged.addListener(render);
render();

el('allow').onchange=()=>{el('full').checked=false;el('full').disabled=!el('allow').checked;};
async function keyState(){
 const {apiKey}=await chrome.storage.session.get('apiKey');
 el('state').textContent=apiKey?'Key in session. Reports checked only when opening.':'No key. Local checks only.';
}
el('vt').onsubmit=async e=>{
 e.preventDefault();
 const apiKey=el('key').value.trim();el('key').value='';
 try{
  if(!/^[A-Za-z0-9_-]{16,256}$/.test(apiKey))throw Error('Check your key format.');
  if(!await chrome.permissions.request({origins:['https://www.virustotal.com/*']}))throw Error('VirusTotal permission declined.');
  await chrome.storage.session.set({apiKey});await keyState();
 }catch(err){el('state').textContent=err.message;}
};
el('forget').onclick=async()=>{await chrome.storage.session.remove('apiKey');await keyState();};
keyState();
