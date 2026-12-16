// SPDX-License-Identifier: AGPL-3.0-only
// Review all generated artwork with the real renderer, without awarding any cards.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { CARDS } from '../src/alfred/engine.ts';
import { parseMoleculeArtwork } from '../src/alfred/molecule-art.ts';
import { renderRewardCard, REWARD_WIDTH, REWARD_HEIGHT } from '../src/alfred/reward-card.ts';

const manifest = process.argv[2] ?? 'molecule-artwork.json';
const output = process.argv[3] ?? 'dist/molecular-catalogue';
const artwork = parseMoleculeArtwork(JSON.parse(await readFile(manifest, 'utf8')));
await mkdir(output, { recursive: true });

const start = performance.now();
const samples = new Map<string, { id: number; name: string; data: Buffer }>();
let rendered = 0;
let fallback = 0;
let largestBytes = 0;
for (const card of CARDS) {
  const icon = artwork.get(card.id);
  if (icon) assert.equal(icon.name, card.name);
  const image = await renderRewardCard(card, artwork);
  const meta = await sharp(image.data).metadata();
  assert.equal(meta.format, 'png');
  assert.equal(meta.width, REWARD_WIDTH);
  assert.equal(meta.height, REWARD_HEIGHT);
  largestBytes = Math.max(largestBytes, image.data.length);
  if (icon) {
    rendered++;
    if (!samples.has(card.set)) samples.set(card.set, { id: card.id, name: card.name, data: image.data });
  } else {
    fallback++;
  }
}
assert.equal(rendered, artwork.size);
assert.equal(rendered + fallback, CARDS.length);

const sheet = [...samples.values()];
assert(sheet.length > 0);
const columns = 4;
const gap = 16;
const width = columns * REWARD_WIDTH + (columns + 1) * gap;
const height = Math.ceil(sheet.length / columns) * (REWARD_HEIGHT + gap) + gap;
await sharp({ create: { width, height, channels: 3, background: '#101318' } })
  .composite(sheet.map((sample, index) => ({
    input: sample.data,
    left: gap + (index % columns) * (REWARD_WIDTH + gap),
    top: gap + Math.floor(index / columns) * (REWARD_HEIGHT + gap),
  })))
  .png()
  .toFile(join(output, 'family-preview.png'));

const report = { catalogueCards: CARDS.length, artworkRendered: rendered, textFallbacks: fallback,
  sampledFamilies: samples.size, largestRevealBytes: largestBytes,
  elapsedMs: Math.round(performance.now() - start),
  samples: [...samples].map(([family, { id, name }]) => ({ family, id, name })) };
await writeFile(join(output, 'render-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
