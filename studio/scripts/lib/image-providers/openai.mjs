// OpenAI Images (gpt-image-1). Avec une image de référence du personnage : endpoint /edits (cohérence).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { env } from '../env.mjs';

export const ext = 'png';
export async function generate({ prompt, size, outFile, refImages = [] }) {
  const key = env('OPENAI_API_KEY');
  if (!key) throw new Error('OPENAI_API_KEY absente de studio/.env');
  const model = env('OPENAI_IMAGE_MODEL', 'gpt-image-1');
  const quality = env('IMAGE_QUALITY', 'medium');
  const refs = refImages.filter(existsSync);
  let res;
  if (refs.length) {
    const fd = new FormData();
    fd.append('model', model); fd.append('prompt', prompt); fd.append('size', size); fd.append('quality', quality);
    for (const r of refs) fd.append('image[]', new Blob([readFileSync(r)], { type: 'image/png' }), path.basename(r));
    res = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: fd });
  } else {
    res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, size, quality, n: 1 }),
    });
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`OpenAI ${res.status} : ${body?.error?.message || 'erreur inconnue'}`);
  writeFileSync(outFile, Buffer.from(body.data[0].b64_json, 'base64'));
}
