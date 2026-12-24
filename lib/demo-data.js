'use strict';

const { getAirport, distanceKm } = require('./airports');
const { formatDuration } = require('./offers');

const CARRIERS = ['AF', 'KL', 'LH', 'BA', 'IB', 'TP', 'AZ', 'TK', 'QR', 'EK', 'AT', 'VY', 'U2', 'FR', 'DL', 'UA', 'AC'];
const AIRCRAFT = ['A320', 'A321', 'B738', 'B77W', 'A350', 'A330', 'B789'];

const CABIN_MULTIPLIER = {
  ECONOMY: 1,
  PREMIUM_ECONOMY: 1.65,
  BUSINESS: 3.1,
  FIRST: 5.2,
};

function hashString(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function makeRandom(seed) {
  let state = seed || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function addMinutesToIso(dateStr, hour, minute) {
  const base = new Date(`${dateStr}T00:00:00Z`);
  base.setUTCHours(hour, minute, 0, 0);
  return base.toISOString().slice(0, 19);
}

function addMinutes(iso, minutes) {
  const d = new Date(`${iso}Z`);
  d.setUTCMinutes(d.getUTCMinutes() + minutes);
  return d.toISOString().slice(0, 19);
}

function isoDuration(minutes) {
  return `PT${Math.floor(minutes / 60)}H${minutes % 60}M`;
}

function buildItinerary({ origin, destination, date, departureHour, carrier, hasStop, stopAirport, flightMinutes, rand }) {
  const segments = [];
  const minute = Math.floor(rand() * 4) * 15;
  const depart = addMinutesToIso(date, departureHour, minute);

  if (!hasStop) {
    segments.push({
      id: `${carrier}-${Math.floor(rand() * 9000 + 1000)}`,
      carrierCode: carrier,
      number: String(Math.floor(rand() * 900 + 100)),
      aircraft: { code: AIRCRAFT[Math.floor(rand() * AIRCRAFT.length)] },
      departure: { iataCode: origin, at: depart, terminal: rand() > 0.5 ? '2' : '1' },
      arrival: { iataCode: destination, at: addMinutes(depart, flightMinutes), terminal: '1' },
      duration: isoDuration(flightMinutes),
      numberOfStops: 0,
    });
  } else {
    const layover = 50 + Math.floor(rand() * 130);
    const firstLeg = Math.max(55, Math.round(flightMinutes * 0.55));
    const secondLeg = Math.max(55, flightMinutes - firstLeg);
    const stopCode = stopAirport || 'AMS';
    const arriveStop = addMinutes(depart, firstLeg);
    const departStop = addMinutes(arriveStop, layover);
    segments.push({
      id: `${carrier}-${Math.floor(rand() * 9000 + 1000)}`,
      carrierCode: carrier,
      number: String(Math.floor(rand() * 900 + 100)),
      aircraft: { code: AIRCRAFT[Math.floor(rand() * AIRCRAFT.length)] },
      departure: { iataCode: origin, at: depart, terminal: '1' },
      arrival: { iataCode: stopCode, at: arriveStop, terminal: '2' },
      duration: isoDuration(firstLeg),
      numberOfStops: 0,
    });
    segments.push({
      id: `${carrier}-${Math.floor(rand() * 9000 + 1000)}`,
      carrierCode: carrier,
      number: String(Math.floor(rand() * 900 + 100)),
      aircraft: { code: AIRCRAFT[Math.floor(rand() * AIRCRAFT.length)] },
      departure: { iataCode: stopCode, at: departStop, terminal: '2' },
      arrival: { iataCode: destination, at: addMinutes(departStop, secondLeg), terminal: '1' },
      duration: isoDuration(secondLeg),
      numberOfStops: 0,
    });
  }

  const first = segments[0].departure.at;
  const last = segments[segments.length - 1].arrival.at;
  return {
    duration: isoDuration(Math.round((Date.parse(`${last}Z`) - Date.parse(`${first}Z`)) / 60000)),
    segments,
  };
}

function generateDemoOffers(params) {
  const originAirport = getAirport(params.origin);
  const destinationAirport = getAirport(params.destination);
  const dist = distanceKm(originAirport, destinationAirport);
  const flightMinutes = Math.round(55 + dist / 12.2);
  const seed = hashString(`${params.origin}-${params.destination}-${params.departureDate}-${params.returnDate || ''}-${params.travelClass}`);
  const rand = makeRandom(seed);
  const cabinFactor = CABIN_MULTIPLIER[params.travelClass] || 1;
  const currencyRate = { EUR: 1, USD: 1.09, GBP: 0.86, MAD: 10.8, CHF: 0.94 }[params.currency] || 1;
  const passengerCount = params.adults + params.children;
  const stopOptions = ['AMS', 'CDG', 'FRA', 'LHR', 'MAD', 'IST', 'DOH', 'DXB'];
  const stopAirport = stopOptions.find((code) => code !== params.origin && code !== params.destination) || 'AMS';

  const airlinePool = [...CARRIERS].sort(() => rand() - 0.5);
  const count = params.nonStop ? 5 : 8;
  const offers = [];

  for (let i = 0; i < count; i += 1) {
    const carrier = airlinePool[i % airlinePool.length];
    const hasStop = !params.nonStop && i >= 4;
    const departureHour = 6 + ((i * 2 + Math.floor(rand() * 2)) % 16);
    const durationExtra = hasStop ? 90 + Math.floor(rand() * 110) : Math.floor(rand() * 25);
    const itineraries = [
      buildItinerary({
        origin: params.origin,
        destination: params.destination,
        date: params.departureDate,
        departureHour,
        carrier,
        hasStop,
        stopAirport,
        flightMinutes: flightMinutes + durationExtra,
        rand,
      }),
    ];

    if (params.returnDate) {
      itineraries.push(
        buildItinerary({
          origin: params.destination,
          destination: params.origin,
          date: params.returnDate,
          departureHour: 8 + ((i * 2) % 13),
          carrier,
          hasStop,
          stopAirport,
          flightMinutes: flightMinutes + durationExtra,
          rand,
        })
      );
    }

    const demand = 0.78 + rand() * 0.85;
    const rawTotal = (42 + dist * (hasStop ? 0.062 : 0.088)) * cabinFactor * demand * (hasStop ? 0.82 : 1) * currencyRate * passengerCount;
    const total = Math.round(rawTotal * 100) / 100;
    const taxesAmount = Math.round(total * 0.14 * 100) / 100;
    const base = Math.round((total - taxesAmount) * 100) / 100;
    const decimals = params.currency === 'EUR' || params.currency === 'USD' ? 0 : 2;

    offers.push({
      id: `DEMO-${params.origin}${params.destination}-${seed.toString(36).slice(0, 5)}-${i + 1}`,
      type: 'flight-offer',
      price: {
        base,
        total: Number(total.toFixed(decimals)),
        currency: params.currency,
        taxes: [
          { code: 'AIRPORT', amount: taxesAmount },
        ],
      },
      itineraries,
      validatingAirlineCodes: [carrier],
      travelerPricings: [
        {
          travelerId: '1',
          fareOption: 'STANDARD',
          travelerType: 'ADULT',
          fareDetailsBySegment: itineraries[0].segments.map((seg) => ({
            segmentId: seg.id,
            cabin: params.travelClass === 'ECONOMY' ? 'ECONOMY' : params.travelClass,
            fareBasis: hasStop ? 'K' : 'Y',
            includedCheckedBags: params.travelClass === 'ECONOMY' ? { quantity: 1 } : { quantity: 2 },
            includedCabinBags: { quantity: 1 },
          })),
        },
      ],
    });
  }

  offers.sort((a, b) => Number(a.price.total) - Number(b.price.total));
  return offers;
}

module.exports = { generateDemoOffers, formatDuration };
