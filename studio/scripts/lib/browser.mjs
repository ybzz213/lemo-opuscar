// Trouve un chrome-headless-shell déjà présent pour que Remotion n'ait rien à télécharger.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { env } from './env.mjs';

export function findBrowser() {
  const fromEnv = env('REMOTION_BROWSER');
  if (fromEnv) return existsSync(fromEnv) ? fromEnv : null;
  const roots = ['/opt/pw-browsers', path.join(process.env.HOME || '', '.cache/ms-playwright')];
  for (const root of roots) {
    if (!existsSync(root)) continue;
    for (const d of readdirSync(root).filter((n) => n.startsWith('chromium_headless_shell')).sort().reverse()) {
      for (const sub of ['chrome-linux64', 'chrome-linux', 'chrome-headless-shell-linux64', 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell-mac-x64']) {
        const p = path.join(root, d, sub, 'chrome-headless-shell');
        if (existsSync(p)) return p;
      }
    }
  }
  return null; // Remotion téléchargera le sien
}
