// SPDX-License-Identifier: AGPL-3.0-only
// Optional offline-generated reference artwork, independent of game outcomes.
export interface MoleculePath {
  readonly d: string;
  readonly filled: boolean;
  readonly strokeWidth: number;
}
export interface MoleculeIcon {
  readonly id: number;
  readonly name: string;
  readonly paths: readonly MoleculePath[];
}
export type MoleculeArtwork = ReadonlyMap<number, MoleculeIcon>;
const PATH_DATA = /^[MmLlHhVvCcSsQqTtAaZz0-9.,+\-\s]+$/;
const MAX_PATHS = 600;
const MAX_PATH_LENGTH = 24_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Only coordinate data is accepted. No supplied XML, URLs, CSS, or scripts. */
export function parseMoleculeArtwork(value: unknown): MoleculeArtwork {
  if (!isRecord(value) || value.schema !== 1 || !Array.isArray(value.icons) || value.icons.length > 464) {
    throw new Error('Invalid molecule artwork manifest');
  }
  const result = new Map<number, MoleculeIcon>();
  for (const raw of value.icons as unknown[]) {
    if (!isRecord(raw) || typeof raw.id !== 'number' || !Number.isSafeInteger(raw.id) ||
        raw.id < 0 || raw.id >= 464 || typeof raw.name !== 'string' || raw.name.length > 128 ||
        !Array.isArray(raw.paths) || !raw.paths.length || raw.paths.length > MAX_PATHS || result.has(raw.id)) {
      throw new Error('Invalid molecule icon');
    }
    const paths: MoleculePath[] = [];
    for (const p of raw.paths as unknown[]) {
      if (!isRecord(p) || typeof p.d !== 'string' || !p.d.length || p.d.length > MAX_PATH_LENGTH ||
          !PATH_DATA.test(p.d) || typeof p.filled !== 'boolean' || typeof p.strokeWidth !== 'number' ||
          !Number.isFinite(p.strokeWidth) || p.strokeWidth < 0 || p.strokeWidth > 12 ||
          (!p.filled && p.strokeWidth === 0)) {
        throw new Error('Invalid molecule coordinate path');
      }
      paths.push({ d: p.d, filled: p.filled, strokeWidth: p.strokeWidth });
    }
    result.set(raw.id, { id: raw.id, name: raw.name, paths });
  }
  return result;
}

export function moleculeSvg(artwork: MoleculeArtwork | undefined, id: number, name: string,
  x: number, y: number, width: number, height: number, color: string): string {
  const icon = artwork?.get(id);
  if (!icon || icon.name !== name || !/^#[0-9a-f]{6}$/i.test(color)) return '';
  const paths = icon.paths.map(p =>
    '<path d="' + p.d + '" fill="' + (p.filled ? color : 'none') + '" stroke="' +
    (p.strokeWidth > 0 ? color : 'none') + '" stroke-width="' + p.strokeWidth +
    '" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd"/>').join('');
  return '<svg x="' + x + '" y="' + y + '" width="' + width + '" height="' + height +
    '" viewBox="0 0 240 160" preserveAspectRatio="xMidYMid meet">' + paths + '</svg>';
}
