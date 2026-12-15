import test from 'node:test';
import assert from 'node:assert/strict';
import { MongoClient } from 'mongodb';
import { CaseEconomy } from '../src/alfred/economy.ts';
import { DocumentPlayerStore, COLLECTION } from '../src/alfred/economy-repository.ts';
import { CARDS } from '../src/alfred/engine.ts';
const url=process.env.RC_TEST_DATABASE_URL;
if(!url)throw Error('RC_TEST_DATABASE_URL must point to a dedicated test database server');
let now=Date.parse('2026-12-15T12:00:00Z');
const id=(n:number)=>String(((BigInt(now)-1420070400000n)<<22n)|BigInt(n));
const player={guildId:'100000000000000001',userId:'100000000000000002'};
test('real DocumentDB: concurrent awards, duplicate interaction, process reconnect, separate player', {timeout:120000},async()=>{
  const client=new MongoClient(url,{serverSelectionTimeoutMS:10000});
  const dbName='research_case_ci_'+process.pid+'_'+Date.now();
  try{
    await client.connect();
    const db=client.db(dbName);
    // Create collection explicitly to avoid namespace creation races.
    await db.createCollection(COLLECTION);
    const game=new CaseEconomy(new DocumentPlayerStore(db),()=>now,()=>CARDS[0]!);
    const same=await Promise.all(Array.from({length:8},()=>game.act(player,id(1),'open')));
    assert.equal(same.filter(r=>!r.replayed).length,1);
    const originalRequest=id(1);
    now+=13*60*60*1000;
    const claims=await Promise.all(Array.from({length:6},(_,i)=>game.act(player,id(i+2),'daily')));
    assert.equal(claims.filter(r=>r.result.ok).length,1);
    const opens=await Promise.all(Array.from({length:21},(_,i)=>game.act(player,id(i+20),'open')));
    assert.equal(opens.filter(r=>r.result.ok).length,19);
    const v=await game.view(player);
    assert.equal(v.balance,0);assert.equal(v.total,20);assert.equal(v.distinct,1);
    await client.close();
    const restarted=new MongoClient(url,{serverSelectionTimeoutMS:10000});
    try{
      await restarted.connect();
      const again=new CaseEconomy(new DocumentPlayerStore(restarted.db(dbName)),()=>now,()=>{throw Error('no reroll');});
      assert.deepEqual(await again.view(player),v);
      const replay=await again.act(player,originalRequest,'open');assert(replay.replayed);assert.deepEqual(replay.result,same[0]!.result);
      assert.equal((await again.view({...player,userId:'100000000000000003'})).balance,500);
      await restarted.db(dbName).dropDatabase();
    }finally{await restarted.close();}
  }finally{await client.close();}
});
