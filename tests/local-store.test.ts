import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LocalPlayerStore } from '../src/local/sqlite-store.ts';
import { CaseEconomy } from '../src/alfred/economy.ts';
import { CARDS } from '../src/alfred/engine.ts';
test('SQLite persists a committed award and rejects duplicate debits after reopening',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'rc-crate-'));
 const path=join(dir,'test.sqlite'),now=Date.parse('2026-12-15T12:00:00Z');
 const id=String((BigInt(now)-1420070400000n)<<22n);
 const player={guildId:'100000000000000001',userId:'100000000000000002'};
 try{
   const store=new LocalPlayerStore(path);
   const game=new CaseEconomy(store,()=>now,()=>CARDS[0]!);
   const first=await game.act(player,id,'open');
   assert.equal(first.result.balance,450);
   store.close();
   const restarted=new LocalPlayerStore(path);
   try{
     const again=new CaseEconomy(restarted,()=>now,()=>{throw Error('No reroll');});
     const replay=await again.act(player,id,'open');
     assert(replay.replayed);assert.deepEqual(replay.result,first.result);
     assert.equal((await again.view(player)).total,1);
   }finally{restarted.close();}
 }finally{await rm(dir,{recursive:true,force:true});}
});
