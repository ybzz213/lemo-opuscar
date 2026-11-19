// Charge studio/.env (s'il existe) sans jamais afficher les valeurs.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envFile = path.join(STUDIO, '.env');
if (existsSync(envFile)) {
  try { process.loadEnvFile(envFile); } catch (e) { console.warn(`! .env illisible : ${e.message}`); }
}
export const env = (k, d = '') => (process.env[k] ?? '').trim() || d;
export const hasKey = (k) => env(k).length > 0;
