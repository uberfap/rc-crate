// SPDX-License-Identifier: AGPL-3.0-only
// Portrait reference card; separate from Xenorio and Alfred's original reel.
import sharp from 'sharp';
import { CARDS, DEFAULT_WHEEL, type Card } from './engine.ts';
import { renderSpin, type ReelStyle, type RenderedSpin } from './spin-animation.ts';
import { moleculeSvg, type MoleculeArtwork } from './molecule-art.ts';
import { familySymbolSvg } from './family-symbol.ts';
import { RARITY_STYLE } from './rarity-style.ts';
export const REWARD_WIDTH = 420;
export const REWARD_HEIGHT = 600;
const escapeXml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Family accents are independent from game rarity.
type Theme = { ink: string; paper: string };
const THEMES: Record<string, Theme> = {
	Pyros: { ink: '#e7aa7a', paper: '#291c22' },
	Tryptamines: { ink: '#a8d1c7', paper: '#132d35' },
	Nitazenes: { ink: '#cfb9da', paper: '#252334' },
	Cathinones: { ink: '#d9a1a0', paper: '#39272f' },
	Dissociatives: { ink: '#98cddd', paper: '#102d3a' },
	Phenethylamines: { ink: '#ead1a0', paper: '#343127' },
	Lysergamides: { ink: '#d0b1e6', paper: '#2a2344' },
	'Amphetamines & related': { ink: '#c4d9ef', paper: '#172d46' },
	Benzodiazepines: { ink: '#b8cdb5', paper: '#233931' },
	Stimulants: { ink: '#e4ce8d', paper: '#343023' },
	Cannabinoids: { ink: '#b8cf99', paper: '#203b2e' },
	Classics: { ink: '#ddc5a9', paper: '#3a302a' },
};
const fallback: Theme = { ink: '#c3cdd5', paper: '#1e2833' };

/** Family emblems are abstract catalogue identifiers, not chemical structures. */
export function rewardSvg(card: Card, artwork?: MoleculeArtwork): string {
  const color = RARITY_STYLE[card.tier].color;
  const theme = THEMES[card.set] ?? fallback;
  const number = String(card.id + 1).padStart(3, '0');
  const molecule = moleculeSvg(artwork, card.id, card.name, 52, 164, 316, 244, '#f4ede0');
  const emblem = familySymbolSvg(card.set, theme.ink, 104, 182, 212);
  const familyMark = familySymbolSvg(card.set, theme.ink, 36, 34, 30);
  const length = Array.from(new Intl.Segmenter().segment(card.name)).length;
  const nameSize = Math.min(42, Math.floor(340 / (Math.max(1, length) * .74)));
  const familyName = card.set === 'Amphetamines & related' ? 'Amphetamines' : card.set;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${REWARD_WIDTH}" height="${REWARD_HEIGHT}" viewBox="0 0 420 600">
  <defs>
    <linearGradient id="frame" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${color}"/><stop offset=".48" stop-color="#343943"/><stop offset="1" stop-color="${color}"/></linearGradient>
    <radialGradient id="field" cx=".5" cy=".45" r=".75"><stop stop-color="${theme.paper}"/><stop offset="1" stop-color="#11171c"/></radialGradient>
    <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="${theme.ink}" stroke-opacity=".09" stroke-width=".6"/></pattern>
    <clipPath id="window"><rect x="28" y="106" width="364" height="329" rx="5"/></clipPath>
  </defs>
  <rect x="2" y="2" width="416" height="596" rx="23" fill="url(#frame)"/>
  <rect x="8" y="8" width="404" height="584" rx="18" fill="#12171d" stroke="#11161b" stroke-width="2"/>
  <rect x="15" y="15" width="390" height="570" rx="12" fill="none" stroke="${color}" stroke-opacity=".65"/>
  <g font-family="DejaVu Sans, sans-serif">
    ${familyMark}
    <text x="78" y="47" fill="#e9e9e4" font-size="18" font-weight="bold" letter-spacing="2">RC CRATE</text>
    <path d="M30 77H390" stroke="#353c45"/>
    <text x="210" y="93" fill="${theme.ink}" text-anchor="middle" font-size="12" letter-spacing="2">${escapeXml(familyName.toUpperCase())}</text>
    <g clip-path="url(#window)">
      <rect x="28" y="106" width="364" height="329" fill="url(#field)"/>
      <rect x="28" y="106" width="364" height="329" fill="url(#grid)"/>
      <g fill="none" stroke="${theme.ink}" stroke-width="1">
        <circle cx="210" cy="271" r="141" opacity=".23"/>
        <circle cx="210" cy="271" r="130" opacity=".12" stroke-dasharray="2 7"/>
        <path d="M210 120V143M210 399V422M59 271H82M338 271H361" opacity=".45"/>
        <path d="M36 138V114H60M360 114H384V138M36 403V427H60M360 427H384V403" opacity=".7"/>
      </g>
      ${molecule || emblem}
    </g>
    <rect x="28" y="106" width="364" height="329" rx="5" fill="none" stroke="${theme.ink}" stroke-opacity=".55"/>
    <text x="210" y="477" text-anchor="middle" font-family="Georgia, DejaVu Serif, serif" font-weight="bold" font-size="${nameSize}" fill="#f3f0e9">${escapeXml(card.name)}</text>
    <path d="M44 500H376" stroke="${theme.ink}" stroke-opacity=".35"/>
    <text x="210" y="535" text-anchor="middle" font-size="15" font-weight="bold" letter-spacing="3" fill="${color}">${card.tier.toUpperCase()}</text>
    <text x="210" y="562" text-anchor="middle" font-size="11" fill="#9ea8b5">${number} / ${CARDS.length}</text>
  </g>
</svg>`;
}
export async function renderRewardCard(card: Card, artwork?: MoleculeArtwork): Promise<RenderedSpin['result']> {
  return { name: 'card.png', data: await sharp(Buffer.from(rewardSvg(card, artwork))).png().toBuffer() };
}
export async function renderCaseOpening(card: Card, artwork?: MoleculeArtwork, style: ReelStyle = 'molecular'): Promise<RenderedSpin> {
  const spin = await renderSpin(DEFAULT_WHEEL, card, Math.random, artwork, style);
  try { return { ...spin, result: await renderRewardCard(card, artwork) }; }
  catch { return spin; }
}
