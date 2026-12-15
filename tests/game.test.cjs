// Run the actual inline game script with a virtual frame clock and DOM stubs.
// Does not assess layout, audio quality or pixels.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../dist/index.html','utf8');
const src=html.split('<script>')[1].split('</script>')[0];
new vm.Script(src);
const pending=[],cache=new Map(),storage=new Map();
let reduced=false;
function node(){
 return {value:'',children:[],style:{setProperty(k,v){this[k]=v}},classList:{add(){},remove(){},toggle(){}},
  setAttribute(){},focus(){},animate(){},getContext(){return null},querySelector:el,querySelectorAll:()=>[],
  set innerHTML(v){this.html=v;if(this===el('#rbelt')) this.children=Array.from({length:78},node)},
  get innerHTML(){return this.html}};
}
function el(id){
 if(!cache.has(id)){
  if(id.startsWith('#r')&&!html.includes('id="'+id.slice(1)+'"'))throw Error('Missing element '+id);
  cache.set(id,node());
 }
 return cache.get(id);
}
const scope={console,window:{addEventListener(){},matchMedia:()=>({matches:reduced})},
 document:{getElementById:()=>node()},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
 requestAnimationFrame:cb=>pending.push(cb),setTimeout:()=>0,clearTimeout(){}};
vm.runInNewContext(src.replace('})();','globalThis.test={draw,state,restore,items,matches,byName,bins};})();'),scope);
const x=scope.test, total=()=>x.items.reduce((v,c)=>v+c.owned,0);
assert.deepEqual(Array.from(x.bins,b=>b.length),[104,127,150,70,13]);
const odds=[0,0,0,0,0];
for(let r=0;r<10000;r++) odds[x.draw(()=> (r+.5)/10000).t]++;
assert.deepEqual(odds,[4500,2800,1900,700,100]);
for(const [t,b] of x.bins.entries())for(const [j,c] of b.entries()){
 let vals=[(odds.slice(0,t).reduce((a,v)=>a+v,0)+.5)/10000,(j+.5)/b.length];
 assert.equal(x.draw(()=>vals.shift()),c);
}
for (const [q,t] of Object.entries({'α-PVP':4,'MDPV':4,'α-PHP':3,'MDPHP':3,'MXiPr':3,'α-PiHP':3,GBL:1}))assert.equal(x.byName(q).t,t,q);
assert(x.matches('alpha pihp').some(c=>c.n==='α-PiHP'));
assert(x.matches('MBHP').some(c=>c.n==='MDPHP'));
const initial=x.state(),count=total();
assert.equal(count,0,'fresh public installation has no seeded inventory');
const old={...initial,v:3,tiers:initial.tiers.split('').map((t,i)=>['GBL','MXiPr','α-PVP'].includes(x.items[i].n)?'0':t).join('')};
assert(x.restore(old));assert.deepEqual(x.state(),initial);
console.log('464 cards, 10,000 odds buckets, search, tier migration passed.',count,'copies');
function frame(t){for (const cb of pending.splice(0))cb(t)}
el('#rshow').onclick();
let before=0;
for(let t=0;t<=11200;t+=10){
 frame(t);assert.equal(total(),count);assert(el('#ropen').disabled);
 if(t>=510){const v=parseFloat(el('#rbelt').style.transform.split('(-')[1]);assert(v>=before);before=v;}
}
frame(11210);assert.equal(el('#rwin').textContent,'MDPV');assert.equal(total(),count);assert(!el('#ropen').disabled);
el('#ropen').onclick();el('#ropen').onclick();frame(0);frame(1300);
assert(!el('#rskip').disabled);el('#rskip').onclick();frame(13000);
assert.equal(total(),count+1);assert.equal(storage.get('rc02-464-v4'),JSON.stringify(x.state()));
reduced=true;el('#ropen').onclick();assert.equal(total(),count+2);
console.log('11.21s monotone roll, preview isolation, skip, double-click, save and reduced motion passed.');
