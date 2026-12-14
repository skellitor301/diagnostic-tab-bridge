'use strict';
const patterns = ['https://chatgpt.com/*','https://drive.google.com/*'];
function identity(raw) {
  if (!raw) return '';
  let u;
  try { u=new URL(raw); } catch (_) { return ''; }
  if(u.protocol!=='https:' || u.port || u.username || u.password)return '';
  const m = u.hostname==='chatgpt.com' ? /^\/(?:g\/[^/]+\/)?c\/([A-Za-z0-9_-]+)\/?$/.exec(u.pathname)
    : u.hostname==='drive.google.com' ? /^\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]+)\/?$/.exec(u.pathname) : null;
  return m ? u.hostname+'/'+m[1] : '';
}
async function legacyLookup(request){
  if(typeof request!=='string'||!/^[a-f0-9]{32}:[A-F0-9]{64}:[A-F0-9]{64}$/.test(request))return;
  const [nonce,folder,chat]=request.split(':');
  const {sites=[]}=await chrome.storage.local.get(["sites"]);
  if(!patterns.every(site=>sites.includes(site)))return;
  if(!await chrome.permissions.contains({origins:patterns}))return;
  const tabs=await chrome.tabs.query({url:patterns});
  const ids=new Set(tabs.filter(t=>!t.incognito).map(t=>identity(t.url)).filter(Boolean));
  const values=new Set(await Promise.all(Array.from(ids,id=>digest(nonce,id))));
  return nonce+':'+Number(values.has(folder))+':'+Number(values.has(chat));
}
