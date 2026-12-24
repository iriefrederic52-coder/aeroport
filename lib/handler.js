'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const { AmadeusClient } = require('./amadeus');
const { searchLocalAirports } = require('./airports');
const { generateDemoOffers } = require('./demo-data');
const { normalizeAmadeusOffer, formatMoney } = require('./offers');
const { addRecord, listRecords, makeReference } = require('./store');
const { sign, verify } = require('./token');

const ROOT = path.join(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const OFFER_TTL_MS = 45 * 60 * 1000;

loadEnvFile();

const config = {
  port: Number(process.env.PORT || 3000),
  currency: (process.env.DEFAULT_CURRENCY || 'EUR').toUpperCase(),
  demoMode: process.env.DEMO_MODE === 'true',
  amadeus: new AmadeusClient({
    clientId: process.env.AMADEUS_CLIENT_ID,
    clientSecret: process.env.AMADEUS_CLIENT_SECRET,
    host: process.env.AMADEUS_HOST || 'https://test.api.amadeus.com',
  }),
};
if (!config.amadeus.configured) config.demoMode = true;

// Cache local (utile en developpement). Sur Vercel, les tokens signes permettent
// de retrouver l'offre meme si la requete suit une autre instance serverless.
const offerCache = new Map();

function loadEnvFile() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) process.env[key] = value;
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

