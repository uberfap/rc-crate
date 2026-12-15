(()=>{const root=document.getElementById("rc02");/* INLINE_CATALOG */
const tier=TIER_NAMES,colors=['#bcc8de','#5aafff','#b68aff','#ff6abe','#ffd464'],weights=TIER_WEIGHTS;
const alias={'MDPV':'methylenedioxypyrovalerone','Pyrovalerone':'4-Me-α-PVP','α-PHP':'pv7','α-PiHP':'α-PHiP','PV-8':'α-PHpP α-PeP','PV-9':'α-POP','PV-10':'α-PNP','MePPP':'4-Me-α-PPP','MPHP':'4-Me-α-PHP','MD-PiHP':'MDPiHP','α-MT':'AMT','α-ET':'AET','4-MMC':'mephedrone','3-MMC':'metaphedrone','MXE':'methoxetamine','2F-DCK':'2fdck','N-Ethylhexedrone':'hexen NEH','NEP':'n-ethylpentedrone','4-AcO-DMT':'psilacetin','4-HO-MET':'metocin colour color','4-HO-MiPT':'miprocin','4-HO-DiPT':'iprocin','5-MeO-MiPT':'moxy','5-MeO-DiPT':'foxy','Psilocin':'4-HO-DMT','Psilocybin':'4-PO-DMT','Quaaludes':'methaqualone ludes','Bufotenin':'5-HO-DMT','Etodesnitazene':'etazene','Etonitazepyne':'N-pyrrolidino etonitazene','Metonitazepyne':'N-pyrrolidino metonitazene','Protonitazepyne':'N-pyrrolidino protonitazene','Isotonitazepyne':'N-pyrrolidino isotonitazene','Etonitazepipne':'N-piperidino etonitazene','N-Piperidinyl isotonitazene':'isotonitazepine','Ephylone':'N-ethylpentylone','Methylone':'bk-MDMA','3-MeO-PCP':'3methoxypcp','ALD-52':'1A-LSD','O-DSMT':'o-desmethyltramadol','6-APB':'benzofury','2-MXP':'methoxphenidine','Bromonordiazepam':'desalkylgidazepam','N-Ethylnorketamine':'NEK'};
Object.assign(alias,{"Hexen":"N-Ethylhexedrone","NEB":"N-Ethylbuphedrone","NEK":"N-Ethylnorketamine","MAL":"Methallylescaline","MPH":"Methylphenidate","EPH":"Ethylphenidate","IPPH":"Isopropylphenidate","NMC":"N-Methylcyclazodone","MPA":"Methiopropamine","PPH":"Propylphenidate","PPAP":"Phenylpropylaminopentane","N₂O":"Nitrous oxide"},{'Hexen':'NEH N-Ethylhexedrone','Nitrous':'N2O Nitrous oxide','α-PVP':'alphaPVP aPVP','MXiPr':'methoxisopropamine','MD-PiHP':'MDPiHP','4-MMC':'mephedrone','MiPT':'N-isopropyl-N-methyltryptamine'});
const papers=[["Tryptamine review","https://pmc.ncbi.nlm.nih.gov/articles/PMC7730282/","NMT|DMT|Psilocybin|Psilocin|5-MeO-DMT|α-MT|α-ET|DET|MET|DPT|DiPT|4-HO-MET|4-HO-DPT|4-AcO-DPT|4-AcO-DALT|4-AcO-MET|Bufotenin|5-MeO-αMT|5-MeO-DPT|5-MeO-DiPT|5-MeO-DALT|5-MeO-MiPT|5-MeO-MET|5-MeO-DET|DALT"],["Psilocybin analogues","https://pmc.ncbi.nlm.nih.gov/articles/PMC8033608/","4-AcO-DMT|4-HO-DET|4-HO-DiPT|4-HO-MiPT|4-AcO-DET|4-AcO-MiPT|4-AcO-DiPT|4-HO-MPT|4-AcO-MPT|4-HO-EPT|4-AcO-EPT|4-HO-MALT"],["Substituted tryptamines","https://pmc.ncbi.nlm.nih.gov/articles/PMC10029822/","4-MeO-DiPT|4-MeO-MiPT|5-MeO-DBT|5-Cl-DMT"],["5-MeO derivatives","https://pmc.ncbi.nlm.nih.gov/articles/PMC11412900/","5-MeO-MALT|5-MeO-EiPT|5-MeO-NiPT"],["EPT study","https://pmc.ncbi.nlm.nih.gov/articles/PMC11635065/","EPT|5-MeO-EPT"],["Tryptamine binding profiles","https://pmc.ncbi.nlm.nih.gov/articles/PMC10111620/","4-AcO-MALT|4-HO-DALT|4-PrO-DMT"],["MiPT crystal structure","https://pmc.ncbi.nlm.nih.gov/articles/PMC6727059/","MiPT"]];
const citation=name=>papers.findIndex(p=>p[2].split('|').includes(name));
const norm=s=>s.toLowerCase().replace(/^mbhp$/,'mdphp').replace(/alpha|α/g,'a').replace(/beta|β/g,'b').replace(/₂/g,'2').replace(/metazenes?/g,'nitazenes').replace(/[^a-z0-9]/g,'');
let items=[],bins;
items=CATALOG.map(({id,name:n,family,set,tier:t})=>({id,n,family,set,t,base:t,owned:0,key:[n,alias[n]||'',set].map(norm)}));
const updates=V3_TIER_UPDATES;
function index(){bins=tier.map((_,t)=>items.filter(v=>v.t===t))}
index();
const pct=n=>Number(n.toFixed(4))+'%';
const chance=c=>pct(weights[c.t]/100/bins[c.t].length);
const byName=n=>items.find(c=>c.n===n);
function draw(rand=Math.random){
 return drawFromBins(bins,max=>Math.floor(rand()*max));
}
function move(c,t){
 if(!c||!Number.isInteger(t)||t<0||t>4||c.t===t||bins[c.t].length<2)return false;
 c.t=t;index();return true;
}
function order(list){return list.sort((x,y)=>y.t-x.t || (x.n==='MDPV'?-1:y.n==='MDPV'?1:0) || x.id-y.id)}
function matches(q='',family=-1,t=-1,owned=false){
 const k=norm(q);let list=items.filter(c=>(family<0||family===c.family)&&(t<0||c.t===t)&&(!owned||c.owned)&&(c.key.some(s=>s.includes(k))));
 return order(list).sort((x,y)=>!k?0:Number(y.key[0]===k)-Number(x.key[0]===k)||Number(y.key[0].startsWith(k))-Number(x.key[0].startsWith(k)))
}
const tone=c=>'--h:'+colors[c.t];

function gem(c){
 const shade=[
 ['#172032','#334460','#647894','#8f9dbc','#cbd7e8','#e7f2ff','#ffffff'],
 ['#051554','#123caa','#126dff','#289dff','#57d8ff','#b4edff','#efffff'],
 ['#240664','#4512bf','#7927fa','#9d60ff','#ca9bff','#f0caff','#fff8ff'],
 ['#470d5b','#9b096f','#df157b','#ff408c','#ff78c4','#ffbceb','#fff4fe'],
 ['#582000','#ae4809','#eb7b07','#ffb312','#ffdf55','#fff1ab','#fffdf0']
 ][c.t];
 let out='';
 const poly=(points,j)=>'<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+shade[j]+'" stroke="'+shade[j]+'" stroke-width=".34"/>';
 const seed=Array.from(c.n).reduce((a,v)=>(a*31+v.charCodeAt(0))%509,27);
 const cut=(cx,cy,w,h,a,count,face)=>{
  const ring=(r,k)=>Array.from({length:count},(_,i)=>{
   const theta=(i+k)*2*Math.PI/count-Math.PI/2,x=Math.cos(theta)*w*r,y=Math.sin(theta)*h*r;
   return [Math.round(cx+x*Math.cos(a)-y*Math.sin(a)),Math.round(cy+x*Math.sin(a)+y*Math.cos(a))]});
  const outer=ring(1,face),bevel=ring(.82,face+.13),inner=ring(.49,face-.12);
  for(let i=0;i<count;i++){
   let k=(i+1)%count,p=(i+seed)%6;
   out+=poly([outer[i],outer[k],bevel[i]],[4,2,1,5,3,6][p]);
   out+=poly([bevel[i],outer[k],bevel[k]],[6,4,0,3,1,4][p]);
   out+=poly([bevel[i],bevel[k],inner[k]],[3,0,2,4,2,5][p]);
   out+=poly([bevel[i],inner[i],inner[k]],[5,4,1,3,6,3][p]);
   out+=poly([inner[i],inner[k],[cx-4,cy-3]],[4,3,2,3,5,6][p]);
  }
 };
 function prism(x,y,s,a){
  const pt=(u,v)=>[Math.round(x+s*(u*Math.cos(a)-v*Math.sin(a))),Math.round(y+s*(u*Math.sin(a)+v*Math.cos(a)))];
  const [A,B,C,D,E,F,G,H,I,J]=[[0,-42],[19,-22],[17,19],[0,39],[-17,22],[-20,-21],[4,-9],[2,27],[-7,-11],[-8,19]].map(p=>pt(...p));
  [[A,F,I,5],[A,I,G,6],[A,G,B,3],[G,B,C,2],[G,C,H,3],[C,H,D,1],[D,H,J,2],[J,D,E,1],[I,J,H,5],[I,G,H,4],[F,I,J,3],[J,E,F,2],[G,B,pt(12,-1),4],[F,I,pt(-11,1),6],[H,G,pt(2,7),6]].forEach(v=>{const t=v.pop();out+=poly(v,t)});
 }
 const offset=(seed%9-4)*.026;
 if(c.n==='α-PVP'){
   cut(56,54,44,43,.18,7,0);cut(56,54,25,24,-.1,6,0)
 }else if(c.family===0||c.family===4||c.family===3){
   if(c.t>=2){prism(32,59,.69,-.65+offset);prism(79,57,.76,.62+offset)}
   prism(56,48,c.t<2?1.09:1.04,c.family===4?.36+offset:offset);
   if(c.t===4){prism(40,70,.55,-1.03);prism(77,69,.47,1.08)}
 }else if(c.family===1||c.family===6||c.family===10){
   cut(56,53,43,43,offset,6+(seed%4),0);
 }else cut(56,53,39,47,offset,4+seed%4,0);
 const star=(x,y,n)=>'<path d="M'+x+' '+(y-n)+'l2 '+(n-2)+' '+(n-2)+' 2 -'+(n-2)+' 2 -2 '+(n-2)+' -2 -'+(n-2)+' -'+(n-2)+' -2 '+(n-2)+' -2z" fill="#fff"/>';
 if(c.t>1)out+=star(22,27,7)+star(91,70,6);
 if(c.t>2)out+=star(83,18,10)+star(20,83,4)+star(99,37,4);
 return '<svg class="gem" aria-hidden="true" viewBox="0 0 112 106">'+out+'</svg>';
}
function foil(c){
 const size=c.n.length>14?12.4:c.n.length>12?13.5:c.n.length>10?15:c.n.length>8?17:20;
 return '<div class="foil kind'+c.t+'" style="'+tone(c)+';--sz:'+size+'px"><span class="micro">'+tier[c.t]+'</span><div class="crystal">'+gem(c)+'</div><b>'+c.n+'</b><span class="set-name">'+(c.family===7?'Amphetamines':c.set)+'</span><span class="band"></span></div>'
}
const sample=()=>['DPT','2C-B','JWH-018','4-HO-MET','α-PHP','α-PVP','3-MeO-PCP','DMT','Ketamine','LSD','DCK'].map(byName);
const left=n=>'translate3d(-'+(158*n+76)+'px,0,0)';
function entry(c,active){return '<button class="entry" data-id="'+c.id+'" type="button" style="'+tone(c)+'" aria-pressed="'+(active===c.id)+'" aria-label="'+c.n+', '+tier[c.t]+', '+c.owned+' owned">'+gem(c)+'<span class="text"><b>'+c.n+'</b><small>'+tier[c.t]+'</small></span>'+(c.owned?'<em>×'+c.owned+'</em>':'')+'</button>'}
function state(){
 return {v:4,tiers:items.map(c=>c.t).join(''),copies:items.map(c=>c.owned).join(',')}
}
function restore(s){
 if(!s||(s.v!==3&&s.v!==4)||typeof s.tiers!=='string'||typeof s.copies!=='string')return false;
 let ts=s.tiers.split('').map(Number),inv=s.copies.split(',').map(Number);
 if(ts.length!==items.length||inv.length!==items.length||!/^[0-4]+$/.test(s.tiers)||!tier.every((_,i)=>ts.includes(i))||inv.some(x=>!Number.isSafeInteger(x)||x<0||x>1000000))return false;
 items.forEach((c,i)=>{c.t=s.v===3&&Object.hasOwn(updates,c.n)?updates[c.n]:ts[i];c.owned=inv[i]});index();return true;
}

const $=name=>root.querySelector('#r'+name);
const belt=$('belt'),bay=$('bay'),opener=$('open'),show=$('show'),pick=$('pick'),search=$('query'),family=$('family'),sound=$('sound');
let page=0,filter=-1,onlyOwned=false,active=-1,busy=false,ac=null,unmuted=false,pending=null,seq=0;
const size=12;
const setText=(n,s)=>{$(n).textContent=s};
const information=(a,b,h='#f6f5ff')=>{setText('win',a);setText('sub',b);$('win').style.color=h};
const host=()=>window.openai;
const getState=x=>x?.modelContent?.rc02||x?.rc02;
const key='rc02-464-v4';
function initial(){
 try{if(restore(getState(host()?.widgetState))){memory('Saved');return}}catch{}
 try{restore(JSON.parse(localStorage.getItem(key)||localStorage.getItem('rc02-464-v3')))}catch{}
}
const policy='Select a card to change its tier or preview its reveal.';
function memory(s){setText('store',s+' · '+policy)}
async function save(){
 const snapshot=state(),ticket=++seq;
 let local=false;
 try{localStorage.setItem(key,JSON.stringify(snapshot));local=true}catch{}
 if(typeof host()?.setWidgetState==='function'){
   try{await host().setWidgetState({modelContent:{rc02:snapshot}});if(seq===ticket)memory('Saved');return}catch{}
 }
 if(seq===ticket)memory(local?'Saved on this device':'Session only');
}
function idle(){motionTicket++;bay.classList.remove('locked','spin');bay.classList.remove('landed','big');bay.style.setProperty('--beam','#ad8aff');bay.style.setProperty('--travel','0%');$('burst').width=1;belt.innerHTML=sample().map(foil).join('');belt.style.transform=left(5)}
function update(){
 const n=items.filter(c=>c.owned>0).length;
  show.textContent='Preview MDPV';show.style.color=colors[byName('MDPV').t];
 $('count').innerHTML='<span>'+n+'</span> / '+items.length+' collected';
 $('meter').style.width=(n/items.length*100)+'%';
 $('tabs').innerHTML=tier.map((name,i)=>'<button type="button" style="--h:'+colors[i]+'" class="filter" data-tier="'+i+'" aria-pressed="'+(filter===i)+'"><b>'+name+'</b><small>'+pct(weights[i]/100)+'</small></button>').join('');
 $('owned').setAttribute('aria-pressed',String(onlyOwned));
 const list=matches(search.value,Number(family.value),filter,onlyOwned),last=Math.max(0,Math.ceil(list.length/size)-1);
 page=Math.max(0,Math.min(page,last));let start=page*size;
 $('grid').innerHTML=list.slice(start,start+size).map(c=>entry(c,active)).join('')||'<div class="empty">'+(onlyOwned?'No collected cards match this filter.':'No matching cards.')+'</div>';
 setText('meta',list.length+' / '+items.length);
 setText('page',list.length?(start+1)+'–'+Math.min(start+size,list.length)+' of '+list.length:'0 matches');
 $('prev').disabled=!page;$('next').disabled=page===last;
 const c=items[active];pick.hidden=!c;
 if(c){
   pick.style.setProperty('--h',colors[c.t]);
   const ref=citation(c.n);
   const cite=ref<0?'':'<div class="muted"><a href="'+papers[ref][1]+'" rel="noopener noreferrer" target="_blank">'+papers[ref][0]+' ↗</a></div>';
   pick.innerHTML='<div class="status"><strong>'+c.n+'</strong><div class="muted">'+c.set+' · '+chance(c)+' per case · '+c.owned+' owned</div>'+cite+'</div><select id="redit" aria-label="Change rarity" '+(busy||bins[c.t].length===1?'disabled':'')+'>'+tier.map((t,i)=>'<option value="'+i+'" '+(c.t===i?'selected':'')+'>'+t+'</option>').join('')+'</select><button type="button" class="reveal" id="rpreview" '+(busy?'disabled':'')+'>Preview</button><button id="rclose" type="button" aria-label="Close card">Close</button>';
 }
}
function refresh(){page=0;active=-1;update()}
function selectCard(id){
 active=active===id?-1:id;update();
 if(active!==-1)pick.scrollIntoView?.({block:'nearest'});
}
function incoming(s){
 if(!s||s.tiers===state().tiers&&s.copies===state().copies)return;
 if(busy){pending=s;return}
 if(restore(s)){idle();update();information('Collection synced','Ready for the next opening')}
}
window.addEventListener('openai:set_globals',e=>incoming(getState(e.detail?.globals?.widgetState)));
window.addEventListener('storage',e=>{if(e.key===key&&e.newValue&&!host()?.setWidgetState)try{incoming(JSON.parse(e.newValue))}catch{}});
function note(hz,len=.04,vol=.035,delay=0){
 if(!unmuted||!ac)return;
 try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;o.type='sine';o.frequency.value=hz;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+len+.02)}catch{}
}
sound.onclick=async()=>{
 try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();
 unmuted=!unmuted;sound.setAttribute('aria-pressed',String(unmuted));setText('sound',unmuted?'Sound on':'Sound off');note(730,.12)}
 catch{unmuted=false;setText('sound','Audio unavailable');sound.disabled=true}
};

