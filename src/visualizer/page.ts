// SPDX-License-Identifier: AGPL-3.0-only
import { readFile } from 'node:fs/promises';
import { renderCaseOpening } from '../alfred/reward-card.ts';
import type { Card } from '../alfred/engine.ts';
import type { MoleculeArtwork } from '../alfred/molecule-art.ts';

export interface Preview {
  card: Card;
  molecularArtwork?: boolean;
  durationMs: number;
  animationBytes: number;
  renderMs: number;
  opening: string;
  reveal: string;
  revealMime: 'image/png' | 'image/webp';
}
export async function renderPreview(card: Card, artwork?: MoleculeArtwork): Promise<Preview> {
  const started=performance.now();
  const spin=await renderCaseOpening(card, artwork);
  return {card,molecularArtwork: artwork?.get(card.id)?.name === card.name,durationMs:spin.durationMs,animationBytes:spin.animation.length,
    renderMs:Math.round(performance.now()-started),
    opening:spin.animation.toString('base64'),reveal:spin.result.data.toString('base64'),
    revealMime:spin.result.name.endsWith('.png')?'image/png':'image/webp'};
}
export async function visualizerPage(data:{mode:'offline'|'live';cards:readonly Card[];previews?:Preview[];artworkIds?:readonly number[];molecularPreviews?:Preview[];artworkAvailable?:boolean}):Promise<string>{
  const template=await readFile(new URL('./index.html',import.meta.url),'utf8');
  const json=JSON.stringify(data).replaceAll('<','\\u003c');
  if(template.split('/* VISUALIZER_DATA */').length!==2)throw Error('Invalid visualizer template');
  return template.replace('/* VISUALIZER_DATA */',()=>json);
}
