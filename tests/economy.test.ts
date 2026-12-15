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

test('exactly ten individual openings on registration day and each daily allowance',async()=>{
  let now=t0;
  const store=new MemoryStore(),game=new CaseEconomy(store,()=>now,()=>CARDS[0]!);
  assert.deepEqual(await game.view(player),{balance:500,dailyAvailable:false,affordableOpenings:10,distinct:0,total:0,copies:{}});
  assert.deepEqual((await game.act(player,id(now,1),'daily')).result,{kind:'daily',ok:false,reason:'already-claimed',balance:500});
  for(let i=0;i<10;i++){
    const r=(await game.act(player,id(now,i+2),'open')).result;
    assert(r.kind==='open'&&r.ok&&r.cost===50&&r.copies===i+1&&r.balance===450-i*50);
  }
  assert.deepEqual((await game.act(player,id(now,12),'open')).result,{kind:'open',ok:false,reason:'insufficient-tokens',balance:0});
  now=Date.parse('2026-12-16T00:00:00Z');
  assert.equal((await game.view(player)).dailyAvailable,true);
  assert.deepEqual((await game.act(player,id(now,1),'daily')).result,{kind:'daily',ok:true,granted:500,balance:500});
  assert.equal((await game.view(player)).affordableOpenings,10);
  assert.equal((await game.act(player,id(now,2),'daily')).result.ok,false);
  assert.equal((await game.view(player)).total,10);
  assert.equal(RULES.openingCost,50);
});
test('unspent tokens roll over, but missed daily claims do not accumulate',async()=>{
  let now=t0;
  const game=new CaseEconomy(new MemoryStore(),()=>now,()=>CARDS[0]!);
  await game.view(player);
  await game.act(player,id(now,1),'open');
  now+=3*RECEIPT_WINDOW_MS;
  const r=(await game.act(player,id(now,1),'daily')).result;
  assert(r.kind==='daily'&&r.ok&&r.granted===500&&r.balance===950);
  assert.equal((await game.view(player)).affordableOpenings,19);
});
test('first action may be a daily claim or opening, never an extra registration bonus',async()=>{
  const game=new CaseEconomy(new MemoryStore(),()=>t0,()=>CARDS[0]!);
  assert.deepEqual((await game.act(player,id(t0,1),'daily')).result,{kind:'daily',ok:false,reason:'already-claimed',balance:500});
  const p={...player,userId:'100000000000000005'};
  const r=(await game.act(p,id(t0,2),'open')).result;
  assert(r.kind==='open'&&r.ok&&r.balance===450);
  assert.equal((await game.act(p,id(t0,3),'daily')).result.ok,false);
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
test('concurrent separate requests cannot overspend',async()=>{
  const store=new MemoryStore();let now=t0;
  const game=new CaseEconomy(store,()=>now,()=>CARDS[0]!);
  const opens=await Promise.all(Array.from({length:16},(_,i)=>game.act(player,id(t0,i+1),'open')));
  const accepted=opens.map(r=>r.result).filter(r=>r.kind==='open'&&r.ok);
  assert.equal(accepted.length,10);
  assert(accepted.every(r=>r.kind==='open'&&r.ok&&r.cost===50));
  const v=await game.view(player);
  assert.equal(v.balance,0);assert.equal(v.total,10);
  const denied=opens.find(r=>!r.result.ok)!;
  now+=60*60*1000*13;
  await game.act(player,id(now,30),'daily');
  const receipt=(await store.load(playerKey(player)))!.receipts.find(r=>JSON.stringify(r.result)===JSON.stringify(denied.result))!;
  assert.deepEqual((await game.act(player,receipt.requestId,'open')).result,denied.result);
  assert.equal((await game.view(player)).balance,500);
});
test('simultaneous daily claims and guild/member isolation',async()=>{
  const store=new MemoryStore();let now=t0;
  const game=new CaseEconomy(store,()=>now);
  await game.view(player);now+=RECEIPT_WINDOW_MS;
  const claims=await Promise.all(Array.from({length:12},(_,i)=>game.act(player,id(now,i+1),'daily')));
  assert.equal(claims.filter(r=>r.result.ok).length,1);
  assert.equal((await game.view(player)).balance,1000);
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
  assert.equal((await restarted.view(player)).balance,400);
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

test('configured economy defaults, costs and grants preserve stored receipts across a config change',async()=>{
  const store=new MemoryStore();let now=t0;
  const game=new CaseEconomy(store,()=>now,()=>CARDS[0]!,{startingBalance:120,dailyAllowance:60,openingCost:30});
  assert.equal((await game.view(player)).affordableOpenings,4);
  const request=id(now,1);const original=await game.act(player,request,'open');
  assert(original.result.kind==='open'&&original.result.ok&&original.result.cost===30&&original.result.balance===90);
  const changed=new CaseEconomy(store,()=>now,()=>CARDS[0]!,{startingBalance:999,dailyAllowance:80,openingCost:40});
  assert.deepEqual((await changed.act(player,request,'open')).result,original.result);
  assert.equal((await changed.view(player)).affordableOpenings,2);
  now+=RECEIPT_WINDOW_MS;
  const grant=(await changed.act(player,id(now,2),'daily')).result;
  assert(grant.kind==='daily'&&grant.ok&&grant.granted===80&&grant.balance===170);
  assert.throws(()=>new CaseEconomy(store,Date.now,undefined,{openingCost:0}));
});
