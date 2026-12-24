import 'server-only';
import { existsSync } from 'node:fs';
import path from 'node:path';
// Videos and stills are git-ignored until rights are confirmed, so any of them may be absent.
export const media = (file: string) => existsSync(path.join(process.cwd(), 'public/media', file)) ? `/media/${file}` : null;
export type Episode = { id: string; title: string; length: string; summary: string; src: string | null; poster: string | null; captions?: string; note: string };
export const episodes = (): Episode[] => [
  { id: 'ep-01', title: 'Ep. 01: Titleist GTS', length: '0:48', summary: 'Two boxes on the bench. A GTS2 fairway with a Graphite Design Tour AD DI, and a GTS3 driver with a Ventus Blue. Next up: cut to playing length and measure swing weight.', src: media('ep-01.mp4'), poster: media('ep-01.webp'), captions: '/captions/ep-01.vtt', note: 'Captions included.' },
  { id: 'teaser', title: 'Ep. 01: The short cut', length: '0:18', summary: 'The same two clubs, straight to the good parts.', src: media('gts-teaser.mp4'), poster: media('gts-teaser.webp'), note: 'Music only. No speech.' },
];
