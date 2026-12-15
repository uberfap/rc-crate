import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, TIERS } from '../src/alfred/engine.ts';
import { collectionPage, FAMILIES, PAGE_SIZE } from '../src/alfred/collection.ts';
test('all pages cover exact stable catalog IDs, with no duplicates',()=>{
  const first=collectionPage({}, {scope:'all'});
  const ids=Array.from({length:first.pages},(_,i)=>collectionPage({}, {scope:'all',page:i+1}).items.map(x=>x.card.id)).flat();
  assert.equal(FAMILIES.length,12);assert.equal(ids.length,CARDS.length);assert.equal(new Set(ids).size,CARDS.length);
  assert.equal(first.items.length,PAGE_SIZE);
});
test('owned and missing are complementary for every family and rarity',()=>{
  const copies=Object.fromEntries(CARDS.filter(c=>c.id%3===0).map(c=>[c.id,2]));
  for(const family of FAMILIES)for(const tier of TIERS){
    const owned=collectionPage(copies,{family,tier});
    const missing=collectionPage(copies,{family,tier,scope:'missing'});
    assert.equal(owned.total+missing.total,owned.possible);
    assert.equal(owned.copies,2*owned.total);
    assert.equal(missing.owned,owned.total);
    assert(owned.items.every(x=>x.copies===2&&x.card.set===family&&x.card.tier===tier));
    assert(missing.items.every(x=>x.copies===0));
  }
});
test('empty, filtered and out-of-range pages are safe; invalid inputs fail closed',()=>{
  assert.equal(collectionPage({}).pages,1);assert.equal(collectionPage({}).items.length,0);
  const last=collectionPage({}, {scope:'all',page:999});assert.equal(last.page,last.pages);
  assert.throws(()=>collectionPage({}, {page:0}),/Invalid/);
  assert.throws(()=>collectionPage({}, {family:'unknown'}),/Invalid/);
  assert.throws(()=>collectionPage({}, {scope:'invalid' as never}),/Invalid/);
});
