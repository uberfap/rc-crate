// SPDX-License-Identifier: AGPL-3.0-only
// Local development only. Alfred uses the separately tested DocumentPlayerStore.
import { DatabaseSync } from 'node:sqlite';
import type { PlayerState, Store } from '../alfred/economy.ts';

export class LocalPlayerStore implements Store {
  private readonly db: DatabaseSync;
  constructor(path: string) {
    this.db=new DatabaseSync(path);
    this.db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, version INTEGER NOT NULL, state TEXT NOT NULL)');
  }
  async load(id: string): Promise<PlayerState|null> {
    const row=this.db.prepare('SELECT version,state FROM players WHERE id=?').get(id);
    if(!row)return null;
    const value=JSON.parse(String(row.state)) as PlayerState;
    if(value.version!==row.version||value._id!==id)throw Error('Local save version mismatch');
    return value;
  }
  async commit(next: PlayerState, expected: number|null): Promise<boolean>{
    const state=JSON.stringify(next);
    const result=expected===null
      ? this.db.prepare('INSERT INTO players(id,version,state) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING').run(next._id,next.version,state)
      : this.db.prepare('UPDATE players SET version=?,state=? WHERE id=? AND version=?').run(next.version,state,next._id,expected);
    return Number(result.changes)===1;
  }
  close(){this.db.close();}
}
