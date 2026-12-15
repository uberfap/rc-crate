// Adapted from Alfred's tests/unit/chastity-spin-animation.test.ts (AGPL-3.0-or-later).
// Upstream commit e3c2cb3126818e5295705ba2288be0bb73f77acb.
import sharp from 'sharp';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CARDS, DEFAULT_WHEEL, drawCase, findCard, TIERS } from '../src/alfred/engine.ts';
import { renderSpin, SPIN_SECONDS } from '../src/alfred/spin-animation.ts';

import { renderRewardCard, rewardSvg } from '../src/alfred/reward-card.ts';
import { CARD_FACE, familyColor, TIER_COLORS } from '../src/alfred/card-style.ts';

test('shared family accents cover all twelve catalog sets and remain deterministic', ()=>{
  const examples = [...new Map(CARDS.map(card=>[card.set,card])).values()];
  assert.equal(examples.length,12);
  for(const card of examples)assert.equal(rewardSvg(card),rewardSvg(card));
  assert.equal(new Set(examples.map(card=>familyColor(card.set))).size,12);
  for(const card of examples)assert(rewardSvg(card).includes(familyColor(card.set)));
});
test('dedicated reward artwork covers every card and renders all tiers', async()=>{
  for(const card of CARDS){
    const svg=rewardSvg(card);
    assert(svg.includes('NO. '+String(card.id+1).padStart(3,'0')+' / 464'));
    assert(svg.includes(card.tier.toUpperCase()));
    assert(svg.includes(String(CARDS.filter(c=>c.set===card.set).length)+' cards'));
    assert(svg.includes(CARD_FACE));
    assert(svg.includes(TIER_COLORS[card.tier]));
    assert(!svg.includes('rx=') && !svg.includes('FAMILY ART') && !svg.includes('SET PROFILE'));
  }
  for(const tier of DEFAULT_WHEEL){
    const result=await renderRewardCard(tier.outcomes[0]!);
    const meta=await sharp(result.data).metadata();
    assert.equal(result.name,'card.png');assert.equal(meta.format,'png');
    assert.equal(meta.width,640);assert.equal(meta.height,190);
    assert(result.data.length<1024*1024);
  }
});
function playtime(delay: number[]) { return delay.slice(0,-1).reduce((sum,ms)=>sum+ms,0); }
test('server catalog and exact draw parity', ()=>{
  assert.equal(CARDS.length,464);
  assert.deepEqual(DEFAULT_WHEEL.map(t=>t.outcomes.length),[104,127,150,70,13]);
  const counts=TIERS.map(()=>0);
  for(let i=0;i<10000;i++){const vals=[i,0];counts[TIERS.indexOf(drawCase(()=>vals.shift()!).tier)]++;}
  assert.deepEqual(counts,[4500,2800,1900,700,100]);
  for(const c of CARDS) assert.equal(findCard(c.id),c);
  for(const tier of DEFAULT_WHEEL) for(const [i,c] of tier.outcomes.entries()){
    const first=DEFAULT_WHEEL.slice(0,TIERS.indexOf(tier.tier)).reduce((a,b)=>a+b.weight,0);
    const vals=[first,i];assert.equal(drawCase(()=>vals.shift()!),c);
  }
  for(let i=0;i<50;i++) assert(CARDS.includes(drawCase()));
});
test('upstream animation timings and WebP/PNG output for all five tiers', {timeout:180000}, async()=>{
  for(const tier of DEFAULT_WHEEL){
    const roll=tier.outcomes[0]!;
    const start=performance.now();
    const spin=await renderSpin(DEFAULT_WHEEL,roll,()=>0.5);
    const meta=await sharp(spin.animation,{animated:true}).metadata();
    assert.equal(meta.format,'webp');assert.equal(meta.width,640);assert.equal(meta.pageHeight,190);assert.equal(meta.loop,1);
    assert.equal(meta.delay?.at(-1),60000);assert.equal(playtime(meta.delay!),spin.durationMs);
    const celebration=tier.tier==='legendary'?1500:tier.tier==='rare'||tier.tier==='epic'?1000:0;
    assert(Math.abs(spin.durationMs-(SPIN_SECONDS*1000+celebration))<=40);
    const result=await sharp(spin.result.data,{animated:true}).metadata();
    if(celebration){
      assert.equal(spin.result.name,'spin.webp');assert.equal(result.format,'webp');assert.equal(result.loop,0);
      assert.equal(result.delay?.reduce((a,b)=>a+b,0),3000);
    }else{
      assert.equal(spin.result.name,'spin.png');assert.equal(result.width,640);assert.equal(result.height,190);
    }
    assert(spin.animation.length<8*1024*1024,'conservative attachment size budget');
    const renderMs=Math.round(performance.now()-start);
    console.log(tier.tier,roll.name,spin.durationMs+'ms',spin.animation.length+' bytes',renderMs+'ms render');
    const output=process.env.RC_RENDER_ARTIFACTS;
    if(output){
      await mkdir(output,{recursive:true});
      await writeFile(join(output,tier.tier+'-opening.webp'),spin.animation);
      await writeFile(join(output,tier.tier+'-result.png'),(await renderRewardCard(roll)).data);
      await writeFile(join(output,tier.tier+'.json'),JSON.stringify({
        card:roll,durationMs:spin.durationMs,animationBytes:spin.animation.length,renderMs,
      },null,2)+'\n');
    }
  }
});
test('renderer rejects wrong winner ID or tier',async()=>{
  const c=CARDS[0]!;
  await assert.rejects(renderSpin(DEFAULT_WHEEL,{...c,id:-1}),/no .* outcome named/);
  const wrongTier=c.tier==='legendary'?'common':'legendary';
  await assert.rejects(renderSpin(DEFAULT_WHEEL,{...c,tier:wrongTier}),/no .* outcome named/);
});
