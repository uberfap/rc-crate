// SPDX-License-Identifier: AGPL-3.0-only
// Abstract catalogue identifiers, not chemical structures or pharmacological claims.
const SYMBOLS: Readonly<Record<string, string>> = {
  Pyros: '<path d="M32 5 54 32 32 59 10 32Z M32 16 45 32 32 48 19 32Z"/>',
  Tryptamines: '<path d="M7 32Q32 4 57 32Q32 60 7 32Z"/><circle cx="32" cy="32" r="9"/>',
  Nitazenes: '<path d="M32 6 55 19 55 45 32 58 9 45 9 19Z M32 19V45 M19 26H45 M19 38H45"/>',
  Cathinones: '<path d="M10 15H54L44 32H20Z M20 32 10 49H54L44 32"/>',
  Dissociatives: '<path d="M26 9H9V26 M38 55H55V38 M38 9H55V26 M26 55H9V38 M26 26H38V38H26Z"/>',
  Phenethylamines: '<path d="M32 7 57 32 32 57 7 32Z M7 32H57 M32 7V57"/>',
  Lysergamides: '<circle cx="32" cy="32" r="23"/><path d="M32 9C10 22 10 42 32 55C54 42 54 22 32 9Z M9 32H55"/>',
  'Amphetamines & related': '<path d="M7 45 22 19 32 36 42 19 57 45 M17 45H47"/>',
  Benzodiazepines: '<rect x="10" y="10" width="44" height="44" rx="8"/><path d="M22 22H42V42H22Z"/>',
  Stimulants: '<path d="M7 33H21L28 13 38 51 44 31H57"/>',
  Cannabinoids: '<circle cx="32" cy="17" r="10"/><circle cx="19" cy="40" r="10"/><circle cx="45" cy="40" r="10"/><path d="M27 27 23 31 M37 27 41 31 M29 40H35"/>',
  Classics: '<circle cx="32" cy="32" r="24"/><path d="M32 16 48 32 32 48 16 32Z"/><circle cx="32" cy="32" r="4"/>',
};

export function familySymbolSvg(family: string, color: string, x = 37, y = 35, size = 54): string {
  const shape = SYMBOLS[family];
  if (!shape || !/^#[0-9a-f]{6}$/i.test(color)) return '';
  return '<svg x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" viewBox="0 0 64 64" aria-hidden="true">' +
    '<g fill="none" stroke="' + color + '" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' +
    shape + '</g></svg>';
}
