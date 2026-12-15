import test from 'node:test';
import assert from 'node:assert/strict';
import { OpeningGate } from '../src/alfred/opening-gate.ts';
import { CaseEconomy, type Store, type PlayerState } from '../src/alfred/economy.ts';
import { CARDS } from '../src/alfred/engine.ts';
import { PlaySession } from '../src/alfred/play-session.ts';
test('gate rejects duplicate members and third concurrent opener; stale release cannot unlock new work',()=>{
  const gate=new OpeningGate(2);
  const a=gate.acquire('a')!, b=gate.acquire('b')!;
  assert(a&&b);assert.equal(gate.acquire('a'),undefined);assert.equal(gate.acquire('c'),undefined);
  a();const next=gate.acquire('a')!;assert(next);a();assert.equal(gate.acquire('a'),undefined);
  next();b();assert(gate.acquire('c'));
});
test('two independent simultaneous openings settle once; busy player is not debited; errors release gate',async()=>{
  const state=new Map<string,PlayerState>();
  const store:Store={
    async load(key){return structuredClone(state.get(key)??null)},
    async commit(next,version){if((state.get(next._id)?.version??null)!==version)return false;state.set(next._id,structuredClone(next));return true}
  };
  const time=Date.parse('2026-12-15T12:00:00Z');
  const economy=new CaseEconomy(store,()=>time,()=>CARDS[0]!);
  const gate=new OpeningGate(2);
  let unblock!:()=>void;
  const barrier=new Promise<void>(r=>{unblock=r});
  const session=new PlaySession(economy,async()=>{await barrier;throw Error('test renderer failure')});
  const players=['100000000000000002','100000000000000003','100000000000000004'].map(userId=>({guildId:'100000000000000001',userId}));
  async function open(i:number,seq:number){
    const player=players[i]!;
    const release=gate.acquire(player.guildId+':'+player.userId);
    if(!release)return 'busy';
    try{return (await session.open(player,String(((BigInt(time)-1420070400000n)<<22n)|BigInt(seq)))).presentation}
    finally{release()}
  }
  const first=open(0,1),second=open(1,2);
  assert.equal(await open(0,3),'busy');assert.equal(await open(2,4),'busy');
  unblock();
  assert.deepEqual(await Promise.all([first,second]),['text-fallback','text-fallback']);
  assert.equal((await session.balance(players[0]!)).balance,450);
  assert.equal((await session.balance(players[1]!)).balance,450);
  assert.equal((await session.balance(players[2]!)).balance,500);
  assert.equal(await open(2,5),'text-fallback');
  assert.equal((await session.balance(players[2]!)).total,1);
});
