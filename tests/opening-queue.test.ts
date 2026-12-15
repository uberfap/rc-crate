import test from 'node:test';
import assert from 'node:assert/strict';
import { OpeningQueue } from '../src/alfred/opening-queue.ts';
test('acknowledged requests wait FIFO, release is idempotent',async()=>{
  const queue=new OpeningQueue();
  const a=await queue.acquire();assert(a);
  const order:string[]=[];
  const b=queue.acquire().then(release=>{assert(release);order.push('b');return release});
  const c=queue.acquire().then(release=>{assert(release);order.push('c');return release});
  assert.deepEqual(order,[]);
  a();const rb=await b;assert.deepEqual(order,['b']);
  a();assert.deepEqual(order,['b']);
  rb();const rc=await c;assert.deepEqual(order,['b','c']);rc();
  const next=await queue.acquire();assert(next);next();
});
test('bounded overload and expired queued work never acquire a slot',async()=>{
  const queue=new OpeningQueue();const a=await queue.acquire();assert(a);
  const expired=queue.acquire(1,10);
  assert.equal(await queue.acquire(1,100),undefined);
  assert.equal(await expired,undefined);
  const next=queue.acquire();a();const release=await next;assert(release);release();
});
test('failure of current job releases slot in finally',async()=>{
  const queue=new OpeningQueue();
  const first=await queue.acquire();assert(first);
  const second=queue.acquire();
  try{throw Error('simulated failure')}catch{}finally{first()}
  const release=await second;assert(release);release();
});
