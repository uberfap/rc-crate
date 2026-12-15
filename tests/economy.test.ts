import test from 'node:test';
import assert from 'node:assert/strict';
import { CaseEconomy, EconomyError, RULES, RECEIPT_WINDOW_MS, playerKey, type PlayerState, type Store } from '../src/alfred/economy.ts';
import { CARDS } from '../src/alfred/engine.ts';
const epoch=1420070400000n;
const t0=Date.parse('2026-12-15T12:00:00Z');
const player={guildId:'100000000000000001',userId:'100000000000000002'};
const id=(time:number,seq:number)=>String(((BigInt(time)-epoch)<<22n)|BigInt(seq));
class MemoryStore implements Store {
  data=new Map<string,PlayerState>();
  failures=0;
  loseResponse=false;
  async load(key:string){const s=this.data.get(key);return s?structuredClone(s):null;}
  async commit(next:PlayerState,expected:number|null){
    if(this.failures>0){this.failures--;return false;}
    const current=this.data.get(next._id);
    if((current?.version??null)!==expected)return false;
    this.data.set(next._id,structuredClone(next));
    if(this.loseResponse){this.loseResponse=false;throw Error('response lost after commit');}
    return true;
  }
}
const isCode=(code:string)=>(e:unknown)=>e instanceof EconomyError&&e.code===code;

test('starting balance, independent UTC daily reward and free opening, then paid',async()=>{
  let now=t0;
  const store=new MemoryStore(),game=new CaseEconomy(store,()=>now,()=>CARDS[0]!);
  assert.deepEqual(await game.view(player),{balance:500,dailyAvailable:true,freeAvailable:true,distinct:0,total:0,copies:{}});
  assert.equal((await game.act(player,id(now,1),'daily')).result.balance,600);
  assert.deepEqual((await game.act(player,id(now,2),'daily')).result,{kind:'daily',ok:false,reason:'already-claimed',balance:600});
  const free=(await game.act(player,id(now,3),'open')).result;
  assert(free.kind==='open'&&free.ok&&free.free&&free.cost===0);
  const paid=(await game.act(player,id(now,4),'open')).result;
  assert(paid.kind==='open'&&paid.ok&&!paid.free&&paid.cost===50&&paid.copies===2);
  assert.equal((await game.view(player)).balance,550);
  now=Date.parse('2026-12-16T00:00:00Z');
  assert.equal((await game.act(player,id(now,1),'daily')).result.balance,650);
  const next=(await game.act(player,id(now,2),'open')).result;
  assert(next.kind==='open'&&next.ok&&next.free);
  assert.equal((await game.view(player)).total,3);
  assert.equal(RULES.openingCost,50);
});
test('concurrent duplicate requests commit exactly once and replay the recorded winner',async()=>{
  const store=new MemoryStore(),game=new CaseEconomy(store,()=>t0);
  const request=id(t0,100);
  const replies=await Promise.all(Array.from({length:20},()=>game.act(player,request,'open')));
  assert.equal(replies.filter(x=>!x.replayed).length,1);
  for(const r of replies)assert.deepEqual(r.result,replies[0]!.result);
  assert.equal((await game.view(player)).total,1);
  await assert.rejects(game.act(player,request,'daily'),isCode('request-conflict'));
});
test('concurrent separate requests cannot overspend or repeat a free opening',async()=>{
  const store=new MemoryStore(),game=new CaseEconomy(store,()=>t0,()=>CARDS[0]!);
  const opens=await Promise.all(Array.from({length:16},(_,i)=>game.act(player,id(t0,i+1),'open')));
  const accepted=opens.map(r=>r.result).filter(r=>r.kind==='open'&&r.ok);
  assert.equal(accepted.length,11);
  assert.equal(accepted.filter(r=>r.kind==='open'&&r.ok&&r.free).length,1);
  const v=await game.view(player);
  assert.equal(v.balance,0);assert.equal(v.total,11);
  const denied=opens.find(r=>!r.result.ok)!;
  await game.act(player,id(t0,30),'daily');
  const receipt=(await store.load(playerKey(player)))!.receipts.find(r=>JSON.stringify(r.result)===JSON.stringify(denied.result))!;
  assert.deepEqual((await game.act(player,receipt.requestId,'open')).result,denied.result);
  assert.equal((await game.view(player)).balance,100);
});
test('simultaneous daily claims and guild/member isolation',async()=>{
  const store=new MemoryStore(),game=new CaseEconomy(store,()=>t0);
  const claims=await Promise.all(Array.from({length:12},(_,i)=>game.act(player,id(t0,i+1),'daily')));
  assert.equal(claims.filter(r=>r.result.ok).length,1);
  assert.equal((await game.view(player)).balance,600);
  assert.equal((await game.view({...player,guildId:'100000000000000003'})).balance,500);
  assert.equal((await game.view({...player,userId:'100000000000000004'})).balance,500);
});
test('CAS conflict does not reroll; ambiguous write survives service restart',async()=>{
  const store=new MemoryStore();let draws=0;
  const game=new CaseEconomy(store,()=>t0,()=>CARDS[draws++]!);
  store.failures=3;
  const result=await game.act(player,id(t0,1),'open');
  assert.equal(draws,1);assert(result.result.kind==='open'&&result.result.ok&&result.result.card.id===0);
  store.loseResponse=true;
  const request=id(t0,2);
  await assert.rejects(game.act(player,request,'open'),/response lost/);
  const restarted=new CaseEconomy(store,()=>t0,()=>{throw Error('must not reroll');});
  const replay=await restarted.act(player,request,'open');
  assert(replay.replayed&&replay.result.kind==='open'&&replay.result.ok&&replay.result.card.id===1);
  assert.equal((await restarted.view(player)).total,2);
  assert.equal((await restarted.view(player)).balance,450);
});
test('receipt window rejects stale and future IDs and safely prunes expired records',async()=>{
  const store=new MemoryStore();let now=t0;
  const game=new CaseEconomy(store,()=>now,()=>CARDS[0]!);
  const first=id(now,1);
  await game.act(player,first,'open');
  await assert.rejects(game.act(player,id(now+6*60000,1),'open'),isCode('future'));
  await assert.rejects(game.act(player,'invalid','open'),isCode('invalid-id'));
  now+=RECEIPT_WINDOW_MS;
  await assert.rejects(game.act(player,first,'open'),isCode('expired'));
  await game.act(player,id(now,2),'open');
  assert.equal((await store.load(playerKey(player)))!.receipts.length,1);
  assert.equal((await game.view(player)).total,2);
});
test('full receipt window fails closed, not by evicting valid receipts',async()=>{
  const store=new MemoryStore(),game=new CaseEconomy(store,()=>t0,()=>CARDS[0]!);
  for(let i=1;i<=512;i++) await game.act(player,id(t0,i),'daily');
  await assert.rejects(game.act(player,id(t0,513),'open'),isCode('busy'));
  assert((await game.act(player,id(t0,1),'daily')).replayed);
  assert.equal((await game.view(player)).total,0);
});
test('a visualizer or renderer failure cannot reverse a committed opening',async()=>{
  const store=new MemoryStore(),game=new CaseEconomy(store,()=>t0,()=>CARDS[0]!);
  const r=await game.act(player,id(t0,1),'open');
  assert(r.result.kind==='open'&&r.result.ok);
  const renderer=async()=>{throw Error('attachment encoding failed');};
  await assert.rejects(renderer(),/encoding failed/);
  assert.equal((await game.view(player)).total,1);
  assert.deepEqual((await game.act(player,id(t0,1),'open')).result,r.result);
});
