'use strict';

const { searchLocalAirports } = require('./airports');

const FR_ERRORS = {
  'INVALID FORMAT': 'Format de parametre invalide',
  'INVALID DATE': 'Date invalide',
  'NOT FOUND': 'Ressource introuvable',
  FORBIDDEN: 'Acces refuse par Amadeus (verifiez les droits de votre application)',
  UNAUTHORIZED: 'Authentification Amadeus refusee (verifiez vos cles)',
  'TOO MANY REQUESTS': 'Trop de requetes vers Amadeus, reessayez dans quelques instants',
  'SYSTEM UNAVAILABLE': 'Service Amadeus temporairement indisponible',
};

class AmadeusError extends Error {
  constructor(message, status = 502, details = null) {
    super(message);
    this.name = 'AmadeusError';
    this.status = status;
    this.details = details;
  }
}

class AmadeusClient {
  constructor({ clientId, clientSecret, host = 'https://test.api.amadeus.com', timeoutMs = 15000 } = {}) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.host = host.replace(/\/+$/, '');
    this.timeoutMs = timeoutMs;
    this.token = null;
    this.tokenExpiresAt = 0;
  }

  get configured() {
    return Boolean(this.clientId && this.clientSecret);
  }

  async getToken(force = false) {
    if (!this.configured) {
      throw new AmadeusError('Identifiants Amadeus absents : renseignez AMADEUS_CLIENT_ID et AMADEUS_CLIENT_SECRET dans .env', 503);
    }
    if (!force && this.token && Date.now() < this.tokenExpiresAt - 60000) {
      return this.token;
    }
    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: this.clientId,
      client_secret: this.clientSecret,
    });
    const data = await this._request('/v1/security/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      auth: false,
    });
    this.token = data.access_token;
    this.tokenExpiresAt = Date.now() + Number(data.expires_in || 1800) * 1000;
    return this.token;
  }

  async _request(path, options = {}) {
    const { auth = true, retryOn401 = true, ...fetchOptions } = options;
    const headers = { Accept: 'application/json', ...(fetchOptions.headers || {}) };
    if (auth) {
      headers.Authorization = `Bearer ${await this.getToken()}`;
    }
    let response;
    try {
      response = await fetch(`${this.host}${path}`, {
        ...fetchOptions,
        headers,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      const reason = err.name === 'TimeoutError' ? 'délai dépassé' : err.message;
      throw new AmadeusError(`Impossible de joindre l'API Amadeus (${reason})`, 502);
    }

    if (response.status === 401 && auth && retryOn401) {
      await this.getToken(true);
      return this._request(path, { ...options, retryOn401: false });
    }

    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }

    if (!response.ok) {
      const apiMessage =
        data && Array.isArray(data.errors) && data.errors.length
          ? data.errors.map((e) => {
              const title = FR_ERRORS[e.title] || e.title || 'Erreur Amadeus';
              return e.detail ? `${title} : ${e.detail}` : title;
            }).join(' | ')
          : typeof data === 'string' && data
            ? data.slice(0, 300)
            : `HTTP ${response.status}`;
      const status = response.status === 429 ? 429 : response.status >= 500 ? 502 : 400;
      throw new AmadeusError(`Amadeus : ${apiMessage}`, status, data);
    }
    return data;
  }

  async searchLocations(keyword, limit = 8) {
    try {
      const q = new URLSearchParams({
        subType: 'CITY,AIRPORT',
        keyword: String(keyword).trim(),
        'page[limit]': String(limit),
      });
      const data = await this._request(`/v1/reference-data/locations?${q.toString()}`);
      return (data.data || []).map((item) => ({
        code: item.iataCode || item.id,
        city: item.address && item.address.cityName ? item.address.cityName : item.name,
        name: item.name || item.address && item.address.cityName || item.iataCode,
        country: item.address && item.address.countryName ? item.address.countryName : '',
      }));
    } catch (err) {
      // En cas d'indisponibilite du service de lieux, la liste locale prend le relais.
      return searchLocalAirports(keyword, limit);
    }
  }

  async searchFlightOffers(params) {
    const q = new URLSearchParams({
      originLocationCode: params.origin,
      destinationLocationCode: params.destination,
      departureDate: params.departureDate,
      adults: String(params.adults),
      currencyCode: params.currency,
      max: String(params.max || 40),
    });
    if (params.returnDate) q.set('returnDate', params.returnDate);
    if (params.children) q.set('children', String(params.children));
    if (params.infants) q.set('infants', String(params.infants));
    if (params.travelClass && params.travelClass !== 'ECONOMY') q.set('travelClass', params.travelClass);
    if (params.nonStop) q.set('nonStop', 'true');

    const data = await this._request(`/v2/shopping/flight-offers?${q.toString()}`);
    return data.data || [];
  }

  async priceOffer(rawOffer) {
    const data = await this._request('/v1/shopping/flight-offers/pricing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: { type: 'flight-offers-pricing', flightOffers: [rawOffer] },
      }),
    });
    return data.data && data.data.flightOffers && data.data.flightOffers[0]
      ? data.data.flightOffers[0]
      : rawOffer;
  }

  async createFlightOrder({ rawOffer, travelers, email }) {
    const data = await this._request('/v1/booking/flight-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: {
          type: 'flight-order',
          flightOffers: [rawOffer],
          travelers,
          emails: { address: email },
          ticketingAgreement: { option: 'DELAY_TO_CANCEL', delay: '6D' },
        },
      }),
    });
    return data.data;
  }
}

module.exports = { AmadeusClient, AmadeusError };
