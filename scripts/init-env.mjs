// Crée .env à partir de .env.example et génère un SESSION_SECRET aléatoire.
import { randomBytes } from 'node:crypto';
import { copyFile, readFile, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const example = join(root, '.env.example');
const target = join(root, '.env');

try {
  await access(target);
  console.log('• .env existe déjà : il est conservé (aucune modification).');
  console.log('  Pour le régénérer, supprimez-le puis relancez « npm run env:init ».');
  process.exit(0);
} catch { /* fichier absent, on le crée */ }

await copyFile(example, target);
const content = await readFile(target, 'utf8');
const secret = randomBytes(32).toString('hex');
await writeFile(target, content.replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${secret}`), 'utf8');

console.log('✓ .env créé avec un SESSION_SECRET aléatoire.');
console.log('  Étape suivante : renseignez AMADEUS_CLIENT_ID et AMADEUS_CLIENT_SECRET, puis « npm run env:check ».');
