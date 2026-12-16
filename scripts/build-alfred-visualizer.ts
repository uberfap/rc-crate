// SPDX-License-Identifier: AGPL-3.0-only
// Build one self-contained HTML file containing actual upstream-rendered WebP samples.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CARDS, DEFAULT_WHEEL } from '../src/alfred/engine.ts';
import { renderPreview, visualizerPage, type Preview } from '../src/visualizer/page.ts';

import { loadPreviewArtwork } from '../src/visualizer/artwork.ts';
const artwork=await loadPreviewArtwork();
const sampleDir=process.argv[2];
const examples=[...DEFAULT_WHEEL.map(t=>t.outcomes[0]!),CARDS.find(c=>c.name==='MDPV')!];
if(artwork){
  const familySamples=new Map<string,(typeof CARDS)[number]>();
  for(const card of CARDS)if(artwork.has(card.id)&&!familySamples.has(card.set))familySamples.set(card.set,card);
  for(const card of familySamples.values())if(!examples.some(c=>c.id===card.id))examples.push(card);
  const caffeine=CARDS.find(c=>c.name==='Caffeine');
  if(caffeine&&!examples.some(c=>c.id===caffeine.id))examples.push(caffeine);
}
const previews:Preview[]=[];
const molecularPreviews:Preview[]=[];
const symbolPreviews:Preview[]=[];
for(const card of examples){
  // CI already generated and verified these five representative files. Reuse exact bytes.
  if(sampleDir&&DEFAULT_WHEEL.some(t=>t.outcomes[0]?.id===card.id)){
    const stem=join(sampleDir,card.tier);
    const meta=JSON.parse(await readFile(stem+'.json','utf8'));
    if(meta.card.id!==card.id||meta.card.name!==card.name||meta.card.tier!==card.tier)throw Error('CI sample identity mismatch');
    const mime='image/png' as const;
    const opening=await readFile(stem+'-opening.webp');
    const reveal=await readFile(stem+'-result.png');
    if(opening.length!==meta.animationBytes)throw Error('CI sample size mismatch');
    previews.push({card,durationMs:meta.durationMs,animationBytes:opening.length,renderMs:meta.renderMs,
      opening:opening.toString('base64'),reveal:reveal.toString('base64'),revealMime:mime});
  }else previews.push(await renderPreview(card));
  if(artwork?.has(card.id))molecularPreviews.push(await renderPreview(card,artwork,'molecular'));
  symbolPreviews.push(await renderPreview(card,artwork,'symbols'));
  console.log('Prepared',card.tier,card.name);
}
const output=process.env.RC_VISUALIZER_OUTPUT??'dist/alfred-visualizer';
await mkdir(output,{recursive:true});
await writeFile(join(output,'index.html'),await visualizerPage({mode:'offline',cards:examples,previews,molecularPreviews,symbolPreviews,artworkAvailable:artwork!==undefined,artworkIds:examples.filter(c=>artwork?.has(c.id)).map(c=>c.id)}));
console.log('Open '+join(output,'index.html')+' directly in a browser.');