function toneSweep(f1,f2,sec,level,lag=0,type='sine'){
 if(!unmuted||!ac)return;
 try{
  const when=ac.currentTime+lag,osc=ac.createOscillator(),gain=ac.createGain();
  osc.type=type;
  osc.frequency.setValueAtTime(f1,when);
  osc.frequency.exponentialRampToValueAtTime(f2,when+sec);
  gain.gain.setValueAtTime(.0001,when);
  gain.gain.exponentialRampToValueAtTime(level,when+Math.min(.004,sec*.13));
  gain.gain.exponentialRampToValueAtTime(.0001,when+sec);
  osc.connect(gain);gain.connect(ac.destination);osc.start(when);osc.stop(when+sec+.02)
 }catch{}
}
function clickTooth(v){
 const amount=1-Math.min(1,v/14);
 toneSweep(1750+amount*410,570,.026+amount*.026,.032+amount*.029,0,'triangle');
 toneSweep(500+amount*210,140,.035+amount*.055,.037+amount*.032,.002);
 toneSweep(4450,1760,.013,.009,.001,'triangle');
}
function ringOut(t){
 toneSweep(140,46,.65,.13);
 toneSweep(1740,99,.13,.033,.01,'triangle');
 const notes=[[392,523.25],[392,523.25,659.26],[329.63,493.88,659.26,987.77],[392,587.33,739.99,880,1174.66],[392,493.88,587.33,784,987.77,1174.66,1567.98]][t];
 notes.forEach((hz,i)=>{const lag=.055+.078*i;note(hz,.51+t*.14,.053,lag);note(hz*2.003,.43,.012,lag+.02)});
 if(t>=3){note(98,1.3,.09,.03);note(196,1.4,.046,.048);note(293.66,1.8,.028,.14)}
 if(t===4){note(1975.5,1.2,.018,.8);note(2349.3,.92,.013,.94)}
}

