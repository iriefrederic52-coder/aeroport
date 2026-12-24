'use strict';

(() => {
  const A = window.Aero;
  const $ = A.$;
  const $$ = A.$$;

  const state = { offers: [], airlineSelection: new Set(), currency: 'EUR' };

  function currentParams() {
    return {
      origin: A.resolveAirportCode($('#origin')),
      destination: A.resolveAirportCode($('#destination')),
      departureDate: $('#departureDate').value,
      returnDate: $('#returnDate').value || null,
      adults: Number($('#adults').value),
      children: Number($('#children').value),
      infants: Number($('#infants').value),
      travelClass: $('#travelClass').value,
      currency: $('#currency').value,
      nonStop: $('#nonStop').checked,
    };
  }

  function setupFilters() {
    const prices = state.offers.map((o) => Number(o.price.total));
    const min = prices.length ? Math.floor(Math.min(...prices)) : 0;
    const max = prices.length ? Math.ceil(Math.max(...prices)) : 0;
    const slider = $('#maxPrice');
    slider.min = min; slider.max = max; slider.value = max;
    $('#maxPriceLabel').textContent = A.fmtMoney(max, state.currency);
    $('input[name="stopsFilter"][value="all"]').checked = true;
    $('#departureWindow').value = 'all';

    const airlineMap = new Map();
    state.offers.forEach((o) => o.airlines.forEach((a) => airlineMap.set(a.code, a.name)));
    $('#airlineFilters').innerHTML = [...airlineMap.entries()].map(([code, name]) => `
      <label class="checkbox-label">
        <input type="checkbox" value="${A.escapeHtml(code)}" class="airline-check" checked>
        <span>${A.escapeHtml(name)} (${A.escapeHtml(code)})</span>
      </label>`).join('');
    state.airlineSelection = new Set(airlineMap.keys());
    $$('.airline-check').forEach((cb) => cb.addEventListener('change', () => {
      if (cb.checked) state.airlineSelection.add(cb.value);
      else state.airlineSelection.delete(cb.value);
      renderOffers();
    }));
  }

  function getFilteredOffers() {
    const maxPrice = Number($('#maxPrice').value);
    const stops = $('input[name="stopsFilter"]:checked').value;
    const windowVal = $('#departureWindow').value;
    const sort = $('#sortSelect').value;
    const list = state.offers.filter((offer) => {
      if (Number(offer.price.total) > maxPrice) return false;
      if (stops !== 'all' && offer.outboundStops > Number(stops)) return false;
      if (!offer.airlines.some((a) => state.airlineSelection.has(a.code))) return false;
      if (windowVal !== 'all') {
        const hour = new Date(offer.itineraries[0].segments[0].departure.at).getUTCHours();
        if (windowVal === 'morning' && (hour < 5 || hour >= 12)) return false;
        if (windowVal === 'afternoon' && (hour < 12 || hour >= 18)) return false;
        if (windowVal === 'evening' && hour < 18) return false;
      }
      return true;
    });
    const departTime = (o) => Date.parse(`${o.itineraries[0].segments[0].departure.at}Z`);
    const arriveTime = (o) => {
      const segs = o.itineraries[0].segments;
      return Date.parse(`${segs[segs.length - 1].arrival.at}Z`);
    };
    const comparators = {
      'price-asc': (a, b) => a.price.total - b.price.total,
      'price-desc': (a, b) => b.price.total - a.price.total,
      'duration-asc': (a, b) => a.totalDurationMinutes - b.totalDurationMinutes,
      'departure-asc': (a, b) => departTime(a) - departTime(b),
      'arrival-asc': (a, b) => arriveTime(a) - arriveTime(b),
    };
    return list.sort(comparators[sort] || comparators['price-asc']);
  }

  function renderLeg(leg) {
    const first = leg.segments[0];
    const last = leg.segments[leg.segments.length - 1];
    const stopText = leg.stops === 0
      ? '<span class="chip chip-green">Direct</span>'
      : `<span class="chip chip-amber">${leg.stops} escale${leg.stops > 1 ? 's' : ''} · ${A.escapeHtml(leg.layovers.map((l) => l.iataCode).join(', '))}</span>`;
    return `
      <div class="leg">
        <div class="leg-point"><span class="leg-time">${A.fmtTime(first.departure.at)}</span><span class="leg-code">${A.escapeHtml(first.departure.iataCode)}</span></div>
        <div class="leg-line"><div class="leg-duration">${A.fmtDuration(leg.durationMinutes)}</div><div class="leg-bar"></div><div>${stopText}</div></div>
        <div class="leg-point" style="text-align:right"><span class="leg-time">${A.fmtTime(last.arrival.at)}</span><span class="leg-code">${A.escapeHtml(last.arrival.iataCode)}</span></div>
      </div>`;
  }

  function renderOffers() {
    const list = getFilteredOffers();
    const container = $('#offersList');
    if (!list.length) {
      const noResults = !state.offers.length;
      container.innerHTML = noResults
        ? `<div class="empty-state"><div class="empty-icon">✈</div><h3>Aucun vol trouvé pour cette recherche</h3><p>Essayez d'autres dates, un autre aéroport ou autorisez les escales.</p><a class="btn btn-secondary" href="index.html">Nouvelle recherche</a></div>`
        : `<div class="empty-state"><div class="empty-icon">🔎</div><h3>Aucune offre ne correspond à vos filtres</h3><p>Élargissez le prix maximum ou réinitialisez les filtres.</p><button type="button" id="emptyReset" class="btn btn-secondary">Réinitialiser les filtres</button></div>`;
      const btn = $('#emptyReset');
      if (btn) btn.addEventListener('click', () => { setupFilters(); renderOffers(); });
      return;
    }
    container.innerHTML = list.map((offer) => {
      const mainAirline = offer.airlines[0] || { code: '', name: '' };
      const perPax = Number(offer.passengers) || 1;
      const perPerson = Number(offer.price.total) / perPax;
      return `
        <article class="offer-card">
          <div>
            <div class="offer-top">
              <span class="airline-chip"><span class="airline-code">${A.escapeHtml(mainAirline.code)}</span>${A.escapeHtml(mainAirline.name)}</span>
              <span class="chip ${offer.outboundStops === 0 ? 'chip-green' : 'chip-amber'}">${offer.outboundStops === 0 ? 'Vol direct' : `${offer.outboundStops} escale${offer.outboundStops > 1 ? 's' : ''}`}</span>
              ${offer.itineraries.length > 1 ? '<span class="chip chip-blue">Aller-retour</span>' : ''}
              ${offer.demo ? '<span class="chip chip-demo">Démo</span>' : ''}
            </div>
            ${offer.itineraries.map(renderLeg).join('')}
          </div>
          <div class="offer-side">
            <div>
              <div class="price-label">Montant du billet</div>
              <div class="price-amount">${A.fmtMoney(offer.price.total, offer.price.currency)}</div>
              <div class="price-sub">${perPax} passager${perPax > 1 ? 's' : ''} · ${A.fmtMoney(perPerson, offer.price.currency)} / pers. · taxes incluses</div>
            </div>
            <div class="offer-actions">
              <a class="btn btn-secondary btn-sm" href="vol.html" data-go="vol" data-id="${A.escapeHtml(offer.id)}">Détail</a>
              <a class="btn btn-ghost btn-sm" href="devis.html" data-go="devis" data-id="${A.escapeHtml(offer.id)}">Devis</a>
              <a class="btn btn-primary btn-sm" href="reservation.html" data-go="reservation" data-id="${A.escapeHtml(offer.id)}">Réserver</a>
            </div>
          </div>
        </article>`;
    }).join('');

    $$('[data-go]', container).forEach((el) => el.addEventListener('click', (e) => {
      const offer = state.offers.find((o) => o.id === el.dataset.id);
      if (!offer) return;
      e.preventDefault();
      A.setSelectedOffer(offer);
      window.location.href = el.getAttribute('href');
    }));
  }

  async function runSearch(e) {
    if (e) e.preventDefault();
    A.showError('#searchError', '');
    const params = currentParams();
    if (!params.origin || !params.destination) {
      A.showError('#searchError', 'Sélectionnez un aéroport dans la liste de suggestions ou saisissez un code IATA à 3 lettres.');
      return;
    }
    A.setButtonLoading($('#searchBtn'), true, 'Rechercher les billets');
    $('#resultsSection').classList.add('hidden');
    $('#offersList').innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    $('#resultsSection').classList.remove('hidden');
    $('#resultsTitle').textContent = `${params.origin} → ${params.destination}`;
    $('#resultsSubtitle').textContent = 'Recherche des meilleures offres en cours…';
    try {
      const data = await A.api('/api/search', { method: 'POST', body: JSON.stringify(params) });
      state.offers = data.offers;
      state.currency = data.currency;
      setupFilters();
      const pax = params.adults + params.children + params.infants;
      $('#resultsSubtitle').textContent = `${data.total} offre${data.total > 1 ? 's' : ''} · ${pax} passager${pax > 1 ? 's' : ''} · ${data.demo ? 'tarifs de démonstration' : 'tarifs Amadeus'} · taxes incluses`;
      renderOffers();
    } catch (err) {
      $('#resultsSubtitle').textContent = '';
      $('#offersList').innerHTML = `<div class="empty-state"><h3>Recherche impossible</h3><p>${A.escapeHtml(err.message)}</p></div>`;
    } finally {
      A.setButtonLoading($('#searchBtn'), false, 'Rechercher les billets');
    }
  }

  function init() {
    A.initSharedUI();
    const form = $('#searchForm');
    const params = A.readQueryParams();
    A.fillSearchForm(form, params);

    const dep = $('#departureDate');
    const ret = $('#returnDate');
    dep.min = A.isoDatePlusDays(0);
    ret.min = dep.value || A.isoDatePlusDays(0);
    dep.addEventListener('change', () => { ret.min = dep.value || A.isoDatePlusDays(0); });

    A.setupAutocomplete($('#origin'), $('#originSuggestions'));
    A.setupAutocomplete($('#destination'), $('#destinationSuggestions'));
    $('#swapBtn').addEventListener('click', () => {
      const o = $('#origin').value, oc = $('#origin').dataset.code;
      $('#origin').value = $('#destination').value;
      if ($('#destination').dataset.code) $('#origin').dataset.code = $('#destination').dataset.code;
      else delete $('#origin').dataset.code;
      $('#destination').value = o;
      if (oc) $('#destination').dataset.code = oc;
      else delete $('#destination').dataset.code;
    });

    form.addEventListener('submit', runSearch);
    $('#sortSelect').addEventListener('change', renderOffers);
    $('#maxPrice').addEventListener('input', (e) => {
      $('#maxPriceLabel').textContent = A.fmtMoney(e.target.value, state.currency);
      renderOffers();
    });
    $$('input[name="stopsFilter"]').forEach((el) => el.addEventListener('change', renderOffers));
    $('#departureWindow').addEventListener('change', renderOffers);
    $('#resetFilters').addEventListener('click', () => { setupFilters(); renderOffers(); });

    runSearch();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
