// SPDX-License-Identifier: AGPL-3.0-only
// Local developer tooling only. Production Discord commands do not load this.
import { readFile, stat } from 'node:fs/promises';
import { parseMoleculeArtwork, type MoleculeArtwork } from '../alfred/molecule-art.ts';
import { CARDS } from '../alfred/engine.ts';

export async function loadPreviewArtwork(path = process.env.RC_MOLECULE_ARTWORK): Promise<MoleculeArtwork | undefined> {
  if (!path) return undefined;
  const info = await stat(path);
  if (!info.isFile() || info.size > 24 * 1024 * 1024) throw Error('Invalid artwork manifest file');
  const artwork = parseMoleculeArtwork(JSON.parse(await readFile(path, 'utf8')));
  for (const [id, icon] of artwork) {
    if (CARDS.find(c => c.id === id)?.name !== icon.name) throw Error('Artwork card identity mismatch: ' + id);
  }
  return artwork;
}
