import { access, copyFile } from 'node:fs/promises';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');
const index = join(dist, 'index.html');
const fallback = join(dist, '404.html');

await access(index);
await copyFile(index, fallback);

console.log('GitHub Pages SPA fallback written to dist/404.html');
