import type { Category } from './catalog-types';
// Everything about the homepage slider lives here. To swap an image, replace the file and keep the slot.
// Positions are the item's centre in % of the stage. Widths are % of the stage width. d = desktop, m = phone.
type Slot = { x: number; y: number; w: number };
export type Piece = { src: string; ratio: number; d: Slot; m: Slot; blur?: number; tilt?: number };
export type Slide = { category: Category; word: string; /** Letters before the opening where the main item stands */ gap?: number; size: { d: number; m: number }; bg: string; ink: string; blurb: string; cta: string; main: Piece; pieces: Piece[] };
const S = '/standins/';
export const SLIDES: Slide[] = [
  {
    category: 'Shafts', word: 'SHAFTS', size: { d: 32, m: 35 }, bg: '#171514', ink: '#FFF7EA',
    blurb: 'Steel and graphite for woods, hybrids, irons and wedges.', cta: 'Shop shafts',
    main: { src: S + 'shaft.webp', ratio: 381 / 1718, d: { x: 50, y: 50, w: 10.4 }, m: { x: 50, y: 40, w: 20 } },
    pieces: [
      { src: S + 'shaft-tip.webp', ratio: 1120 / 1461, d: { x: 16, y: 27, w: 12.5 }, m: { x: 15, y: 16, w: 24 } },
      { src: S + 'shaft-graphite.webp', ratio: 1125 / 1345, d: { x: 77, y: 67.5, w: 14 }, m: { x: 82, y: 60, w: 26 } },
      { src: S + 'shaft-cutoff.webp', ratio: 1023 / 1062, d: { x: 90, y: 20, w: 9 }, m: { x: 86, y: 14, w: 17 }, blur: 2 },
    ],
  },
  {
    category: 'Grips', word: 'GRIPS', gap: 2, size: { d: 36, m: 42 }, bg: '#FFC5CC', ink: '#171514',
    blurb: 'Standard, midsize, jumbo and putter grips.', cta: 'Shop grips',
    main: { src: S + 'grip.webp', ratio: 434 / 1686, d: { x: 48.5, y: 50, w: 11.5 }, m: { x: 49, y: 40, w: 23 } },
    pieces: [
      { src: S + 'grip-tape.webp', ratio: 1037 / 1032, d: { x: 15, y: 25, w: 11.5 }, m: { x: 16, y: 15, w: 22 } },
      { src: S + 'grip-second.webp', ratio: 924 / 1087, d: { x: 85, y: 62, w: 15 }, m: { x: 82, y: 59, w: 29 } },
      { src: S + 'grip-cap.webp', ratio: 984 / 1027, d: { x: 89, y: 19, w: 8 }, m: { x: 86, y: 14, w: 16 }, blur: 2 },
    ],
  },
  {
    category: 'Ferrules', word: 'FERRULES', gap: 4, size: { d: 24, m: 24.5 }, bg: '#FFF7EA', ink: '#171514',
    blurb: 'Plain black, color rings and custom looks. The small part people notice.', cta: 'Shop ferrules',
    main: { src: S + 'ferrule.webp', ratio: 816 / 1476, d: { x: 48.6, y: 49, w: 14 }, m: { x: 48.6, y: 40, w: 24 } },
    pieces: [
      { src: S + 'ferrule-brass.webp', ratio: 1011 / 1144, d: { x: 17, y: 25, w: 12 }, m: { x: 17, y: 16, w: 24 } },
      { src: S + 'ferrule-hosel.webp', ratio: 1097 / 1219, d: { x: 80, y: 71, w: 12 }, m: { x: 82, y: 60, w: 24 } },
      { src: S + 'ferrule-ring.webp', ratio: 1112 / 1074, d: { x: 88, y: 19, w: 8.5 }, m: { x: 86, y: 14, w: 17 }, blur: 2 },
    ],
  },
];