class HttpError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function assert(condition, message, status = 400) {
  if (!condition) throw new HttpError(message, status);
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const IATA = /^[A-Z]{3}$/;
const CURRENCY = /^[A-Z]{3}$/;
const CABINS = ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST'];

function validateDate(value, label) {
  assert(ISO_DATE.test(value), `${label} invalide (format attendu : AAAA-MM-JJ)`);
  const d = new Date(`${value}T00:00:00Z`);
  assert(!Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value, `${label} invalide`);
  return value;
}

function parseSearchParams(body) {
  const origin = String(body.origin || '').trim().toUpperCase();
  const destination = String(body.destination || '').trim().toUpperCase();
  const departureDate = validateDate(body.departureDate, 'Date de depart');
  const today = new Date().toISOString().slice(0, 10);
  assert(departureDate >= today, 'La date de depart doit etre dans le futur');
  assert(IATA.test(origin) && IATA.test(destination), 'Codes aeroport invalides (3 lettres IATA)');
  assert(origin !== destination, 'L aeroport de depart et d arrivee doivent etre differents');

  let returnDate = null;
  if (body.returnDate) {
    returnDate = validateDate(body.returnDate, 'Date de retour');
    assert(returnDate >= departureDate, 'La date de retour doit etre posterieure ou egale au depart');
  }

  const adults = Number(body.adults ?? 1);
  const children = Number(body.children ?? 0);
  const infants = Number(body.infants ?? 0);
  assert(Number.isInteger(adults) && adults >= 1 && adults <= 9, 'Nombre d adultes invalide (1 a 9)');
  assert(Number.isInteger(children) && children >= 0 && children <= 8, 'Nombre d enfants invalide');
  assert(Number.isInteger(infants) && infants >= 0 && infants <= adults, 'Nombre de bebes invalide');
  assert(adults + children + infants <= 9, '9 passagers maximum par recherche');

  const travelClass = CABINS.includes(body.travelClass) ? body.travelClass : 'ECONOMY';
  const currency = CURRENCY.test(String(body.currency || '').toUpperCase())
    ? String(body.currency).toUpperCase()
    : config.currency;

  return {
    origin,
    destination,
    departureDate,
    returnDate,
    adults,
    children,
    infants,
    travelClass,
    currency,
    nonStop: Boolean(body.nonStop),
    max: Math.min(40, Math.max(5, Number(body.max) || 30)),
  };
}

function offerToken(normalized, raw, passengers, composition) {
  return sign({ id: normalized.id, normalized, raw, passengers, composition }, OFFER_TTL_MS);
}

function cacheOffer(normalized, raw, passengers, composition) {
  const now = Date.now();
  if (offerCache.size > 400) {
    for (const [key, entry] of offerCache) {
      if (entry.expiresAt < now) offerCache.delete(key);
    }
  }
  const entry = { normalized, raw, passengers, composition, expiresAt: now + OFFER_TTL_MS };
  offerCache.set(normalized.id, entry);
  return {
    ...normalized,
    passengers,
    composition,
    token: offerToken(normalized, raw, passengers, composition),
  };
}

function getCachedOffer(idOrToken) {
  const key = String(idOrToken || '');
  const cached = offerCache.get(key);
  if (cached && cached.expiresAt >= Date.now()) return cached;
  if (cached) offerCache.delete(key);

  const payload = verify(key);
  if (payload && payload.normalized && payload.raw) {
    return {
      normalized: payload.normalized,
      raw: payload.raw,
      passengers: Number(payload.passengers) || 1,
      composition: payload.composition || { adults: 1, children: 0, infants: 0 },
    };
  }
  throw new HttpError('Offre introuvable ou expiree : relancez une recherche', 404);
}

function validateClient(client) {
  assert(client && typeof client === 'object', 'Informations du client manquantes');
  const name = String(client.name || '').trim();
  const email = String(client.email || '').trim();
  assert(name.length >= 2, 'Le nom du client est obligatoire');
  assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Adresse e-mail du client invalide');
  return {
    name,
    email,
    phone: String(client.phone || '').trim(),
    notes: String(client.notes || '').trim().slice(0, 1000),
  };
}

function validateTravelers(input, client) {
  let travelers = Array.isArray(input) && input.length ? input : [];
  if (!travelers.length) {
    const parts = client.name.trim().split(/\s+/);
    travelers = [{
      firstName: parts.slice(0, -1).join(' ') || parts[0],
      lastName: parts.length > 1 ? parts[parts.length - 1] : parts[0],
      dateOfBirth: '1990-01-01',
      gender: 'MALE',
      email: client.email,
      phone: { countryCallingCode: '33', number: client.phone.replace(/\D/g, '') || '612345678' },
      document: {},
    }];
  }
  return travelers.map((t, idx) => {
    const firstName = String(t.firstName || '').trim();
    const lastName = String(t.lastName || '').trim();
    const dateOfBirth = validateDate(t.dateOfBirth, `Date de naissance du passager ${idx + 1}`);
    const gender = String(t.gender || '').toUpperCase();
    assert(['MALE', 'FEMALE'].includes(gender), `Genre du passager ${idx + 1} invalide`);
    assert(firstName && lastName, `Nom et prenom du passager ${idx + 1} obligatoires`);
    const email = String(t.email || client.email).trim();
    const digits = String((t.phone && t.phone.number) || client.phone || '').replace(/\D/g, '');
    const countryCallingCode = String((t.phone && t.phone.countryCallingCode) || '33').replace(/\D/g, '');
    const doc = t.document || {};
    const out = {
      id: String(idx + 1),
      dateOfBirth,
      gender,
      name: { firstName, lastName },
      contact: {
        emailAddress: email,
        phones: [{ deviceType: 'MOBILE', countryCallingCode: countryCallingCode || '33', number: digits || '612345678' }],
      },
    };
    if (doc.number) {
      out.documents = [{
        documentType: doc.documentType || 'PASSPORT',
        number: String(doc.number).trim(),
        expiryDate: doc.expiryDate ? validateDate(doc.expiryDate, "Date d'expiration du passeport") : undefined,
        issuanceCountry: String(doc.issuanceCountry || 'FR').toUpperCase(),
        nationality: String(doc.nationality || 'FR').toUpperCase(),
        birthPlace: String(doc.birthPlace || 'PARIS').toUpperCase(),
        issuanceLocation: String(doc.issuanceLocation || 'PARIS').toUpperCase(),
        issuanceDate: doc.issuanceDate ? validateDate(doc.issuanceDate, 'Date de delivrance du passeport') : undefined,
      }];
      Object.keys(out.documents[0]).forEach((k) => {
        if (out.documents[0][k] === undefined) delete out.documents[0][k];
      });
    }
    return out;
  });
}

function recordSummary(offer) {
  return {
    id: offer.id,
    price: offer.price,
    airlines: offer.airlines,
    outboundStops: offer.outboundStops,
    totalDurationMinutes: offer.totalDurationMinutes,
    itineraries: offer.itineraries.map((it) => ({
      durationMinutes: it.durationMinutes,
      stops: it.stops,
      segments: it.segments.map((s) => ({
        carrierCode: s.carrierCode,
        carrierName: s.carrierName,
        number: s.number,
        departure: s.departure,
        arrival: s.arrival,
      })),
      layovers: it.layovers,
    })),
    fare: offer.fare,
  };
}

function staticFile(res, pathname) {
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const fullPath = path.resolve(PUBLIC_DIR, relative);
  if (!fullPath.startsWith(PUBLIC_DIR + path.sep)) {
    sendJson(res, 403, { error: 'Acces interdit' });
    return;
  }
  const ext = path.extname(fullPath).toLowerCase();
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
  };
  fs.readFile(fullPath, (err, data) => {
    if (err) {
      sendJson(res, 404, { error: 'Page introuvable' });
      return;
    }
    res.writeHead(200, {
      'Content-Type': types[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(data);
  });
}

async function readJsonBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    assert(size <= 1024 * 1024, 'Requete trop volumineuse', 413);
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError('Corps JSON invalide');
  }
}

async function handleApi(req, res, urlInput) {
  const url = urlInput || new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const { pathname } = url;

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, provider: config.demoMode ? 'demo' : 'amadeus' });
  }

  if (req.method === 'GET' && pathname === '/api/config') {
    return sendJson(res, 200, {
      demoMode: config.demoMode,
      provider: config.demoMode ? 'demo' : 'amadeus',
      currency: config.currency,
      host: config.amadeus.host,
      notice: config.demoMode
        ? "Mode demonstration : les vols et prix affiches sont fictifs. Configurez AMADEUS_CLIENT_ID et AMADEUS_CLIENT_SECRET (local .env ou variables Vercel) pour consulter les offres reelles."
        : 'Connecte a l API Amadeus Self-Service (environnement de test ou production selon AMADEUS_HOST).',
    });
  }

  if (req.method === 'GET' && pathname === '/api/airports') {
    const q = String(url.searchParams.get('q') || '').trim();
    const limit = Math.min(15, Math.max(1, Number(url.searchParams.get('limit')) || 10));
    const locations = q.length < 2
      ? searchLocalAirports('', limit)
      : config.demoMode
        ? searchLocalAirports(q, limit)
        : await config.amadeus.searchLocations(q, limit);
    return sendJson(res, 200, { locations });
  }

  if (req.method === 'POST' && pathname === '/api/search') {
    const params = parseSearchParams(await readJsonBody(req));
    const rawOffers = config.demoMode
      ? generateDemoOffers(params)
      : await config.amadeus.searchFlightOffers(params);
    const passengers = params.adults + params.children + params.infants;
    const composition = { adults: params.adults, children: params.children, infants: params.infants };
    const offers = rawOffers.map((raw, i) =>
      cacheOffer(normalizeAmadeusOffer(raw, i, config.demoMode ? 'demo' : 'amadeus'), raw, passengers, composition)
    );
    return sendJson(res, 200, {
      provider: config.demoMode ? 'demo' : 'amadeus',
      demo: config.demoMode,
      currency: params.currency,
      passengers: params.adults + params.children + params.infants,
      total: offers.length,
      offers,
    });
  }

  if (req.method === 'POST' && pathname === '/api/offers/resolve') {
    const body = await readJsonBody(req);
    const entry = getCachedOffer(body.offerToken || body.offerId);
    return sendJson(res, 200, {
      offer: {
        ...entry.normalized,
        passengers: entry.passengers || 1,
        composition: entry.composition || { adults: 1, children: 0, infants: 0 },
        token: offerToken(entry.normalized, entry.raw, entry.passengers || 1, entry.composition),
      },
    });
  }

  const offerMatch = pathname.match(/^\/api\/offers\/(.+)$/);
  if (req.method === 'GET' && offerMatch) {
    const entry = getCachedOffer(decodeURIComponent(offerMatch[1]));
    return sendJson(res, 200, {
      offer: {
        ...entry.normalized,
        passengers: entry.passengers || 1,
        composition: entry.composition || { adults: 1, children: 0, infants: 0 },
        token: offerToken(entry.normalized, entry.raw, entry.passengers || 1, entry.composition),
      },
    });
  }

  if (req.method === 'POST' && pathname === '/api/quote') {
    const body = await readJsonBody(req);
    const client = validateClient(body.client);
    const { normalized } = getCachedOffer(body.offerToken || body.offerId);
    const quote = {
      type: 'devis',
      reference: makeReference('DEV'),
      createdAt: new Date().toISOString(),
      demo: normalized.demo,
      currency: normalized.price.currency,
      amount: normalized.price.total,
      amountFormatted: formatMoney(normalized.price.total, normalized.price.currency),
      client,
      offer: recordSummary(normalized),
    };
    addRecord(quote);
    return sendJson(res, 201, { quote });
  }

  if (req.method === 'POST' && pathname === '/api/booking') {
    const body = await readJsonBody(req);
    const client = validateClient(body.client);
    const entry = getCachedOffer(body.offerToken || body.offerId);
    const { normalized, raw } = entry;
    const travelers = validateTravelers(body.travelers, client);
    const expectedPassengers = Number(entry.passengers) || 1;
    assert(
      travelers.length === expectedPassengers,
      `Cette recherche concerne ${expectedPassengers} passager${expectedPassengers > 1 ? 's' : ''} : renseignez chaque passager dans le formulaire de reservation`
    );

    if (normalized.demo) {
      const booking = {
        type: 'reservation_demo',
        status: 'DEMO_NON_PAYANTE',
        reference: makeReference('DEMO'),
        pnr: `D${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        createdAt: new Date().toISOString(),
        demo: true,
        currency: normalized.price.currency,
        amount: normalized.price.total,
        amountFormatted: formatMoney(normalized.price.total, normalized.price.currency),
        client,
        passengers: expectedPassengers,
        travelers: travelers.map((t) => ({ name: t.name, dateOfBirth: t.dateOfBirth, gender: t.gender })),
        offer: recordSummary(normalized),
        message: 'Mode demonstration : aucune reservation reelle ni aucun paiement n a ete effectue.',
      };
      addRecord(booking);
      return sendJson(res, 201, { booking });
    }

    const pricedOffer = await config.amadeus.priceOffer(raw);
    const order = await config.amadeus.createFlightOrder({
      rawOffer: pricedOffer,
      travelers,
      email: client.email,
    });
    const finalPrice = (order.flightOffers && order.flightOffers[0] && order.flightOffers[0].price) || pricedOffer.price;
    const booking = {
      type: 'reservation',
      status: 'ORDER_CREATED',
      reference: makeReference('RES'),
      orderId: order.id,
      pnr: order.associatedRecords && order.associatedRecords[0] ? order.associatedRecords[0].reference : '',
      createdAt: new Date().toISOString(),
      demo: false,
      currency: finalPrice.currency || normalized.price.currency,
      amount: Number(finalPrice.total || normalized.price.total),
      amountFormatted: formatMoney(Number(finalPrice.total || normalized.price.total), finalPrice.currency || normalized.price.currency),
      client,
      passengers: expectedPassengers,
      travelers: travelers.map((t) => ({ name: t.name, dateOfBirth: t.dateOfBirth, gender: t.gender })),
      offer: recordSummary(normalized),
      message: 'Ordre de reservation cree. L emission du billet et le paiement doivent etre finalises via votre prestataire de paiement ou votre agence BSP.',
    };
    addRecord(booking);
    return sendJson(res, 201, { booking });
  }

  if (req.method === 'GET' && pathname === '/api/records') {
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 30));
    return sendJson(res, 200, { records: listRecords(limit) });
  }

  throw new HttpError('Endpoint inconnu', 404);
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:");
}

async function handleRequest(req, res) {
  setSecurityHeaders(res);
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
    } else if (req.method === 'GET' || req.method === 'HEAD') {
      staticFile(res, url.pathname);
    } else {
      throw new HttpError('Methode non autorisee', 405);
    }
  } catch (err) {
    const status = err.status || (err.name === 'AmadeusError' ? err.status : 500);
    if (status >= 500) console.error('[serveur]', err);
    sendJson(res, status, { error: err.message || 'Erreur interne du serveur' });
  }
}

function vercelHandler(req, res) {
  setSecurityHeaders(res);
  return handleApi(req, res).catch((err) => {
    const status = err.status || (err.name === 'AmadeusError' ? err.status : 500);
    if (status >= 500) console.error('[vercel]', err);
    sendJson(res, status, { error: err.message || 'Erreur interne du serveur' });
  });
}

module.exports = { config, handleRequest, handleApi, vercelHandler };
