'use strict';

const AIRLINE_NAMES = {
  AF: 'Air France',
  KL: 'KLM',
  LH: 'Lufthansa',
  BA: 'British Airways',
  IB: 'Iberia',
  VY: 'Vueling',
  U2: 'easyJet',
  FR: 'Ryanair',
  TO: 'Transavia',
  AZ: 'ITA Airways',
  TP: 'TAP Air Portugal',
  LX: 'SWISS',
  OS: 'Austrian Airlines',
  SK: 'SAS',
  TK: 'Turkish Airlines',
  QR: 'Qatar Airways',
  EK: 'Emirates',
  AT: 'Royal Air Maroc',
  TU: 'Tunisair',
  DL: 'Delta Air Lines',
  UA: 'United Airlines',
  AA: 'American Airlines',
  AC: 'Air Canada',
  LA: 'Latam',
  SQ: 'Singapore Airlines',
  JL: 'Japan Airlines',
  A3: 'Aegean Airlines',
  W6: 'Wizz Air',
  EW: 'Eurowings',
  SN: 'Brussels Airlines',
  EI: 'Aer Lingus',
  LO: 'LOT Polish Airlines',
};

function airlineName(code) {
  return AIRLINE_NAMES[code] || code;
}

function parseIsoDuration(value) {
  if (typeof value === 'number') return value;
  const match = String(value || '').match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return 0;
  return (Number(match[1] || 0) * 1440) + (Number(match[2] || 0) * 60) + Number(match[3] || 0);
}

function minutesBetween(a, b) {
  const start = Date.parse(a);
  const end = Date.parse(b);
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.max(0, Math.round((end - start) / 60000));
}

function formatDuration(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
}

function normalizeSegment(seg) {
  return {
    carrierCode: seg.carrierCode,
    carrierName: airlineName(seg.carrierCode),
    number: seg.number,
    aircraft: seg.aircraft && seg.aircraft.code ? seg.aircraft.code : '',
    departure: {
      iataCode: seg.departure && seg.departure.iataCode,
      at: seg.departure && seg.departure.at,
      terminal: (seg.departure && seg.departure.terminal) || '',
    },
    arrival: {
      iataCode: seg.arrival && seg.arrival.iataCode,
      at: seg.arrival && seg.arrival.at,
      terminal: (seg.arrival && seg.arrival.terminal) || '',
    },
    durationMinutes: parseIsoDuration(seg.duration) || minutesBetween(seg.departure.at, seg.arrival.at),
    numberOfStops: seg.numberOfStops || 0,
  };
}

function normalizeItinerary(itinerary) {
  const segments = (itinerary.segments || []).map(normalizeSegment);
  const layovers = [];
  for (let i = 0; i < segments.length - 1; i += 1) {
    layovers.push({
      iataCode: segments[i].arrival.iataCode,
      durationMinutes: minutesBetween(segments[i].arrival.at, segments[i + 1].departure.at),
    });
  }
  return {
    durationMinutes: parseIsoDuration(itinerary.duration) ||
      segments.reduce((sum, s) => sum + s.durationMinutes, 0) +
      layovers.reduce((sum, l) => sum + l.durationMinutes, 0),
    stops: Math.max(0, segments.length - 1),
    segments,
    layovers,
  };
}

function normalizeFare(travelerPricing) {
  const first = travelerPricing && travelerPricing[0];
  if (!first) return { cabin: '', fareBasis: '', checkedBags: null, handBags: null };
  const detail = (first.fareDetailsBySegment || [])[0] || {};
  return {
    cabin: detail.cabin || '',
    fareBasis: detail.fareBasis || '',
    brandedFare: detail.brandedFare || '',
    checkedBags: (detail.includedCheckedBags || null),
    handBags: (detail.includedCabinBags || null),
  };
}

function normalizeAmadeusOffer(raw, index, source) {
  const currency = (raw.price && raw.price.currency) || 'EUR';
  const taxes = Array.isArray(raw.price && raw.price.taxes)
    ? raw.price.taxes.map((t) => ({ amount: Number(t.amount), code: t.code }))
    : [];
  const total = Number(raw.price && raw.price.total);
  const base = Number(raw.price && raw.price.base);
  const itineraries = (raw.itineraries || []).map(normalizeItinerary);

  return {
    id: raw.id || `${source}-${index}`,
    source,
    demo: source === 'demo',
    price: {
      total: Number.isFinite(total) ? total : 0,
      base: Number.isFinite(base) ? base : Math.max(0, total - taxes.reduce((s, t) => s + t.amount, 0)),
      currency,
      taxes,
    },
    itineraries,
    totalDurationMinutes: itineraries.reduce((sum, it) => sum + it.durationMinutes, 0),
    outboundStops: itineraries[0] ? itineraries[0].stops : 0,
    airlines: [...new Set(itineraries.flatMap((it) => it.segments.map((s) => s.carrierCode)))].map((code) => ({
      code,
      name: airlineName(code),
    })),
    validatingAirlineCodes: raw.validatingAirlineCodes || [],
    fare: normalizeFare(raw.travelerPricings),
  };
}

function formatMoney(amount, currency = 'EUR') {
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      maximumFractionDigits: Number(amount) % 1 === 0 ? 0 : 2,
    }).format(Number(amount) || 0);
  } catch {
    return `${Number(amount || 0).toFixed(2)} ${currency}`;
  }
}

function formatTime(isoString) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
}

function formatDate(isoString) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

module.exports = {
  AIRLINE_NAMES,
  airlineName,
  parseIsoDuration,
  normalizeAmadeusOffer,
  formatDuration,
  formatMoney,
  formatTime,
  formatDate,
};
