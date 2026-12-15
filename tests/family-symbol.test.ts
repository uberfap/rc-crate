import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { CARDS, DEFAULT_WHEEL } from '../src/alfred/engine.ts';
import { familySymbolSvg } from '../src/alfred/family-symbol.ts';
import { renderSpin } from '../src/alfred/spin-animation.ts';

test('distinct static symbols for every catalogue family', async () => {
  const families = [...new Set(CARDS.map(c=>c.set))];
  assert.equal(families.length,12);
  const icons = families.map(f=>familySymbolSvg(f,'#d0d5df'));
  assert(icons.every(Boolean));
  assert.equal(new Set(icons).size,12);
  assert.equal(familySymbolSvg('unknown','#d0d5df'),'');
  assert.equal(familySymbolSvg(families[0]!,'bad'),'');
  for(const icon of icons) {
    const png=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="140">'+icon+'</svg>')).png().toBuffer();
    assert(png.length>100);
  }
});
test('symbol mode renders without any molecule manifest and preserves timing', {timeout:180000}, async()=>{
  const card=CARDS.find(c=>c.tier==='common')!;
  const original=await renderSpin(DEFAULT_WHEEL,card,()=>0.5,undefined,'original');
  const symbols=await renderSpin(DEFAULT_WHEEL,card,()=>0.5,undefined,'symbols');
  assert.equal(symbols.durationMs,original.durationMs);
  assert.notDeepEqual(symbols.animation,original.animation);
  assert.equal((await sharp(symbols.animation,{animated:true}).metadata()).pageHeight,190);
});
