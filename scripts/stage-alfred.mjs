// SPDX-License-Identifier: AGPL-3.0-only
// Prepare a disposable, pinned Alfred checkout for native validation.
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const pinned='e3c2cb3126818e5295705ba2288be0bb73f77acb';
const root=fileURLToPath(new URL('../',import.meta.url));
if(!process.argv[2])throw Error('Usage: node scripts/stage-alfred.mjs <clean Alfred checkout>');
const target=resolve(process.argv[2]);
const git=(...args)=>execFileSync('git',['-C',target,...args],{encoding:'utf8'}).trim();
if(git('rev-parse','HEAD')!==pinned||git('status','--porcelain'))throw Error('Expected clean Alfred checkout at '+pinned);
function once(s,from,to){if(s.split(from).length!==2)throw Error('Upstream/source layout changed: '+from);return s.replace(from,()=>to);}
const dir=join(target,'src/features/rc-crate');
await mkdir(join(dir,'commands'),{recursive:false}).catch(async e=>{if(e.code!=='ENOENT')throw e;await mkdir(join(dir,'commands'),{recursive:true});});
for(const f of ['economy.ts','economy-repository.ts','play-session.ts','spin-animation.ts','reward-card.ts','molecule-art.ts','family-symbol.ts','collection.ts','opening-queue.ts','rarity-style.ts'])
  await copyFile(join(root,'src/alfred',f),join(dir,f));
let engine=await readFile(join(root,'src/alfred/engine.ts'),'utf8');
engine=once(engine,"'../core/catalog.js'","'./catalog.ts'");
engine=once(engine,'weight: TIER_WEIGHTS[i],','weight: TIER_WEIGHTS[i]!,');
engine=once(engine,'return drawFromBins(bins, pick) as Card;','return drawFromBins<Card>(bins, pick);');
await writeFile(join(dir,'engine.ts'),engine);
let catalog=await readFile(join(root,'src/core/catalog.js'),'utf8');
catalog=once(catalog,'const catalogRows = [','const catalogRows: readonly { readonly id: number; readonly name: string; readonly set: string; readonly rarity: string }[] = [');
catalog=once(catalog,'export function drawFromBins(bins, randomInt) {','export function drawFromBins<T>(bins: readonly (readonly T[])[], randomInt: (max: number) => number): T {');
catalog=once(catalog,'const integer = max =>','const integer = (max: number) =>');
catalog=once(catalog,'r >= TIER_WEIGHTS[t]) r -= TIER_WEIGHTS[t++];','r >= TIER_WEIGHTS[t]!) r -= TIER_WEIGHTS[t++]!;');
catalog=once(catalog,'return bins[t][integer(bins[t].length)];','return bins[t]![integer(bins[t]!.length)]!;');
await writeFile(join(dir,'catalog.ts'),catalog);
await copyFile(join(root,'integrations/alfred/case.ts'),join(dir,'commands/case.ts'));
await copyFile(join(root,'NOTICE.md'),join(dir,'NOTICE.md'));
const configPath=join(target,'src/lib/config.ts');
let config=await readFile(configPath,'utf8');
config=once(config,'\tchastity: ChastitySchema.optional(),','\tchastity: ChastitySchema.optional(),\n\trcCrate: z.strictObject({ channelId: Snowflake.describe(\'Channel where RC Crate can be played\'), startingBalance: z.number().int().min(0).max(1000000).default(500), dailyAllowance: z.number().int().min(0).max(1000000).default(500), openingCost: z.number().int().min(1).max(1000000).default(50), maxQueuedOpenings: z.number().int().min(0).max(64).default(32), queueWaitSeconds: z.number().int().min(1).max(120).default(120) }).optional().describe(\'Free collectible card game. Omit to disable.\'),');
await writeFile(configPath,config);
const example=join(target,'config.example.yaml');
await writeFile(example,(await readFile(example,'utf8'))+'\n# Optional RC Crate feature. Omit to disable.\n#rcCrate:\n#    channelId: \'000000000000000000\'\n#    startingBalance: 500\n#    dailyAllowance: 500\n#    openingCost: 50\n#    maxQueuedOpenings: 32\n#    queueWaitSeconds: 120\n');
console.log('Staged RC Crate in disposable Alfred checkout. Run yarn format, yarn config:schema, yarn check and yarn build.');
