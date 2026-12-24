// Fails if private or discarded material reaches anything the server can hand out, or anything git would track.
import { readdir, readFile } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const BAD_TEXT = [/sandhills flight/i, /\bSFW\b/, /flight[_ ]works/i, /swingscience/i, /wholesale/i, /dealer (cost|price)/i, /GEMINI_API_KEY/];
const BAD_FILE = /\.(xlsx?|csv|pdf|zip|env.*)$|homepage\.png|logo-preview|catalog-preview/i;
const walk = async d => (await readdir(d, { recursive: true, withFileTypes: true }).catch(() => [])).filter(e => e.isFile()).map(e => path.join(e.parentPath, e.name));
const served = [...await walk(path.join(root, 'public')), ...await walk(path.join(root, '.next/static')), ...(await walk(path.join(root, '.next/server/app'))).filter(f => /\.(html|rsc|body)$/.test(f))];
const tracked = execSync('git ls-files -co --exclude-standard', { cwd: root }).toString().trim().split('\n').map(f => path.join(root, f));
const problems = [];
for (const f of new Set([...served, ...tracked])) {
  if (f.endsWith('check-public.mjs')) continue;
  if (BAD_FILE.test(f)) problems.push(`file: ${f}`);
  if (/\.(html|rsc|body|js|mjs|css|json|vtt|svg|tsx?|md|txt)$/.test(f) && !f.endsWith('package-lock.json')) {
    const t = await readFile(f, 'utf8');
    for (const b of BAD_TEXT) if (b.test(t)) problems.push(`text ${b}: ${f}`);
    if (/\.(html|vtt)$/.test(f) && t.includes('\u2014')) problems.push(`em dash: ${f}`);
  }
}
if (!served.length) problems.push('no build found, run npm run build first');
console.log(problems.length ? problems.join('\n') : `clean: ${served.length} served and ${tracked.length} tracked files checked`);
process.exit(problems.length ? 1 : 0);
