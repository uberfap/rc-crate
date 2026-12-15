// SPDX-License-Identifier: AGPL-3.0-only
// Produce an actual Alfred-style opening attachment without making a game draw.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CARDS, DEFAULT_WHEEL } from '../src/alfred/engine.ts';
import { renderSpin } from '../src/alfred/spin-animation.ts';

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help')) {
  console.log('Usage: npm run preview:alfred -- MDPV\n       npm run preview:alfred -- --all-tiers\nOutputs go to dist/alfred-previews/. No inventory is changed.');
  process.exit(args.length === 0 ? 1 : 0);
}
const query=args.join(' ');
const cards=query==='--all-tiers'
  ? DEFAULT_WHEEL.map(t=>t.outcomes[0]!)
  : CARDS.filter(c=>c.name.toLowerCase()===query.toLowerCase());
if(!cards.length) throw new Error('No card with that exact name: '+query);
const output='dist/alfred-previews';
await mkdir(output,{recursive:true});
for(const card of cards){
  const start=performance.now();
  const result=await renderSpin(DEFAULT_WHEEL,card);
  const stem=`${card.tier}-${card.id}`;
  const opening=stem+'-opening.webp';
  const reveal=stem+'-result.'+result.result.name.split('.').at(-1);
  await writeFile(join(output,opening),result.animation);
  await writeFile(join(output,reveal),result.result.data);
  const summary={card,opening,reveal,durationMs:result.durationMs,
    animationBytes:result.animation.length,renderMs:Math.round(performance.now()-start)};
  await writeFile(join(output,stem+'.json'),JSON.stringify(summary,null,2)+'\n');
  console.log(card.name,summary,join(output,opening));
}
