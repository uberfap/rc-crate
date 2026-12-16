// SPDX-License-Identifier: AGPL-3.0-only
// A loopback-only single-player development harness, not a public game server.
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { LocalPlayerStore } from '../src/local/sqlite-store.ts';
import { CaseEconomy, EconomyError, RULES } from '../src/alfred/economy.ts';
import { PlaySession } from '../src/alfred/play-session.ts';
import { CARDS } from '../src/alfred/engine.ts';
import { renderCaseOpening } from '../src/alfred/reward-card.ts';
import { loadPreviewArtwork } from '../src/visualizer/artwork.ts';
const artwork=await loadPreviewArtwork();
const port=Number(process.env.PORT||4174);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid PORT');
const hosts=new Set(['127.0.0.1:'+port,'localhost:'+port]);
const dir=process.env.RC_LOCAL_DATA||'.rc-local';
await mkdir(dir,{recursive:true});
const store=new LocalPlayerStore(join(dir,'game.sqlite'));
const session=new PlaySession(new CaseEconomy(store),card=>renderCaseOpening(card,artwork),e=>console.error('Render failed',e));
const player={guildId:'100000000000000001',userId:'100000000000000002'};
const template=await readFile(new URL('../src/local/index.html',import.meta.url),'utf8');
const html=template.replace('/* GAME_DATA */',()=>JSON.stringify({cards:CARDS,rules:RULES,odds:session.odds()}).replaceAll('<','\\u003c'));
let busy=false;
const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const json=(code:number,data:unknown)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  const host=req.headers.host||'';
  if(!hosts.has(host)){json(403,{error:'Localhost only'});return;}
  try{
    const url=new URL(req.url||'/','http://'+host);
    if(req.method==='GET'&&url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;}
    if(req.method==='GET'&&url.pathname==='/api/state'){json(200,await session.balance(player));return;}
    if(req.method!=='POST'||url.pathname!=='/api/action'){json(404,{error:'Not found'});return;}
    if(req.headers.origin!=='http://'+host||req.headers['x-rc-local']!=='1'){json(403,{error:'Same-origin requests only'});return;}
    const action=url.searchParams.get('action'),id=url.searchParams.get('id')||'';
    if(action!=='open'&&action!=='daily'){json(400,{error:'Unknown action'});return;}
    if(busy){json(429,{error:'Another action is running; retry the same request'});return;}
    busy=true;
    try{
      if(action==='daily'){json(200,{receipt:await session.daily(player,id),state:await session.balance(player)});return;}
      const r=await session.open(player,id);
      const media=r.media?{opening:r.media.animation.toString('base64'),reveal:r.media.result.data.toString('base64'),
        revealMime:r.media.result.name.endsWith('.png')?'image/png':'image/webp',durationMs:r.media.durationMs}:null;
      json(200,{receipt:r.receipt,presentation:r.presentation,media,state:await session.balance(player)});
    }finally{busy=false;}
  }catch(error){
    if(error instanceof EconomyError){
      json(error.code==='busy'?429:400,{error:error.message,code:error.code});
    }else{
      console.error(error);json(500,{error:'Request outcome uncertain; retry the same request'});
    }
  }
});
server.listen(port,'127.0.0.1',()=>console.log('RC Crate local game: http://127.0.0.1:'+port));
for(const signal of ['SIGINT','SIGTERM'] as const)process.on(signal,()=>server.close(()=>{store.close();process.exit(0)}));
