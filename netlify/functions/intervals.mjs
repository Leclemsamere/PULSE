// Personal-use proxy. No API key is embedded in deployed assets or logs.
const base='https://intervals.icu/api/v1/athlete/0';
const response=(status,obj)=>({statusCode:status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'same-origin'},body:JSON.stringify(obj)});
export async function handler(event){
 if(event.httpMethod!=='POST')return response(405,{error:'POST requis'});
 if((event.body||'').length>150000)return response(413,{error:'Requête trop volumineuse'});
 let input;try{input=JSON.parse(event.body||'{}')}catch{return response(400,{error:'JSON invalide'})}
 const {action,apiKey}=input;
 if(typeof apiKey!=='string'||!apiKey||apiKey.length>256)return response(400,{error:'Clé API absente ou invalide'});
 const auth='Basic '+Buffer.from('API_KEY:'+apiKey).toString('base64');
 let path,method='GET',body;
 const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
 switch(action){
 case 'profile':path=base;break;
 case 'activities':if(!validDate(input.oldest)||!validDate(input.newest))return response(400,{error:'Dates invalides'});path=base+'/activities?oldest='+input.oldest+'&newest='+input.newest;break;
 case 'wellness':if(!validDate(input.oldest)||!validDate(input.newest))return response(400,{error:'Dates invalides'});path=base+'/wellness?oldest='+input.oldest+'&newest='+input.newest;break;
 case 'power':path=base+'/power-curves?curves=all&type=Ride';break;
 case 'upsert':
  if(!Array.isArray(input.events)||input.events.length>30||!input.events.length)return response(400,{error:'1 à 30 séances requises'});
  for(const e of input.events){if(e.category!=='WORKOUT'||e.type!=='Ride'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(e.start_date_local)||typeof e.external_id!=='string'||!/^pulse-[\w.-]{1,90}$/.test(e.external_id)||typeof e.file_contents!=='string'||!e.file_contents.startsWith('<?xml')||e.file_contents.length>50000)return response(400,{error:'Format de séance invalide'})}
  path=base+'/events/bulk?upsert=true';method='POST';body=JSON.stringify(input.events);break;
 default:return response(400,{error:'Action non autorisée'});
 }
 try{
  const upstream=await fetch(path,{method,headers:{Authorization:auth,Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},body,signal:AbortSignal.timeout(20000)});
  const txt=await upstream.text();let parsed;try{parsed=JSON.parse(txt)}catch{parsed={message:txt.slice(0,300)}}
  if(!upstream.ok)return response(upstream.status,{error:upstream.status===401?'Clé API refusée':upstream.status===429?'Limite de requêtes Intervals.icu atteinte':(parsed.message||'Erreur Intervals.icu '+upstream.status)});
  return response(200,parsed);
 }catch{return response(502,{error:'Impossible de joindre Intervals.icu pour le moment'})}
}
