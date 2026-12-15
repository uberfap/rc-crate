// SPDX-License-Identifier: AGPL-3.0-only
// Build one self-contained HTML file containing actual upstream-rendered WebP samples.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CARDS, DEFAULT_WHEEL } from '../src/alfred/engine.ts';
import { renderPreview, visualizerPage, type Preview } from '../src/visualizer/page.ts';

const sampleDir=process.argv[2];
const examples=[...DEFAULT_WHEEL.map(t=>t.outcomes[0]!),CARDS.find(c=>c.name==='MDPV')!];
const previews:Preview[]=[];
for(const card of examples){
  // CI already generated and verified these five representative files. Reuse exact bytes.
  if(sampleDir&&card.name!=='MDPV'){
    const stem=join(sampleDir,card.tier);
    const meta=JSON.parse(await readFile(stem+'.json','utf8'));
    if(meta.card.id!==card.id||meta.card.name!==card.name||meta.card.tier!==card.tier)throw Error('CI sample identity mismatch');
    const mime=card.tier==='common'||card.tier==='uncommon'?'image/png':'image/webp';
    const opening=await readFile(stem+'-opening.webp');
    const reveal=await readFile(stem+'-result.'+(mime==='image/png'?'png':'webp'));
    if(opening.length!==meta.animationBytes)throw Error('CI sample size mismatch');
    previews.push({card,durationMs:meta.durationMs,animationBytes:opening.length,renderMs:meta.renderMs,
      opening:opening.toString('base64'),reveal:reveal.toString('base64'),revealMime:mime});
  }else previews.push(await renderPreview(card));
  console.log('Prepared',card.tier,card.name);
}
const output='dist/alfred-visualizer';
await mkdir(output,{recursive:true});
await writeFile(join(output,'index.html'),await visualizerPage({mode:'offline',cards:examples,previews}));
console.log('Open dist/alfred-visualizer/index.html directly in a browser.');
