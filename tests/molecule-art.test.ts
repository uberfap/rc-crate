import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { CARDS, DEFAULT_WHEEL } from '../src/alfred/engine.ts';
import { moleculeSvg, parseMoleculeArtwork } from '../src/alfred/molecule-art.ts';
import { renderRewardCard, rewardSvg } from '../src/alfred/reward-card.ts';
import { renderSpin } from '../src/alfred/spin-animation.ts';

const card = CARDS.find(c => c.tier === 'common')!;
const manifest = {schema: 1, icons: [{id: card.id, name: card.name, paths: [
  {d: 'M 30,80 L 120,30 L 210,80', filled: false, strokeWidth: 3}
]}]};
test('coordinate-only SVG and exact card lookup', () => {
  const art = parseMoleculeArtwork(manifest);
  assert(moleculeSvg(art, card.id, card.name, 0, 0, 120, 80, '#ffffff').includes('viewBox="0 0 240 160"'));
  assert.equal(moleculeSvg(art, card.id, 'Other', 0, 0, 120, 80, '#ffffff'), '');
  assert.equal(moleculeSvg(art, card.id, card.name, 0, 0, 120, 80, 'url(http://example.com)'), '');
});
test('reject SVG injection and duplicate ids', () => {
  assert.throws(() => parseMoleculeArtwork({schema: 1, icons: [{...manifest.icons[0], paths: [
    {d: 'M 0 0" onload="alert(1)', filled: false, strokeWidth: 3}
  ]}]}));
  assert.throws(() => parseMoleculeArtwork({schema: 1, icons: [manifest.icons[0], manifest.icons[0]]}));
});
test('missing artwork retains the original catalogue SVG', () => {
  assert.equal(rewardSvg(card), rewardSvg(card, new Map()));
});
test('optional artwork renders within reveal and preserves spin timing', {timeout: 180000}, async () => {
  const art = parseMoleculeArtwork(manifest);
  assert(rewardSvg(card, art).includes('viewBox="0 0 240 160"'));
  assert.notEqual(rewardSvg(card, art), rewardSvg(card));
  const result = await renderRewardCard(card, art);
  const meta = await sharp(result.data).metadata();
  assert.equal(meta.width, 640);
  assert.equal(meta.height, 190);
  const spin = await renderSpin(DEFAULT_WHEEL, card, () => 0.5, art);
  assert.equal(spin.durationMs, 5000);
  assert.equal((await sharp(spin.animation, {animated:true}).metadata()).pageHeight, 190);
});
