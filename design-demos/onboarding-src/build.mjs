// Собирает design-demos/onboarding.html: вклеивает настоящие экраны игры из img/ в page.html.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
const img = {};
for (const f of readdirSync(new URL('img/', dir)))
{
    img[f.replace(/\.\w+$/, '')] = `data:image/${f.endsWith('png') ? 'png' : 'jpeg'};base64,${readFileSync(new URL(`img/${f}`, dir)).toString('base64')}`;
}
writeFileSync(new URL('../onboarding.html', dir), readFileSync(new URL('page.html', dir), 'utf8').replace('__IMG__', () => JSON.stringify(img)));
