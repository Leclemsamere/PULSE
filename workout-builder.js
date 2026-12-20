
(()=>{
const nav=document.querySelector('#nav'), tab=document.createElement('button');
tab.dataset.tab='builder';tab.textContent='Créateur graphique';nav.insertBefore(tab,nav.querySelector('[data-tab="library"]'));
const sec=document.createElement('section');sec.id='builder';
sec.innerHTML=`<h2>Créateur graphique</h2><label>Titre</label><input id="pbName" value="Nouvelle séance"><div id="pbChart" class="chart" style="height:160px"></div><p id="pbStats"></p><div class="row"><button id="pbWarm">+ Échauffement</button><button id="pbEffort">+ Effort</button><button id="pbRest">+ Récupération</button><button id="pbCool">+ Retour au calme</button><button id="pbUp">+ Rampe montante</button><button id="pbDown">+ Rampe descendante</button><button id="pbIntervals">+ Intervalles</button></div><div id="pbRows"></div><button class="primary" id="pbSave">Enregistrer dans la bibliothèque</button>`;
document.querySelector('footer').before(sec);
tab.onclick=()=>{nav.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===tab));document.querySelectorAll('section').forEach(x=>x.classList.toggle('active',x===sec));refresh()};
const $=id=>document.getElementById(id);
let blocks=[],editing=null;
const ratio=b=>b.unit==='watts'?b.power/Number(db.ftp):b.power/100;
const watts=b=>ratio(b)*Number(db.ftp);
const zone=r=>r<=.55?'#4b9fe5':r<=.75?'#36b879':r<=.9?'#e7bd38':r<=1.05?'#ed8b38':'#e35656';
const expand=bs=>bs.flatMap(b=>b.kind==='intervals'?Array.from({length:Math.max(0,Math.min(40,Math.floor(b.reps)||0))},()=>[{name:'Effort',minutes:b.minutes,power:b.power,unit:b.unit},{name:'Récupération',minutes:b.restMinutes,power:b.restPower,unit:b.unit}]).flat():[b]);
const endRatio=b=>b.kind==='ramp'?ratio({...b,power:b.end}):ratio(b);
function preview(bs,height=52){bs=expand(bs);const max=Math.max(1.2,...bs.flatMap(b=>[ratio(b),endRatio(b)])),total=bs.reduce((a,b)=>a+Math.max(0,b.minutes),0)||1;return `<div class="chart" style="height:${height}px;gap:1px">${bs.map(b=>{const r=ratio(b),e=endRatio(b),h=Math.max(r,e,.02),label=`${Math.round(watts(b))}${b.kind==='ramp'?' → '+Math.round(e*db.ftp):''} W`;return `<div title="${esc(b.name)} : ${b.minutes} min, ${label}" style="position:relative;flex:${Math.max(.01,b.minutes)};min-width:0;height:${h/max*100}%;overflow:hidden"><div style="position:absolute;inset:0;background:${zone((r+e)/2)};clip-path:polygon(0 ${100-r/h*100}%,100% ${100-e/h*100}%,100% 100%,0 100%)"></div>${height>100&&b.minutes/total>=.075?`<div style="position:absolute;bottom:4px;width:100%;text-align:center;font-size:11px;font-weight:800;color:#fff;text-shadow:0 1px 3px #000;line-height:1.2">${b.minutes} min<br>${label}</div>`:''}</div>`}).join('')}</div>`}
function stats(bs){bs=expand(bs);let t=bs.reduce((a,b)=>a+b.minutes,0),kj=bs.reduce((a,b)=>a+(ratio(b)+endRatio(b))/2*db.ftp*b.minutes*.06,0);return `${Math.round(t*100)/100} min · env. ${Math.round(kj)} kcal (estimation)`;}
function refresh(){ $('pbChart').innerHTML=preview(blocks,150);$('pbChart').style.display='block';$('pbStats').textContent=stats(blocks);}
function draw(){ $('pbRows').innerHTML='';blocks.forEach((b,i)=>{
const row=document.createElement('div');row.className='card';row.draggable=true;
row.innerHTML=`<b>${esc(b.name)}</b><div class="grid"><div><label>Minutes</label><input type="number" min="0.1" step="0.1" value="${b.minutes}"></div><div><label>Puissance</label><input type="number" min="1" value="${b.power}"></div></div><select aria-label="Unité"><option value="percent">% FTP</option><option value="watts">Watts</option></select><div class="row"><button>↑</button><button>↓</button><button>Dupliquer</button><button>Répéter</button><button>Supprimer</button></div>`;
const [m,p]=row.querySelectorAll('input'),u=row.querySelector('select');u.value=b.unit;
function extra(label,key,step){const l=document.createElement('label');l.textContent=label;const inp=document.createElement('input');inp.type='number';inp.min=step;inp.step=step;inp.value=b[key];inp.oninput=()=>{b[key]=+inp.value;refresh()};l.append(inp);row.insertBefore(l,u);}
if(b.kind==='ramp'){p.previousElementSibling.textContent='Puissance de départ';extra('Puissance d’arrivée','end',1)}
if(b.kind==='intervals'){m.previousElementSibling.textContent='Durée effort (min)';p.previousElementSibling.textContent='Puissance effort';extra('Nombre de répétitions','reps',1);extra('Durée récupération (min)','restMinutes',.1);extra('Puissance récupération','restPower',1)}
m.oninput=()=>{b.minutes=+m.value;refresh()};p.oninput=()=>{b.power=+p.value;refresh()};u.onchange=()=>{for(const k of ['power','end','restPower'])if(b[k]!=null)b[k]=Math.round(u.value==='watts'?watts({...b,power:b[k]}):ratio({...b,power:b[k]})*100);b.unit=u.value;draw()};
const [up,down,dup,rep,del]=row.querySelectorAll('button');
function move(j){if(j<0||j>=blocks.length)return;blocks.splice(j,0,blocks.splice(i,1)[0]);draw()}
up.onclick=()=>move(i-1);down.onclick=()=>move(i+1);dup.onclick=()=>{blocks.splice(i+1,0,{...b});draw()};rep.onclick=()=>{let n=Number(prompt('Nombre total de répétitions',4));if(Number.isInteger(n)&&n>=2&&n<=40){blocks.splice(i+1,0,...Array.from({length:n-1},()=>({...b})));draw()}};del.onclick=()=>{blocks.splice(i,1);draw()};
row.ondragstart=e=>e.dataTransfer.setData('text/plain',String(i));row.ondragover=e=>e.preventDefault();row.ondrop=e=>{e.preventDefault();const j=Number(e.dataTransfer.getData('text/plain'));if(Number.isInteger(j)&&j>=0&&j<blocks.length){blocks.splice(i,0,blocks.splice(j,1)[0]);draw()}};
$('pbRows').append(row)});refresh()}
function add(name,minutes,power){blocks.push({name,minutes,power,unit:'percent'});draw()}
$('pbWarm').onclick=()=>add('Échauffement',10,55);$('pbEffort').onclick=()=>add('Effort',5,100);$('pbRest').onclick=()=>add('Récupération',3,50);$('pbCool').onclick=()=>add('Retour au calme',5,45);
$('pbUp').onclick=()=>{blocks.push({kind:'ramp',name:'Rampe montante',minutes:10,power:40,end:75,unit:'percent'});draw()};$('pbDown').onclick=()=>{blocks.push({kind:'ramp',name:'Rampe descendante',minutes:5,power:75,end:40,unit:'percent'});draw()};$('pbIntervals').onclick=()=>{blocks.push({kind:'intervals',name:'Intervalles',minutes:3,power:110,restMinutes:3,restPower:50,reps:3,unit:'percent'});draw()};
$('pbSave').onclick=()=>{const name=$('pbName').value.trim();if(!name||!blocks.length||blocks.some(b=>!Number.isFinite(b.minutes)||b.minutes<=0||!Number.isFinite(b.power)||b.power<=0)||blocks.some(b=>b.kind==='intervals'&&(!Number.isInteger(b.reps)||b.reps<1||b.reps>40||!(b.restMinutes>0)||!(b.restPower>0))||b.kind==='ramp'&&(!(b.end>0)||(b.name==='Rampe montante'?b.end<b.power:b.end>b.power)))||expand(blocks).reduce((a,b)=>a+b.minutes,0)>1200)return alert('Vérifie le titre, les durées et les puissances.');const w={name,blocks:blocks.map(b=>({...b})),reps:1,effort:1,power:50,unit:'percent',warm:0,cool:0,recovery:0};if(editing){Object.assign(getWorkout(editing),w);persist();renderLibrary()}else saveWorkout(w);editing=null;blocks=[];$('pbName').value='Nouvelle séance';draw();showTab('library')};
const oldMinutes=workoutMinutes,oldTarget=targetW,oldChart=chartHTML,oldZwo=zwoContents,oldExport=exportZwo,oldEdit=editWorkout,oldRender=renderLibrary,oldDays=drawDays;
workoutMinutes=w=>w.blocks?expand(w.blocks).reduce((a,b)=>a+b.minutes,0):oldMinutes(w);
targetW=w=>w.blocks?Math.round(Math.max(...expand(w.blocks).flatMap(b=>[watts(b),endRatio(b)*db.ftp]))):oldTarget(w);
chartHTML=w=>w.blocks?preview(w.blocks):oldChart(w);
zwoContents=w=>w.blocks?`<?xml version="1.0" encoding="UTF-8"?><workout_file><author>PULSE</author><name>${esc(w.name)}</name><sportType>bike</sportType><workout>${expand(w.blocks).map(b=>b.kind==='ramp'?`<${endRatio(b)>=ratio(b)?'Warmup':'Cooldown'} Duration="${Math.round(b.minutes*60)}" PowerLow="${ratio(b).toFixed(4)}" PowerHigh="${endRatio(b).toFixed(4)}"/>`:`<SteadyState Duration="${Math.round(b.minutes*60)}" Power="${ratio(b).toFixed(4)}"/>`).join('')}</workout></workout_file>`:oldZwo(w);
exportZwo=(id,planned)=>{const w=planned?db.planned.find(x=>x.id===id)?.workout:getWorkout(id);if(w?.blocks)downloadText(w.name.replace(/[^a-z0-9-]/gi,'_')+'.zwo',zwoContents(w),'application/xml');else oldExport(id,planned)};
editWorkout=id=>{const w=getWorkout(id);if(!w?.blocks)return oldEdit(id);editing=id;blocks=w.blocks.map(b=>({...b}));$('pbName').value=w.name;draw();showTab('builder')};
renderLibrary=()=>{oldRender();const q=($('librarySearch').value||'').toLowerCase();const shown=db.library.filter(w=>w.name.toLowerCase().includes(q));[...$('libraryItems').children].forEach((el,i)=>{if(shown[i]?.blocks)el.querySelector('.meta').textContent=stats(shown[i].blocks)+' · '+shown[i].blocks.length+' blocs'})};
drawDays=()=>{oldDays();const start=monday(weekOffset);[...$('days').children].forEach((el,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);const entries=db.planned.filter(x=>x.date===isoLocal(d));el.querySelectorAll('.meta').forEach((m,j)=>{if(entries[j]?.workout.blocks)m.textContent=stats(entries[j].workout.blocks)})})};
renderLibrary();drawDays();draw();
})();
