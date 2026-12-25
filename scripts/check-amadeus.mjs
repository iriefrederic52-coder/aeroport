// Vérifie la configuration locale (.env) et teste la connexion à l'API Amadeus.
import { readFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let localEnv = {};

try {
  await access(join(root, '.env'));
  const content = await readFile(join(root, '.env'), 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx < 0) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    localEnv[key] = value;
  }
} catch {
  console.log('• Aucun fichier .env trouvé. Lancez « npm run env:init » pour le créer.\n');
}

const cfg = (key, fallback = '') => process.env[key] || localEnv[key] || fallback;
const clientId = cfg('AMADEUS_CLIENT_ID');
const clientSecret = cfg('AMADEUS_CLIENT_SECRET');
const host = cfg('AMADEUS_HOST', 'https://test.api.amadeus.com').replace(/\/+$/, '');
const sessionSecret = cfg('SESSION_SECRET');
const demoForced = cfg('DEMO_MODE', 'false').toLowerCase() === 'true';

console.log('=== Vérification de la configuration AéroBillet ===');
console.log(`AMADEUS_HOST        : ${host}`);
console.log(`AMADEUS_CLIENT_ID   : ${clientId ? 'renseigné' : 'MANQUANT'}`);
console.log(`AMADEUS_CLIENT_SECRET: ${clientSecret ? 'renseigné' : 'MANQUANT'}`);
console.log(`DEMO_MODE           : ${demoForced ? 'true (démo forcée)' : 'false'}`);
console.log(`SESSION_SECRET      : ${sessionSecret ? 'renseigné' : 'absent (secret de développement utilisé)'}\n`);

if (!clientId || !clientSecret || demoForced) {
  console.log('→ Mode démonstration actif (offres fictives clairement signalées).');
  if (!clientId || !clientSecret) {
    console.log('  Pour activer les vols réels :');
    console.log('  1. Créez une application Test gratuite sur https://developers.amadeus.com/self-service');
    console.log('  2. Copiez Client ID et Client Secret dans .env (ou les variables Vercel)');
    console.log('  3. Relancez « npm run env:check »');
  }
  process.exit(0);
}

try {
  const tokenBody = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
  });
  const tokenRes = await fetch(`${host}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: tokenBody.toString(),
    signal: AbortSignal.timeout(15000),
  });
  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok) {
    const detail = tokenData.error_description || tokenData.error || `HTTP ${tokenRes.status}`;
    console.error(`✗ Authentification Amadeus refusée : ${detail}`);
    console.error('  Vérifiez vos clés et l’environnement (AMADEUS_HOST = test ou production).');
    process.exit(1);
  }
  console.log(`✓ Authentification Amadeus réussie (jeton valide ${tokenData.expires_in || '?'} s).`);

  const departureDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const q = new URLSearchParams({
    originLocationCode: 'CDG',
    destinationLocationCode: 'BCN',
    departureDate,
    adults: '1',
    currencyCode: 'EUR',
    max: '5',
  });
  const offersRes = await fetch(`${host}/v2/shopping/flight-offers?${q.toString()}`, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
    signal: AbortSignal.timeout(15000),
  });
  const offersData = await offersRes.json().catch(() => ({}));
  if (!offersRes.ok) {
    const detail = (offersData.errors || []).map((e) => e.detail || e.title).join(' | ') || `HTTP ${offersRes.status}`;
    console.error(`✗ Recherche de vols impossible : ${detail}`);
    process.exit(1);
  }
  console.log(`✓ Recherche de vols réels opérationnelle : ${(offersData.data || []).length} offre(s) CDG → BCN.`);
  console.log('  Vous pouvez maintenant lancer « npm run dev » : les tarifs Amadeus s’afficheront.');
  if (!sessionSecret) {
    console.log('  Recommandation : définissez SESSION_SECRET avant un déploiement en production.');
  }
} catch (err) {
  console.error(`✗ Connexion à Amadeus impossible : ${err.message}`);
  process.exit(1);
}
