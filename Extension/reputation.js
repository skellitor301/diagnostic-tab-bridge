'use strict';
// Only existing reports. No uploads, redirects, rescans or automatic retries.
// Worker requests are serialized. Keep a session budget even after worker restarts.
async function reserveLookup(){
  const {attempts=[]}=await chrome.storage.session.get('attempts');
  const now=Date.now(),day=attempts.filter(t=>now-t<86400000);
  if(day.length>=500||day.filter(t=>now-t<60000).length>=4)return false;
  day.push(now);await chrome.storage.session.set({attempts:day});return true;
}
async function reputation(url,level){
  const host=openingHost(url);
  if(!['domain','url'].includes(level))return 'denied';
  const {apiKey}=await chrome.storage.session.get('apiKey');
  if(!apiKey||!await reserveLookup())return 'unavailable';
  const endpoint=level==='domain'?'domains/'+host:'urls/'+btoa(url).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const response=await fetch('https://www.virustotal.com/api/v3/'+endpoint,{
    method:'GET',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',
    headers:{'x-apikey':apiKey},signal:AbortSignal.timeout(3000)
  });
  if(!response.ok)return 'unavailable';
  const {data}=await response.json();
  if(data?.type!==level||level==='domain'&&data.id!==host)return 'unavailable';
  const a=data.attributes,stats=a?.last_analysis_stats;
  if(!stats||!Number.isSafeInteger(a.last_analysis_date))return 'unavailable';
  if(stats.malicious>0||stats.suspicious>0)return 'blocked';
  if(stats.malicious!==0||stats.suspicious!==0||!Number.isSafeInteger(stats.harmless)||stats.harmless<1)return 'unavailable';
  const age=Date.now()/1000-a.last_analysis_date;
  if(age<0||age>7*86400)return 'unavailable';
  if(level==='url'&&a.last_final_url&&a.last_final_url!==url)return 'blocked';
  return 'pass';
}
