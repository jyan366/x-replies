// usage: node takumi_render.mjs manifest.json   manifest = [{html, out, width, height, format?}]
import { render } from 'takumi-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const F = (n) => fs.readFileSync(path.join(here, 'fonts', n));
const fonts = [
  { name: 'Space Grotesk', data: F('SpaceGrotesk-VariableFont_wght.ttf') },
  { name: 'Inter', data: F('Inter-Variable.ttf') },
  { name: 'Anton', data: F('Anton-Regular.ttf') },
  { name: 'JetBrains Mono', data: F('JetBrainsMono-VariableFont_wght.ttf') },
];
const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const j of jobs) {
  const buf = await render(fs.readFileSync(j.html, 'utf8'), { width: j.width, height: j.height, fonts, format: j.format || 'png' });
  fs.writeFileSync(j.out, buf);
}
console.log(`takumi rendered ${jobs.length}`);
