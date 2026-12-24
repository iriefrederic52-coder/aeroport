'use strict';

// Liste locale d'aeroports frequents : utilisee en mode demo et en secours
// si le service Amadeus de recherche de lieux est indisponible.
const AIRPORTS = [
  { code: 'CDG', city: 'Paris', name: 'Paris Charles-de-Gaulle', country: 'France', lat: 49.0097, lon: 2.5479 },
  { code: 'ORY', city: 'Paris', name: 'Paris Orly', country: 'France', lat: 48.7233, lon: 2.3794 },
  { code: 'NCE', city: 'Nice', name: "Nice Cote d'Azur", country: 'France', lat: 43.6584, lon: 7.2159 },
  { code: 'LYS', city: 'Lyon', name: 'Lyon Saint-Exupery', country: 'France', lat: 45.7256, lon: 5.0811 },
  { code: 'MRS', city: 'Marseille', name: 'Marseille Provence', country: 'France', lat: 43.4367, lon: 5.215 },
  { code: 'TLS', city: 'Toulouse', name: 'Toulouse-Blagnac', country: 'France', lat: 43.6291, lon: 1.3638 },
  { code: 'BOD', city: 'Bordeaux', name: 'Bordeaux-Merignac', country: 'France', lat: 44.8283, lon: -0.7156 },
  { code: 'LIL', city: 'Lille', name: 'Lille Lesquin', country: 'France', lat: 50.5619, lon: 3.0894 },
  { code: 'NTE', city: 'Nantes', name: 'Nantes Atlantique', country: 'France', lat: 47.1532, lon: -1.6107 },
  { code: 'SXB', city: 'Strasbourg', name: 'Strasbourg Entzheim', country: 'France', lat: 48.5383, lon: 7.6282 },
  { code: 'LHR', city: 'Londres', name: 'Londres Heathrow', country: 'Royaume-Uni', lat: 51.47, lon: -0.4543 },
  { code: 'LGW', city: 'Londres', name: 'Londres Gatwick', country: 'Royaume-Uni', lat: 51.1537, lon: -0.1821 },
  { code: 'AMS', city: 'Amsterdam', name: 'Amsterdam Schiphol', country: 'Pays-Bas', lat: 52.3105, lon: 4.7683 },
  { code: 'BRU', city: 'Bruxelles', name: 'Bruxelles-Zaventem', country: 'Belgique', lat: 50.9014, lon: 4.4844 },
  { code: 'FRA', city: 'Francfort', name: 'Francfort-sur-le-Main', country: 'Allemagne', lat: 50.0379, lon: 8.5622 },
  { code: 'MUC', city: 'Munich', name: 'Munich Franz-Josef-Strauss', country: 'Allemagne', lat: 48.3538, lon: 11.7861 },
  { code: 'BER', city: 'Berlin', name: 'Berlin Brandebourg', country: 'Allemagne', lat: 52.3667, lon: 13.5033 },
  { code: 'GVA', city: 'Geneve', name: 'Geneve-Cointrin', country: 'Suisse', lat: 46.2381, lon: 6.1089 },
  { code: 'ZRH', city: 'Zurich', name: 'Zurich-Kloten', country: 'Suisse', lat: 47.4647, lon: 8.5492 },
  { code: 'MAD', city: 'Madrid', name: 'Madrid Barajas', country: 'Espagne', lat: 40.4983, lon: -3.5676 },
  { code: 'BCN', city: 'Barcelone', name: 'Barcelone-El Prat', country: 'Espagne', lat: 41.2974, lon: 2.0833 },
  { code: 'AGP', city: 'Malaga', name: 'Malaga-Costa del Sol', country: 'Espagne', lat: 36.6749, lon: -4.4991 },
  { code: 'LIS', city: 'Lisbonne', name: 'Lisbonne Humberto Delgado', country: 'Portugal', lat: 38.7742, lon: -9.1342 },
  { code: 'OPO', city: 'Porto', name: 'Porto Francisco Sa Carneiro', country: 'Portugal', lat: 41.2481, lon: -8.6814 },
  { code: 'FCO', city: 'Rome', name: 'Rome Fiumicino', country: 'Italie', lat: 41.8003, lon: 12.2389 },
  { code: 'MXP', city: 'Milan', name: 'Milan Malpensa', country: 'Italie', lat: 45.6306, lon: 8.7281 },
  { code: 'VCE', city: 'Venise', name: 'Venise Marco Polo', country: 'Italie', lat: 45.5053, lon: 12.3519 },
  { code: 'ATH', city: 'Athenes', name: 'Athenes Eleftherios Venizelos', country: 'Grece', lat: 37.9364, lon: 23.9445 },
  { code: 'CPH', city: 'Copenhague', name: 'Copenhague Kastrup', country: 'Danemark', lat: 55.6181, lon: 12.656 },
  { code: 'ARN', city: 'Stockholm', name: 'Stockholm Arlanda', country: 'Suede', lat: 59.6519, lon: 17.9186 },
  { code: 'OSL', city: 'Oslo', name: 'Oslo Gardermoen', country: 'Norvege', lat: 60.1939, lon: 11.1004 },
  { code: 'VIE', city: 'Vienne', name: 'Vienne-Schwechat', country: 'Autriche', lat: 48.1103, lon: 16.5697 },
  { code: 'PRG', city: 'Prague', name: 'Prague Vaclav Havel', country: 'Tchequie', lat: 50.1008, lon: 14.26 },
  { code: 'WAW', city: 'Varsovie', name: 'Varsovie Chopin', country: 'Pologne', lat: 52.1657, lon: 20.9671 },
  { code: 'DUB', city: 'Dublin', name: 'Dublin', country: 'Irlande', lat: 53.4213, lon: -6.27 },
  { code: 'IST', city: 'Istanbul', name: 'Istanbul', country: 'Turquie', lat: 41.2753, lon: 28.7519 },
  { code: 'CMN', city: 'Casablanca', name: 'Casablanca Mohammed V', country: 'Maroc', lat: 33.3675, lon: -7.58997 },
  { code: 'RAK', city: 'Marrakech', name: 'Marrakech Menara', country: 'Maroc', lat: 31.6069, lon: -8.0363 },
  { code: 'TUN', city: 'Tunis', name: 'Tunis-Carthage', country: 'Tunisie', lat: 36.851, lon: 10.2272 },
  { code: 'DSS', city: 'Dakar', name: 'Dakar Blaise Diagne', country: 'Senegal', lat: 14.6705, lon: -17.0823 },
  { code: 'ABJ', city: 'Abidjan', name: 'Abidjan Felix-Houphouet-Boigny', country: "Cote d'Ivoire", lat: 5.2614, lon: -3.9257 },
  { code: 'DXB', city: 'Dubaï', name: 'Dubaï International', country: 'Emirats Arabes Unis', lat: 25.2532, lon: 55.3657 },
  { code: 'DOH', city: 'Doha', name: 'Doha Hamad', country: 'Qatar', lat: 25.2731, lon: 51.6081 },
  { code: 'JFK', city: 'New York', name: 'New York John F. Kennedy', country: 'Etats-Unis', lat: 40.6413, lon: -73.7781 },
  { code: 'EWR', city: 'New York', name: 'Newark Liberty', country: 'Etats-Unis', lat: 40.6895, lon: -74.1745 },
  { code: 'LAX', city: 'Los Angeles', name: 'Los Angeles International', country: 'Etats-Unis', lat: 33.9416, lon: -118.4085 },
  { code: 'SFO', city: 'San Francisco', name: 'San Francisco International', country: 'Etats-Unis', lat: 37.6213, lon: -122.379 },
  { code: 'MIA', city: 'Miami', name: 'Miami International', country: 'Etats-Unis', lat: 25.7959, lon: -80.287 },
  { code: 'ATL', city: 'Atlanta', name: 'Atlanta Hartsfield-Jackson', country: 'Etats-Unis', lat: 33.6407, lon: -84.4277 },
  { code: 'YYZ', city: 'Toronto', name: 'Toronto Pearson', country: 'Canada', lat: 43.6777, lon: -79.6248 },
  { code: 'YUL', city: 'Montreal', name: 'Montreal-Trudeau', country: 'Canada', lat: 45.4706, lon: -73.7408 },
  { code: 'GRU', city: 'Sao Paulo', name: 'Sao Paulo Guarulhos', country: 'Bresil', lat: -23.4356, lon: -46.4731 },
  { code: 'NRT', city: 'Tokyo', name: 'Tokyo Narita', country: 'Japon', lat: 35.772, lon: 140.3929 },
  { code: 'SIN', city: 'Singapour', name: 'Singapour Changi', country: 'Singapour', lat: 1.3644, lon: 103.9915 },
  { code: 'JNB', city: 'Johannesburg', name: 'Johannesburg O.R. Tambo', country: 'Afrique du Sud', lat: -26.1367, lon: 28.2411 }
];

const BY_CODE = new Map(AIRPORTS.map((a) => [a.code, a]));

function getAirport(code) {
  return BY_CODE.get(String(code || '').toUpperCase()) || null;
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function searchLocalAirports(query, limit = 10) {
  const q = normalizeText(query).trim();
  if (!q) return AIRPORTS.slice(0, limit).map(toPublicAirport);
  return AIRPORTS.filter((a) =>
    [a.code, a.city, a.name, a.country].some((field) => normalizeText(field).includes(q))
  )
    .slice(0, limit)
    .map(toPublicAirport);
}

function toPublicAirport(a) {
  return { code: a.code, city: a.city, name: a.name, country: a.country };
}

function distanceKm(a, b) {
  if (!a || !b) return 1200;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

module.exports = { AIRPORTS, getAirport, searchLocalAirports, distanceKm, normalizeText };
