import {readFileSync,writeFileSync} from 'node:fs';
const html=readFileSync(new URL('./focus.html',import.meta.url),'utf8');
const collector=readFileSync(new URL('./focus.mjs',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const history=readFileSync(new URL('./historical.mjs',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const distribution=readFileSync(new URL('./distribution.mjs',import.meta.url),'utf8').replace(/^export /gm,'');
const reliability=readFileSync(new URL('./reliability.mjs',import.meta.url),'utf8').replace(/^export /gm,'');
const worker=`// Generated v47: focused migration collector and cached source balance.
${reliability}
${collector}
${history}
${distribution}
const PAGE=${JSON.stringify(html)};
function json(value,status=200){return new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});}
export default {
 async scheduled(event,env,ctx){if(event.cron==='* * * * *')ctx.waitUntil((async()=>{try{await collectFocus(env);}finally{try{await collectHistorical(env);}finally{await refreshDistribution(env);}}})());},
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path==='/historical'){
   if(request.method!=='GET')return json({error:'Method not allowed'},405);
   try{const row=await env.DB.prepare('SELECT snapshot FROM historical2026_control WHERE id=1').first();return json(row?.snapshot?JSON.parse(row.snapshot):{historical:{since:HISTORICAL_SINCE,initializing:true},counts:null});}catch(e){if(String(e.message).includes('no such table'))return json({historical:{since:HISTORICAL_SINCE,initializing:true},counts:null});return json({error:'Historical data unavailable: '+e.message},503);}
  }
  if(path==='/distribution'){
   if(request.method!=='GET')return json({error:'Method not allowed'},405);
   try{const row=await env.DB.prepare('SELECT data FROM second_distribution WHERE id=1').first();return json(row?.data?JSON.parse(row.data):{total:null});}catch(e){if(String(e.message).includes('no such table'))return json({total:null});return json({error:'Distribution unavailable: '+e.message},503);}
  }
  if(path==='/live'){
   if(request.method!=='GET')return json({error:'Method not allowed'},405);
   try{const row=await env.DB.prepare('SELECT snapshot FROM focus_control WHERE id=1').first();return json(row?.snapshot?JSON.parse(row.snapshot):{version:47,startedAt:null,counts:null,error:'Waiting for first scheduled collection'});}catch{return json({error:'Collector not initialized; check DB binding and Cron Trigger'},503);}
  }
  if(path==='/stats'||path.startsWith('/d1/')||path==='/wallet-balances'||path.startsWith('/horizon/'))return json({error:'Legacy analytics disabled in v36. Use /live.'},410);
  if(path==='/'&&request.method==='GET')return new Response(PAGE,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}});
  return json({error:'Not found'},404);
 }
};`;
writeFileSync(new URL('../worker.js',import.meta.url),worker);
console.log('Focused worker generated: '+worker.length+' bytes');
