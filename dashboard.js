// Dashboard PULSE : lit Intervals.icu (via la fonction Netlify) et les données locales de PULSE.
(()=>{
const tabs=[['jour','☀','Jour'],['forme','♥','Forme'],['perf','⚡','Perf'],['obj','⚑','Objectifs'],['pulse','🚴','PULSE']];
let wellness=[],acts=[],status='',current='jour',last='calendar';
const side=document.createElement('div');side.id='side';
side.innerHTML=tabs.map(([k,i,l])=>`<button type="button" data-s="${k}"><i>${i}</i>${l}</button>`).join('');
document.body.prepend(side);
for(const [k] of tabs.slice(0,4)){const s=document.createElement('section');s.id='d-'+k;document.querySelector('footer').before(s)}

const num=v=>v===null||v===undefined||v===''||!Number.isFinite(+v)?null:+v;
const fr=(v,d=0)=>v===null?'—':v.toLocaleString('fr-FR',{maximumFractionDigits:d});
const hm=s=>{if(!s)return '—';const m=Math.round(s/60);return `${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`};
const dayKey=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return isoLocal(d)};
const rides=()=>acts.filter(a=>/Ride/.test(a.type||''));
const latest=f=>{for(let i=wellness.length-1;i>=0;i--){const v=num(wellness[i][f]);if(v!==null&&v!==0)return v}return null};
const series=(f,k=1)=>wellness.slice(-14).map(w=>num(w[f])).filter(v=>v!==null&&v!==0).map(v=>v*k);

const card=(t,body,cls='',tag='')=>`<div class="d-card ${cls}"><div class="d-h"><b>${t}</b><em>${tag}</em></div>${body}</div>`;
const stat=(v,u,s)=>`<div class="d-big">${v} <small>${u}</small></div><p>${s}</p>`;
const rows=r=>r.map(([a,b])=>`<div class="d-row"><span>${a}</span><b>${b}</b></div>`).join('');
const bars=(v,l)=>{const m=Math.max(...v,0)||1;return `<div class="d-bars">${v.map((x,i)=>`<div><i style="height:${Math.max(3,x/m*100)}%"></i><span>${l[i]}</span></div>`).join('')}</div>`};
function line(v,color){if(v.length<2)return '<p>Pas encore assez de données.</p>';const lo=Math.min(...v),r=(Math.max(...v)-lo)||1,p=v.map((x,i)=>`${i*300/(v.length-1)},${82-(x-lo)/r*74}`).join(' ');return `<svg viewBox="0 0 300 90" preserveAspectRatio="none"><polygon points="0,90 ${p} 300,90" fill="${color}" opacity=".12"/><polyline points="${p}" fill="none" stroke="${color}" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`}

function form(){const c=latest('ctl'),a=num(wellness.at(-1)?.atl);return c===null||a===null?null:Math.round(c-a)}
const verdict=t=>t===null?['En attente','de données.']:t>5?['Vous êtes','frais.']:t>=-10?['Vous êtes','en équilibre.']:t>=-30?['Vous êtes','en charge.']:['Attention,','grosse fatigue.'];
function ring(t){const pct=t===null?0:Math.min(1,Math.max(0,(t+40)/60));return `<svg class="d-ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="none" stroke="#ffffff22" stroke-width="10"/><circle cx="60" cy="60" r="50" fill="none" stroke="#5ee0c0" stroke-width="10" stroke-dasharray="${pct*314} 314" transform="rotate(-90 60 60)"/><text x="60" y="70" text-anchor="middle" fill="#fff" font-size="30" font-weight="700">${t===null?'—':t>0?'+'+t:t}</text></svg>`}
const goals=()=>db.races.map(r=>({...r,days:Math.round((new Date(r.date+'T12:00:00')-new Date(dayKey(0)+'T12:00:00'))/864e5)})).filter(r=>r.days>=0).sort((a,b)=>a.days-b.days);
const goalCard=g=>card(esc(g.name),stat(g.days,'jours',`${new Date(g.date+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}${g.km?' · '+esc(g.km)+' km':''}${g.d?' · '+esc(g.d)+' m D+':''}`),'d-dark d-w2');

function page(k,title,a,b,body){document.getElementById('d-'+k).innerHTML=`<p class="d-k">${title}</p><h1 class="d-title">${a} <span style="color:#2f6bff">${b}</span></h1>${status?`<p class="muted">${esc(status)}</p>`:''}<div class="d-grid">${body}</div>`}
function render(){
 const t=form(),sleep=latest('sleepSecs'),ftpV=num(db.ftp),kg=num(db.weight);
 const mon=monday(0),week=[0,1,2,3,4,5,6].map(i=>{const d=new Date(mon);d.setDate(d.getDate()+i);const k=isoLocal(d);return rides().filter(a=>(a.start_date_local||'').startsWith(k)).reduce((s,a)=>s+(a.moving_time||0),0)/3600});
 const today=db.planned.filter(p=>p.date===dayKey(0)),next=goals()[0];
 page('jour',"Aujourd'hui",...verdict(t),
  card('Fraîcheur',ring(t)+rows([['Sommeil',hm(sleep)],['VFC',fr(latest('hrv'))+' ms'],['FC au repos',fr(latest('restingHR'))+' bpm']]),'d-dark d-tall','condition − fatigue')
  +card('Volume de la semaine',stat(acts.length?fr(week.reduce((a,b)=>a+b,0),1):'—','h','à vélo')+bars(week,['L','M','M','J','V','S','D']))
  +card('Séance du jour',today.length?today.map(p=>`<h3>${esc(p.workout.name)}</h3>${chartHTML(p.workout)}<p>${workoutMinutes(p.workout)} min · ${targetW(p.workout)} W</p>`).join(''):'<p>Repos, ou aucune séance planifiée.</p>')
  +(next?card('Prochain objectif',stat(next.days,'jours',esc(next.name)),'d-dark'):card('Prochain objectif','<p>Aucun objectif enregistré.</p>'))
  +card('Condition',line(series('ctl'),'#2f6bff'),'d-w3','14 jours'));
 page('forme','Forme et charge','Votre','condition.',
  card('Condition (CTL)',stat(fr(latest('ctl')),'','charge de fond')+line(series('ctl'),'#2f6bff'),'d-w2')
  +card('Fatigue (ATL)',stat(fr(num(wellness.at(-1)?.atl)),'','charge récente')+line(series('atl'),'#8a5cf6'),'d-w2')
  +card('VFC',line(series('hrv'),'#12a889'),'d-w2','14 jours')
  +card('Sommeil (heures)',line(series('sleepSecs',1/3600),'#2f6bff'),'d-w2','14 jours'));
 const zones=[1,2,3,4,5,6,7].map(z=>rides().reduce((s,a)=>s+((a.icu_zone_times||[]).find(x=>x.id==='Z'+z)?.secs||0),0)/3600);
 page('perf','Performance',ftpV&&kg?fr(ftpV/kg,2)+' W/kg':'—','au seuil.',
  card('FTP',stat(fr(ftpV),'W',fr(kg,1)+' kg'),'d-dark')
  +card('Records de puissance',rows(durations.map(([id,l])=>[l,db.records[id]?esc(db.records[id])+' W':'—'])),'d-tall')
  +card('Temps par zone',bars(zones,['Z1','Z2','Z3','Z4','Z5','Z6','Z7']),'d-w2','heures, 30 jours')
  +card('Dernières sorties',rides().length?rows([...rides()].sort((a,b)=>(b.start_date_local||'').localeCompare(a.start_date_local||'')).slice(0,6).map(a=>[`${esc((a.start_date_local||'').slice(5,10).split('-').reverse().join('/'))} · ${esc(a.name||'Sortie')}`,`${a.distance?fr(a.distance/1000)+' km · ':''}${hm(a.moving_time)}`])):'<p>Aucune sortie reçue.</p>','d-w3'));
 const g=goals(),missing=[['Faucigny Glières','2027-06-06'],['Étape du Tour Femmes','2027-08-08']].filter(([n,d])=>d>=dayKey(0)&&!db.races.some(r=>r.date===d));
 page('obj','Objectifs','Vos','rendez-vous.',
  g.map(goalCard).join('')
  +(missing.length?card('À ajouter',rows(missing.map(([n,d])=>[n,d.split('-').reverse().join('/')]))+'<p><button type="button" id="d-add">Ajouter à ma saison</button></p>','d-w2'):'')
  +card('Plan proposé',rows([['Janv. – févr.','Fondation, endurance'],['Mars – avril','Sweet spot et seuil'],['Mai','Spécifique montagne'],['Fin mai','Affûtage'],['Juin – juillet','Relance, longues montées']]),'d-w2'));
 const add=document.getElementById('d-add');
 if(add)add.onclick=()=>{for(const [name,date] of missing)db.races.push({name,date,km:'',d:'',priority:'A — objectif majeur'});db.races.sort((a,b)=>a.date.localeCompare(b.date));persist();renderRaces();render()};
}
async function load(){
 if(!icuApiKey){status='Connectez Intervals.icu (onglet PULSE, Mon profil) pour voir vos données.';wellness=[];acts=[];return render()}
 status='Chargement…';render();
 const range=n=>({oldest:dayKey(-n),newest:dayKey(0)});
 const [w,a]=await Promise.allSettled([icuCall('wellness',range(42)),icuCall('activities',range(30))]);
 wellness=w.status==='fulfilled'&&Array.isArray(w.value)?w.value.sort((x,y)=>String(x.id).localeCompare(String(y.id))):[];
 acts=a.status==='fulfilled'&&Array.isArray(a.value)?a.value:[];
 const bad=[w,a].find(r=>r.status==='rejected');
 status=bad?'Données incomplètes : '+bad.reason.message:'';render();
}
function go(k){
 current=k;document.body.classList.toggle('in-pulse',k==='pulse');
 side.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.s===k));
 if(k==='pulse')document.querySelector(`#nav [data-tab="${last}"]`).click();
 else{document.querySelectorAll('#nav button').forEach(b=>{if(b.classList.contains('active'))last=b.dataset.tab;b.classList.remove('active')});
  document.querySelectorAll('section').forEach(s=>s.classList.toggle('active',s.id==='d-'+k));render()}
 scrollTo(0,0);
}
side.querySelectorAll('button').forEach(b=>b.onclick=()=>go(b.dataset.s));
go('jour');load();
// Recharge après connexion ou déconnexion dans « Mon profil ».
const note=document.getElementById('icuStatus');let seen=!!icuApiKey;
new MutationObserver(()=>{const ok=note.textContent.startsWith('Connecté à');const off=note.textContent.startsWith('Déconnecté');if(ok&&!seen){seen=true;load()}if(off){seen=false;load()}}).observe(note,{childList:true,characterData:true,subtree:true});
})();
