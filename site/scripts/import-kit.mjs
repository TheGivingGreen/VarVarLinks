// Copies the parts of the private project kit the site needs into git-ignored folders.
// Usage: npm run import:kit -- /path/to/VarVarWeb
// Reads the simplified catalog and the videos only. Never touches the private folder.
import { mkdir, writeFile, readFile, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
const run = promisify(execFile);
const kit = process.argv[2];
if (!kit) { console.error('Pass the path to the unzipped VarVarWeb folder.'); process.exit(1); }
const root = path.resolve(import.meta.dirname, '..');
const pub = path.join(root, 'public/media');
await mkdir(pub, { recursive: true }); await mkdir(path.join(root, 'data'), { recursive: true });

// Allow-list the fields so a price or dealer column can never slip through
const rows = JSON.parse(await readFile(path.join(kit, 'reference/catalog-preview.json'), 'utf8'));
const clean = rows.map(({ id, category, brand, name }) => ({ id, category, brand, name }));
await writeFile(path.join(root, 'data/catalog-preview.json'), JSON.stringify(clean, null, 1));
console.log('catalog rows', clean.length);

const ff = (...a) => run('ffmpeg', ['-v', 'error', '-y', ...a]);
const teaser = path.join(kit, 'media/GTS_On_The_Bench.mp4');
const episode = path.join(kit, 'media/Varvarlinks_Unboxing.mp4');
const web = (src, out) => ff('-i', src, '-vf', 'scale=720:-2', '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', path.join(pub, out));
const still = (src, t, vf, out) => ff('-ss', String(t), '-i', src, '-frames:v', '1', '-vf', vf, '-c:v', 'libwebp', '-quality', '82', path.join(pub, out));
await Promise.all([
  web(teaser, 'gts-teaser.mp4'), web(episode, 'ep-01.mp4'),
  still(teaser, 0.5, 'scale=720:-1', 'gts-teaser.webp'), still(episode, 1, 'scale=720:-1', 'ep-01.webp'),
  // Crops sit above the burned-in caption cards
  still(episode, 19, 'crop=1080:1220:0:0', 'bench-portrait.webp'),
  still(episode, 7.4, 'crop=1080:810:0:380', 'build-fairway.webp'),
  still(episode, 27.3, 'crop=1080:810:0:380', 'build-driver.webp'),
]);
for (const f of ['gts-teaser.mp4', 'ep-01.mp4']) console.log(f, ((await stat(path.join(pub, f))).size / 1e6).toFixed(1) + ' MB');