let motionTicket=0;
function burst(c,node,flat,offsetPx){
 const h=colors[c.t],target=$('burst');
 bay.style.setProperty('--beam',h);bay.classList.add('landed');
 if(c.t>=3)bay.classList.add('big');
 if(flat||!node.animate)return;
 const power=c.t,fx=power===4?1:power===3?.79:power===2?.54:.27;
 const ticket=motionTicket;
 const animate=(e,frames,duration,easing='cubic-bezier(.15,.83,.26,1)')=>e.animate(frames,{duration,easing});
 const lift=offsetPx+'px';
 const base='translateX('+lift+') ';
 animate(node,[{transform:'translateX(0px) perspective(600px) scale(1) rotateY(0)'},{transform:'translateX('+(offsetPx*.35)+'px) perspective(600px) scale(.93) rotateY(-7deg)',offset:.14},{transform:base+'perspective(600px) scale('+(1.12+.14*fx)+') rotateY(5deg)',offset:.53},{transform:base+'perspective(600px) scale(1.13) rotateY(0)'}],780,'cubic-bezier(.24,.18,.2,1)');
 animate(node.querySelector('.gem'),[{transform:'scale(.72) rotate(-17deg)'},{transform:'scale(1.22) rotate(7deg)',offset:.53},{transform:'scale(1) rotate(0deg)'}],840);
 const rings=bay.querySelectorAll('.reveal-stage i');
 rings.forEach((r,i)=>animate(r,[{transform:'translate(-50%,-50%) scale(.36) rotate(0)',opacity:0},{opacity:0,offset:i?.22:.08},{opacity:fx,offset:i?.33:.19},{transform:'translate(-50%,-50%) scale('+(i?2.45:3.75)+') rotate('+(i?'54':'-32')+'deg)',opacity:0}],i?1370:980,'cubic-bezier(.32,.33,.2,1)'));
 animate($('flare'),[{transform:'scaleX(0)',opacity:0},{transform:'scaleX(.25)',opacity:0,offset:.12},{transform:'scaleX(1)',opacity:fx*.78,offset:.23},{transform:'scaleX(.8)',opacity:0}],750,'linear');
 if(power>=2){
  animate($('shock'),[{transform:'translate(-50%,-50%) scale(.2)',opacity:.95},{transform:'translate(-50%,-50%) scale(5.5)',opacity:0}],850);
  animate($('ray'),[{transform:'translate(-50%,-50%) scale(.05) rotate(-23deg)',opacity:0},{opacity:1,offset:.21},{transform:'translate(-50%,-50%) scale(1.15) rotate(8deg)',opacity:.2}],1850);
 }
 const w=target.clientWidth,hgt=target.clientHeight;
 const scale=Math.min(2,window.devicePixelRatio||1);
 target.width=w*scale;target.height=hgt*scale;
 const ctx=target.getContext('2d');if(!ctx)return;
 ctx.scale(scale,scale);
 const particles=Array.from({length:Math.round(125*fx)},(_,i)=>{
 const a=Math.random()*Math.PI*2;
 return {a,v:(.35+Math.random()*.9)*Math.max(170,w*.55),l:.6+Math.random()*.85,i,r:1+3*Math.random(),o:Math.random()*.1};
 });
 const start=performance.now();
 function frame(now){
  if(ticket!==motionTicket)return;
  const time=(now-start)/1000;
  ctx.clearRect(0,0,w,hgt);
  ctx.globalCompositeOperation='lighter';
  for(const p of particles){
   const t=(time-p.o)/p.l;if(t<0||t>=1)continue;
   const d=63+p.v*(1-(1-t)**3)*(.62+fx*.48);
   const x=w/2+Math.cos(p.a)*d,y=hgt/2+Math.sin(p.a)*d*.68+100*t*t;
   if(x<0||x>w||y<0||y>hgt||Math.abs(x-w/2)<82&&Math.abs(y-hgt/2)<102)continue;
   ctx.save();ctx.translate(x,y);ctx.rotate(p.a+(p.i%3===0?0:t*4));ctx.fillStyle=p.i%4===0?'#fff':h;
   ctx.globalAlpha=Math.min(1,(1-t)*1.6);ctx.shadowColor=h;ctx.shadowBlur=6;
   if(p.i%5===1){const sz=p.r*2.6*(1-t);ctx.beginPath();ctx.moveTo(-sz,0);ctx.lineTo(-1,-1);ctx.lineTo(0,-sz);ctx.lineTo(1,-1);ctx.lineTo(sz,0);ctx.lineTo(1,1);ctx.lineTo(0,sz);ctx.lineTo(-1,1);ctx.closePath();ctx.fill()}
   else ctx.fillRect(0,0,p.i%3===0?2+35*(1-t)**5:p.r,p.r*.67);
   ctx.restore();
  }
  if(time<1.6)requestAnimationFrame(frame);else ctx.clearRect(0,0,w,hgt)
 }
 requestAnimationFrame(frame);
}
const skip=$('skip');
let instantFinish=null;
skip.onclick=()=>{if(!skip.disabled&&instantFinish)instantFinish()};
function runReel(card,demo,done){
 motionTicket++;
 const end=71,from=6,strip=Array.from({length:78},()=>draw());
 const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const flat=reduced||typeof requestAnimationFrame!=='function';
 const offset=(Math.random()<.5?-1:1)*(.13+.265*Math.random());
 const finishPos=end+offset;
 const travel=10250,hold=450,delay=510;
 const path=[[0,0,0],[.5,4,16],[1.5,20,16],[3,40,10.2],[5,55,5.25],[6.8,61.9,2.1],[8.2,63.96,1.015],[10.25,65,0]];
 function position(ms){
  const u=Math.max(0,Math.min(travel,ms))*.001;
  let j=0;while(j<path.length-2&&u>path[j+1][0])j++;
  const [a,p,v]=path[j],[b,q,w]=path[j+1],d=b-a,x=(u-a)/d;
  return from+((p*(1+2*x)+d*v*x)*(1-x)*(1-x)+(q*(3-2*x)-d*w*(1-x))*x*x)*(65+offset)/65
 }
 strip[end]=card;
 let started=null,previous=from,last=from,over=false,prepared=false,locked=false,didSlow=false,timeout;
 const pin=$('pins'),speed=$('speed'),gate=$('gateL'),other=$('gateR');
 const streaks=[...speed.children];
 const controls=bay.querySelectorAll('.gate,.runner,.pins,.reveal-stage *');
 for(const e of controls)for(const a of e.getAnimations?.()||[])a.cancel();
 const animate=(e,k,t,ease='ease-out')=>{if(!flat&&e.animate)e.animate(k,{duration:t,easing:ease})};
 function prepare(){
  if(prepared)return;prepared=true;
  belt.innerHTML=strip.map(foil).join('');belt.style.transform=left(from);
  bay.classList.remove('landed','big','locked');bay.style.setProperty('--beam','#ffcf61');$('burst').width=1;
  bay.classList.add('spin')
 }
 function finish(){
  if(over)return;over=true;instantFinish=null;clearTimeout(timeout);prepare();
  skip.disabled=true;skip.hidden=true;show.hidden=false;
  belt.style.transform=left(finishPos);speed.style.opacity=0;
  const node=belt.children[end];node.style.setProperty('--offset',(offset*158).toFixed(3)+'px');
  node.classList.add('win');bay.classList.remove('spin','locked');
  done();
  burst(card,node,flat,offset*158);ringOut(card.t);
 }
 if(flat){finish();return}
 skip.hidden=false;skip.disabled=true;show.hidden=true;
 instantFinish=finish;
 function shutter(e,d){
  const pos=x=>'translateX('+(d*x)+'%)'+(d>0?' rotate(180deg)':'');
  animate(e,[{transform:pos(104)},{transform:pos(0),offset:.28},{transform:pos(0),offset:.47},{transform:pos(104)}],615,'cubic-bezier(.36,.03,.43,1)')
 }
 shutter(gate,-1);shutter(other,1);
 toneSweep(230,52,.28,.075);toneSweep(344,88,.19,.09,.18,'triangle');toneSweep(80,480,.59,.049,.35);
 function step(now){
  if(over)return;
  if(started===null)started=now;
  const t=now-started;
  if(t>210)prepare();
  if(t>=delay){
   const ms=Math.min(t-delay,travel);
   const pos=position(ms);
   belt.style.transform=left(pos);
   const v=(position(ms+8)-position(ms-8))/.016;
   if(t>1200)skip.disabled=false;
   const hit=Math.round(pos);
   if(hit!==last){
    last=hit;clickTooth(v);
    const depth=v>8?1.5:v>3?3:5;
    animate(pin,[{transform:'translateY(0)'},{transform:'translateY(-'+depth+'px)',offset:.3},{transform:'translateY(0)'}],Math.min(140,800/Math.max(1,v)));
   }
   if(ms<5200){
    speed.style.opacity=Math.max(0,Math.min(.85,(v-5)*.074));
    for(let i=0;i<streaks.length;i++){
     const x=(((i+1)*.177+pos*(.015+.002*(i%4)))%1);
     streaks[i].style.transform='translate3d('+((1-x)*1150-215)+'px,0,0)'
    }
   }else if(previous<position(5200)){speed.style.opacity=0}
   previous=pos;
   if(ms>=6740&&!didSlow){didSlow=true;toneSweep(92,54,.68,.054)}
   if(ms>=travel&&!locked){
    locked=true;bay.classList.add('locked');toneSweep(216,83,.145,.07,0,'triangle');
   }
  }
  if(t<delay+travel+hold)requestAnimationFrame(step);
  else finish()
 }
 requestAnimationFrame(step);timeout=setTimeout(finish,delay+travel+hold+1200)
}
function roll(demoCard){
 if(busy)return;
 const c=demoCard||draw(),demo=!!demoCard;
 busy=true;opener.disabled=show.disabled=true;setText('open',demo?'Previewing…':'Opening…');
 information(demo?'Preview · '+c.n:'Opening case',demo?'No change to your collection':'The center marker picks the card');
 update();
 runReel(c,demo,()=>{
  if(pending){restore(pending);pending=null}
  const old=c.owned;
  if(!demo){c.owned++;save()}
  busy=false;opener.disabled=show.disabled=false;setText('open','Open case');
  information(c.n,(demo?'Preview':old?'Owned ×'+c.owned:'New card')+' · '+tier[c.t]+' · '+chance(c),colors[c.t]);update()
 })
}
family.innerHTML='<option value="-1">All 12 sets</option>'+SETS.map((name,i)=>'<option value="'+i+'">'+name+' ('+items.filter(c=>c.family===i).length+')</option>').join('');
family.value='-1';
family.onchange=refresh;search.oninput=refresh;
$('owned').onclick=()=>{onlyOwned=!onlyOwned;refresh()};
$('all').onclick=()=>{filter=-1;family.value='-1';onlyOwned=false;search.value='';refresh()};
$('tabs').onclick=e=>{const b=e.target.closest('[data-tier]');if(b){const t=+b.dataset.tier;filter=filter===t?-1:t;refresh();$('tabs').children[t].focus({preventScroll:true})}};
$('grid').onclick=e=>{const b=e.target.closest('[data-id]');if(b)selectCard(+b.dataset.id)};
$('prev').onclick=()=>{page--;active=-1;update()};$('next').onclick=()=>{page++;active=-1;update()};
pick.onchange=e=>{
 if(busy||e.target.id!=='redit')return;
 const c=items[active];if(move(c,Number(e.target.value))){
  const list=matches(search.value,Number(family.value),filter,onlyOwned);
  if(!list.includes(c))filter=-1;
  page=Math.floor(matches(search.value,Number(family.value),filter,onlyOwned).indexOf(c)/size);
  idle();information(c.n+' · '+tier[c.t],chance(c)+' per case',colors[c.t]);update();save();$('edit').focus({preventScroll:true})
 }
};
pick.onclick=e=>{
 if(e.target.id==='rclose'){active=-1;update()}
 if(e.target.id==='rpreview'&&items[active]){bay.scrollIntoView?.({block:'nearest'});roll(items[active])}
};
opener.onclick=()=>roll();show.onclick=()=>roll(byName('MDPV'));
initial();idle();update();
})();
