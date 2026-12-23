'use strict'
const $=id=>document.getElementById(id)
const fleet=[
['Pakettiauto M','MB Sprinter','B · Automaatti · 3 paikkaa','3,3 × 1,75 × 1,9 m · 1 150 kg',110,150,2],
['Pakettiauto L','MB Sprinter','B · Automaatti · 3 paikkaa','4,7 × 1,75 × 1,9 m · 1 030 kg',120,160,3],
['Pakettiauto XL','MB Sprinter','B · Takalaitanostin · 3 paikkaa','4,2 × 2,1 × 1,9 m · 750–1 000 kg',140,180,4],
['Kuorma-auto S','MB Sprinter','C1 · Takalaitanostin · 3 paikkaa','4,5 × 2,1 × 2,1 m · 1 800 kg',150,190,6],
['Kuorma-auto M','MB Atego','C · Takalaitanostin · 2 paikkaa','6,2 × 2,47 × 2,15 m · 3 000 kg',180,220,7],
['Kuorma-auto L','MB Atego','C · Takalaitanostin · 2 paikkaa','7,3 × 2,5 × 2,5 m · 7 600 kg',190,230,8],
['Kuorma-auto XL','MB Actros','C · Takalaitanostin · 2 paikkaa','8,3 × 2,5 × 2,6 m · 8 000 kg',210,250,9],
['Henkilöauto S','Ford Fiesta tai vastaava','B · Bensiini · 5 paikkaa','Pieni kaupunkiauto',60,90,11],
['Henkilöauto M','Opel Astra tai vastaava','B · Bensiini · 5 paikkaa','Keskikokoinen henkilöauto',70,100,12],
['Henkilöauto L','Ford S-Max tai vastaava','B · Bensiini · 5 paikkaa','Tilava perheauto',80,110,13],
['Autotraileri','Martz GT Kippbar','Jarrullinen · Vinssi','4,5 × 2,04 m · 2 070 kg',80,90,15],
['Kuomukärry','Brentex','Kippitoiminto','3,5 × 1,5 × 1,6 m · 450 kg',40,50,16],
['Koppikärry','Tomplan','Jarrullinen · Ramppi','3 × 1,5 × 1,8 m · 780 kg',60,70,17]]
const motion=matchMedia('(prefers-reduced-motion: no-preference)')
const watcher=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('wait');watcher.unobserve(e.target)}}))
function show(group){
 const names=['Pakettiautot','Kuorma-autot','Henkilöautot','Peräkärryt','Kaikki']
 $('tabs').innerHTML=names.map((n,i)=>'<button aria-pressed="'+(i===group)+'">'+n+'</button>').join('')
 ;[...$('tabs').children].forEach((el,i)=>el.onclick=()=>show(i))
 $('cards').replaceChildren()
 fleet.forEach(([name,model,spec,size,p,q,img],i)=>{
 if(group!==4&&group!==(i<3?0:i<7?1:i<10?2:3))return
 const card=document.createElement('article')
 card.innerHTML='<figure><img loading="lazy" src="img/'+img+'.webp" alt="'+name+' – '+model+'"></figure><div><small>'+model+'</small><h3>'+name+'</h3><p>'+spec+'<br>'+size+'</p><div class="row"><div><strong>'+p+' €</strong> / 12 h<br>'+q+' € / 24 h</div><button>Varaa →</button></div></div>'
 card.querySelector('button').onclick=()=>openBooking(i+1)
 $('cards').append(card)
 if(motion.matches){card.className='wait';watcher.observe(card)}
 })
}
show(0)
const menu=$('menu'),nav=document.querySelector('nav')
menu.onclick=()=>menu.setAttribute('aria-expanded',nav.classList.toggle('open'))
nav.onclick=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}
const van=document.querySelector('.art svg')
addEventListener('scroll',()=>{if(motion.matches&&scrollY<950)van.style.setProperty('--x',Math.min(scrollY*.09,46)+'px')},{passive:true})
van.onpointermove=e=>{if(motion.matches&&e.pointerType==='mouse')van.style.setProperty('--ry',((e.clientX-van.getBoundingClientRect().left)/van.clientWidth-.5)*8+'deg')}
van.onpointerleave=()=>van.style.setProperty('--ry','0deg')
const dialog=document.querySelector('dialog'),model=$('model'),lengthSelect=$('length'),date=$('date'),submit=$('submit')
const H=3600000,zone='Europe/Helsinki'
const dayFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})
const hourFmt=new Intl.DateTimeFormat('fi-FI',{timeZone:zone,hour:'2-digit',hourCycle:'h23'})
const day=t=>dayFmt.format(t),hh=t=>hourFmt.format(t)+':00'
const stamp=t=>day(t).split('-').reverse().join('.')+' klo '+hh(t)
const tomorrow=day(Date.now()+24*H)
date.min=day(Date.now());date.max=day(Date.now()+180*24*H);date.value=tomorrow
for(const el of [model,$('vehicle')])fleet.forEach(([name],i)=>el.add(new Option(name,i+1)))
for(const el of [lengthSelect,$('duration')])[12,24,48,72,96,120,144,168].forEach(n=>el.add(new Option(n<=24?n+' h':n/24+' vrk',n)))
const rpc=async(name,args={})=>{
 const res=await fetch('https://qanzybnydcsvqxjcrjeo.supabase.co/rest/v1/rpc/rk_'+name,{method:'POST',headers:{apikey:'sb_publishable_P7TzcUh8aR64TnwWmtKkqw_k59SGNhO','Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error(res.status)
 return res.json()
}
let expiryTimer;let busy=[],selected,month,pick,ready=false,working=false,receipt=null,requestId=0,timer,key
const midnight=d=>Date.parse(d+'T00:00:00Z')
const iso=t=>new Date(t).toISOString().slice(0,10)
function slots(d){
 const result=[]
 for(let t=midnight(d)-3*H;t<midnight(d)+22*H;t+=H)if(day(t)===d)result.push(t)
 return result
}
function free(t){
 return ready&&t>Date.now()&&t<=Date.now()+180*24*H&&!busy.some(r=>r.v===+model.value&&t<Date.parse(r.b)&&t+lengthSelect.value*H>Date.parse(r.a))
}
function button(title,active,disabled,click){
 const b=document.createElement('button');b.textContent=title;b.disabled=disabled;b.setAttribute('aria-pressed',active);b.onclick=click;return b
}
function draw(){
 if(receipt||working)return
 const cal=$('calendar'),times=$('times')
 $('month').textContent=new Date(month).toLocaleDateString('fi-FI',{month:'long',year:'numeric',timeZone:'UTC'})
 $('prev').disabled=iso(month).slice(0,7)<=date.min.slice(0,7)
 $('next').disabled=iso(month).slice(0,7)>=date.max.slice(0,7)
 cal.innerHTML='Ma Ti Ke To Pe La Su'.split(' ').map(x=>'<span>'+x+'</span>').join('')
 for(let i=0;i<(new Date(month).getUTCDay()+6)%7;i++)cal.append(document.createElement('i'))
 for(let t=month;iso(t).slice(0,7)===iso(month).slice(0,7);t+=24*H){
 const d=iso(t)
 cal.append(button(+d.slice(-2),d===selected,d<date.min||d>date.max||(ready&&!slots(d).some(free)),()=>{selected=d;date.value=d;pick=null;draw()}))
 }
 times.replaceChildren()
 const list=slots(selected)
 if(!free(pick))pick=null
 for(const t of list){
 const repeat=hh(t-H)===hh(t)||hh(t+H)===hh(t)
 const b=button(hh(t)+(repeat?(hh(t-H)===hh(t)?' B':' A'):''),pick===t,!free(t),()=>{pick=t;key=crypto.randomUUID();draw();submit.scrollIntoView({block:'nearest'})})
 if(repeat)b.title=new Date(t).toISOString()
 times.append(b)
 }
 const price=fleet[model.value-1][+lengthSelect.value===12?4:5]
 $('summary').textContent=(pick?'Nouto '+stamp(pick)+' · Palautus '+stamp(pick+lengthSelect.value*H)+' · ':'')+(lengthSelect.value>24?'Hinta sopimuksen mukaan':price+' €')
 submit.disabled=!pick||!ready
}
async function refresh(){
 const id=++requestId
 try{
 const data=await rpc('busy')
 if(id!==requestId||working||receipt)return
 busy=data;ready=true
 if(pick&&!free(pick))$('status').textContent='Aika ei ole enää vapaa. Valitse uusi aika.'
 else if($('status').textContent.startsWith('Haetaan')||$('status').textContent.startsWith('Yhteys'))$('status').textContent=''
 }catch{if(id!==requestId)return;ready=false;$('status').textContent='Yhteys katkesi. Yritetään uudelleen…'}
 draw()
}
function openBooking(v){
 if(working)return
 nav.onclick()
 model.value=$('vehicle').value=v;lengthSelect.value=$('duration').value
 if(!date.value||!date.validity.valid)date.value=tomorrow
 selected=date.value;month=midnight(selected.slice(0,7)+'-01');pick=null;ready=false
 dialog.showModal();dialog.scrollTop=0
 if(receipt)return
 $('status').textContent='Haetaan vapaita aikoja…';draw();refresh()
 timer=setInterval(refresh,20000)
}
document.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>openBooking($('vehicle').value))
$('featured').onclick=e=>{e.preventDefault();openBooking(2)}
$('close').onclick=()=>dialog.close()
dialog.oncancel=e=>{if(working)e.preventDefault()}
dialog.onclose=()=>{clearInterval(timer);timer=null;requestId++}
for(const [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>{
 const d=new Date(month);month=d.setUTCMonth(d.getUTCMonth()+n)
 selected=iso(month)<date.min?date.min:iso(month);date.value=selected;pick=null;draw()
}
model.onchange=lengthSelect.onchange=()=>{
 $('vehicle').value=model.value;$('duration').value=lengthSelect.value;pick=null;draw()
}
submit.onclick=async()=>{
 if(working||(!receipt&&!free(pick)))return
 working=true;requestId++;submit.disabled=true;$('close').disabled=true;$('chooser').inert=true
 $('status').textContent='Hetki…'
 try{
 if(receipt){
 await rpc('cancel',{k:receipt})
 clearTimeout(expiryTimer);receipt=null;pick=null;$('chooser').hidden=false;submit.textContent='Tee testivaraus'
 $('status').textContent='Testivaraus on poistettu.'
 }else{
 const result=await rpc('book',{v:+model.value,pickup:new Date(pick).toISOString(),hours:+lengthSelect.value,k:key})
 if(result==='ok'){
 receipt=key;expiryTimer=setTimeout(()=>{receipt=null;pick=null;$('chooser').hidden=false;submit.textContent='Tee testivaraus';$('status').textContent='Testivarauksen aika päättyi.';if(dialog.open)refresh()},1800000);$('chooser').hidden=true
 $('status').textContent='Testivaraus tallennettu. '+fleet[model.value-1][0]+' · '+$('summary').textContent+'. Aika vapautuu automaattisesti 30 minuutin kuluttua.'
 submit.textContent='Peru testivaraus'
 }else{
 $('status').textContent=result==='busy'?'Aika varattiin juuri. Valitse uusi aika.':result==='limit'?'Demon tuntiraja on täynnä. Yritä myöhemmin.':'Tarkista vuokra-aika.'
 pick=null
 }
 }
 }catch{$('status').textContent='Tallennusta ei voitu varmistaa. Tarkista yhteys ja yritä uudelleen.'}
 finally{
 working=false;$('close').disabled=false;$('chooser').inert=false
 if(receipt)submit.disabled=false
 else{ready=false;await refresh();if(!timer)timer=setInterval(refresh,20000)}
 }
}
