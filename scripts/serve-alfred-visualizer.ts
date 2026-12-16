// SPDX-License-Identifier: AGPL-3.0-only
// Local-only preview development server. No database or game state.
import { createServer } from 'node:http';
import { CARDS, findCard } from '../src/alfred/engine.ts';
import { renderPreview, visualizerPage } from '../src/visualizer/page.ts';
import { renderRewardCard } from '../src/alfred/reward-card.ts';
import { loadPreviewArtwork } from '../src/visualizer/artwork.ts';
const artwork=await loadPreviewArtwork();
const port=Number(process.env.PORT||4173);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid PORT');
const hosts=new Set(['127.0.0.1:'+port,'localhost:'+port]);
const html=await visualizerPage({mode:'live',cards:CARDS,artworkAvailable:artwork!==undefined,artworkIds:[...(artwork?.keys()??[])]});
let busy=false;
const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const json=(code:number,data:unknown)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))};
  const host=req.headers.host||'';
  if(!hosts.has(host)){json(403,{error:'Localhost only'});return;}
  const url=new URL(req.url||'/','http://'+host);
  if(req.method==='GET'&&url.pathname==='/'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;
  }
  if(req.method!=='POST'||!['/api/preview','/api/card'].includes(url.pathname)){json(404,{error:'Not found'});return;}
  if(req.headers.origin!=='http://'+host||req.headers['x-research-preview']!=='1'){
    json(403,{error:'Same-origin preview requests only'});return;
  }
  const raw=url.searchParams.get('id')||'';
  const card=/^\d{1,6}$/.test(raw)?findCard(Number(raw)):undefined;
  if(!card){json(400,{error:'Unknown card'});return;}
  const style=url.searchParams.get('style')??'original';
  if(style!=='original'&&style!=='molecular'&&style!=='symbols'){json(400,{error:'Unknown preview style'});return;}
  if(style==='molecular'&&!artwork){json(400,{error:'No artwork manifest loaded'});return;}
  if(busy){json(429,{error:'Another preview is rendering; retry shortly'});return;}
  busy=true;
  try{
    const selectedArtwork=style==='original'?undefined:artwork;
    if(url.pathname==='/api/card'){
      const image=await renderRewardCard(card,selectedArtwork);
      json(200,{id:card.id,reveal:image.data.toString('base64')});
    }else json(200,await renderPreview(card,selectedArtwork,style));
  }
  catch(error){console.error('Render failed',error);json(500,{error:'Preview render failed'})}
  finally{busy=false}
});
server.listen(port,'127.0.0.1',()=>console.log('Alfred visualizer: http://127.0.0.1:'+port+' · '+(artwork?.size??0)+' molecular icons'));
