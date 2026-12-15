import test from 'node:test';
import assert from 'node:assert/strict';
import { CaseEconomy, type PlayerState, type Store } from '../src/alfred/economy.ts';
import { CARDS } from '../src/alfred/engine.ts';
import { PlaySession } from '../src/alfred/play-session.ts';
const now=Date.parse('2026-12-15T12:00:00Z');
const id=(n:number)=>String(((BigInt(now)-1420070400000n)<<22n)|BigInt(n));
const player={guildId:'100000000000000001',userId:'100000000000000002'};
class MemoryStore implements Store{
  private readonly data=new Map<string,PlayerState>();
  async load(key:string){const s=this.data.get(key);return s?structuredClone(s):null;}
  async commit(next:PlayerState,expected:number|null){
    if((this.data.get(next._id)?.version??null)!==expected)return false;
    this.data.set(next._id,structuredClone(next));return true;
  }
}
const media={animation:Buffer.from('test fixture'),durationMs:5000,result:{name:'spin.png',data:Buffer.from('fixture')}};
test('one committed card, one renderer call, exact selected winner',async()=>{
  const economy=new CaseEconomy(new MemoryStore(),()=>now,()=>CARDS[0]!);
  let renders=0;
  const game=new PlaySession(economy,async card=>{
    renders++;
    assert.equal(card.id,CARDS[0]!.id);
    assert.equal((await economy.view(player)).balance,450);
    assert.equal((await economy.view(player)).total,1);
    return media;
  });
  const result=await game.open(player,id(1));
  assert.equal(result.presentation,'animation');
  assert.equal(result.media,media);
  const retry=await game.open(player,id(1));
  assert.equal(retry.presentation,'recorded-result');
  assert.deepEqual(retry.receipt.result,result.receipt.result);
  assert.equal(renders,1);
});
test('simultaneous duplicate interaction only renders once',async()=>{
  const economy=new CaseEconomy(new MemoryStore(),()=>now,()=>CARDS[0]!);
  let renders=0;
  const game=new PlaySession(economy,async()=>{renders++;return media;});
  const replies=await Promise.all(Array.from({length:12},()=>game.open(player,id(2))));
  assert.equal(replies.filter(r=>r.presentation==='animation').length,1);
  assert.equal(replies.filter(r=>r.presentation==='recorded-result').length,11);
  assert.equal(renders,1);
  assert.equal((await game.balance(player)).total,1);
});
test('render failure returns exact recorded award, with no second charge',async()=>{
  const economy=new CaseEconomy(new MemoryStore(),()=>now,()=>CARDS[0]!);
  const game=new PlaySession(economy,async()=>{throw Error('render failed');},()=>{throw Error('logger failed');});
  const first=await game.open(player,id(3));
  assert.equal(first.presentation,'text-fallback');
  assert.equal(first.media,undefined);
  assert.equal(first.receipt.result.ok,true);
  const retry=await game.open(player,id(3));
  assert.deepEqual(retry.receipt.result,first.receipt.result);
  assert.equal((await game.balance(player)).balance,450);
  assert.equal((await game.balance(player)).total,1);
});
test('ten single opens, no rendering on denial, exact disclosed odds',async()=>{
  const economy=new CaseEconomy(new MemoryStore(),()=>now,()=>CARDS[0]!);
  let renders=0;
  const game=new PlaySession(economy,async()=>{renders++;return media;});
  for(let n=1;n<=10;n++)assert.equal((await game.open(player,id(n))).presentation,'animation');
  assert.equal((await game.open(player,id(11))).presentation,'denied');
  assert.equal(renders,10);
  assert.equal((await game.balance(player)).balance,0);
  assert.deepEqual(game.odds().map(t=>t.tierChance),[.45,.28,.19,.07,.01]);
  assert.equal(game.odds().reduce((sum,t)=>sum+t.cards,0),464);
  assert.equal((await game.daily(player,id(12))).result.ok,false);
});
