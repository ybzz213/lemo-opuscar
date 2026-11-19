// Fournisseur de test : une image SVG neutre portant l'id et le prompt. Gratuit, hors ligne.
import { writeFileSync } from 'node:fs';
export const ext = 'svg';
export async function generate({ id, prompt, size, outFile }) {
  const [w, h] = size.split('x').map(Number);
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let hue = 0; for (const c of id) hue = (hue * 31 + c.charCodeAt(0)) % 360;
  const words = prompt.split(/\s+/); const rows = [];
  for (let i = 0; i < words.length && rows.length < 4; i += 9) rows.push(words.slice(i, i + 9).join(' '));
  writeFileSync(outFile, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<rect width="100%" height="100%" fill="hsl(${hue} 35% 22%)"/>
<circle cx="${w * 0.72}" cy="${h * 0.45}" r="${h * 0.28}" fill="hsl(${(hue + 40) % 360} 45% 40%)"/>
<text x="60" y="110" font-family="sans-serif" font-size="64" font-weight="700" fill="#fff">${esc(id)}</text>
${rows.map((r, i) => `<text x="60" y="${190 + i * 44}" font-family="sans-serif" font-size="32" fill="#ffffffaa">${esc(r)}</text>`).join('\n')}
<text x="60" y="${h - 50}" font-family="monospace" font-size="26" fill="#ffffff77">PLACEHOLDER</text></svg>`);
}
