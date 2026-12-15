import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, SETS, TIER_NAMES, TIER_WEIGHTS, drawFromBins } from '../src/core/catalog.js';
const bins = TIER_NAMES.map((_,t)=>CATALOG.filter(c=>c.tier===t));
test('exact Series 02 catalog, stable IDs, and saved positions', ()=>{
  assert.equal(SETS.length,12);
  assert.equal(CATALOG.length,464);
  assert.deepEqual(bins.map(b=>b.length),[104,127,150,70,13]);
  assert.equal(new Set(CATALOG.map(c=>c.id)).size,464);
  assert.equal(new Set(CATALOG.map(c=>c.name)).size,464);
  for(const [i,c] of CATALOG.entries()) assert.equal(c.id,i);
  const data=JSON.stringify(CATALOG.map(c=>[c.id,c.name,c.family,c.set,c.tier]));
  let h=2166136261;
  for(let i=0;i<data.length;i++)h=Math.imul(h^data.charCodeAt(i),16777619)>>>0;
  assert.equal(h.toString(16).padStart(8,'0'),'06920a32');
  assert(Object.isFrozen(CATALOG));assert(CATALOG.every(Object.isFrozen));
});
test('all 10,000 weight buckets and every individual outcome', ()=>{
  const count=[0,0,0,0,0];
  for(let i=0;i<10000;i++){let vals=[i,0];count[drawFromBins(bins,()=>vals.shift()).tier]++;}
  assert.deepEqual(count,TIER_WEIGHTS);
  for(const [t,b] of bins.entries()){
    const boundary=TIER_WEIGHTS.slice(0,t).reduce((a,v)=>a+v,0);
    for(const [i,c] of b.entries()){
      const values=[boundary,i];assert.equal(drawFromBins(bins,()=>values.shift()),c);
    }
  }
});
test('invalid randomness and invalid empty tiers are rejected', ()=>{
  for(const value of [-1,0.5,NaN,10000])assert.throws(()=>drawFromBins(bins,()=>value),RangeError);
  assert.throws(()=>drawFromBins([[],...bins.slice(1)],()=>0),RangeError);
  assert.throws(()=>drawFromBins(bins,max=>max===10000?0:max),RangeError);
});
