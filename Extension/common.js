'use strict';
function target(raw) {
  const u=new URL(raw);
  if (!['https:','http:'].includes(u.protocol)||u.username||u.password||u.hostname.includes(':')||u.hostname.includes('*'))
    throw Error('Enter an HTTP or HTTPS address without credentials. IPv6 literals are unsupported.');
  return {href:u.href,site:u.protocol+'//'+u.hostname+'/*',page:u.origin+u.pathname};
}
async function digest(nonce,id){
  const data=new TextEncoder().encode(nonce+'|'+id);
  const bytes=await crypto.subtle.digest('SHA-256',data);
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
}
if(typeof module!=='undefined')module.exports={target,digest};
// Local checks do not resolve DNS. Opening has a deliberately narrower policy.
function openingHost(raw){
  const u=new URL(raw),h=u.hostname;
  if(u.protocol!=='https:'||u.port||u.username||u.password||u.search||u.hash||
     u.href.includes('?')||u.href.includes('#')||h.length>253||!h.includes('.')||
     !h.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x)&&!x.startsWith('xn--'))||
     !/\.[a-z]{2,63}$/.test(h)||/\.(localhost|local|internal|lan|home|arpa|onion|test|invalid|example|corp)$/.test(h))
    throw Error('Opening requires a public-style HTTPS hostname on port 443, without credentials, query or fragment.');
  let path=u.pathname;
  try{path=decodeURIComponent(path);}catch{throw Error('Invalid path encoding.');}
  if(/[%\\\x00-\x1f\x7f]|\/\/|[?#:]/.test(path)||/\.(exe|msi|msix|bat|cmd|ps1|vbs|js|hta|scr|jar|lnk|reg|zip|rar|7z|iso|dll|com|apk|dmg|pkg|sh|crx)(?:[. /;]|$)/i.test(path))
    throw Error('This path is ineligible for automatic opening.');
  return h;
}
