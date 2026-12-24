'use strict';

(() => {
  const A = window.Aero;
  const $ = A.$;

  function baggageText(fare) {
    if (!fare) return 'Non communiqué par le transporteur';
    const parts = [];
    const checked = fare.checkedBags;
    if (checked && typeof checked.quantity === 'number') {
      parts.push(`${checked.quantity} bagage${checked.quantity > 1 ? 's' : ''} en soute`);
    } else if (checked && checked.weight) {
      parts.push(`${checked.weight} kg en soute`);
    } else {
      parts.push('Bagage en soute non inclus');
    }
    const cabin = fare.handBags;
    if (cabin && typeof cabin.quantity === 'number') {
      parts.push(`${cabin.quantity} bagage${cabin.quantity > 1 ? 's' : ''} à main`);
    }
    return parts.join(' · ');
  }

  function renderItinerary(it, idx) {
    const label = idx === 0 ? 'Aller' : `Retour ${idx}`;
    return `
      <div class="timeline-leg">
        <div class="offer-top" style="margin-bottom:12px">
          <span class="chip chip-blue">${label}</span>
          <span class="chip ${it.stops === 0 ? 'chip-green' : 'chip-amber'}">${it.stops === 0 ? 'Direct' : `${it.stops} escale${it.stops > 1 ? 's' : ''}`}</span>
          <span class="muted small">Durée totale ${A.fmtDuration(it.durationMinutes)}</span>
        </div>
        ${it.segments.map((s, i) => `
          ${i > 0 ? `<div class="timeline-stop">Escale à ${A.escapeHtml(it.layovers[i - 1].iataCode)} · ${A.fmtDuration(it.layovers[i - 1].durationMinutes)}</div>` : ''}
          <div class="segment-row">
            <div>
              <div class="time">${A.fmtTime(s.departure.at)}</div>
              <div class="code">${A.escapeHtml(s.departure.iataCode)}${s.departure.terminal ? ` · T${A.escapeHtml(s.departure.terminal)}` : ''}</div>
            </div>
            <div class="segment-meta">
              <strong>${A.escapeHtml(s.carrierName)} · ${A.escapeHtml(s.carrierCode)}${A.escapeHtml(s.number)}</strong>
              <span>${A.fmtDuration(s.durationMinutes)}${s.aircraft ? ` · ${A.escapeHtml(s.aircraft)}` : ''}</span>
            </div>
            <div style="text-align:right">
              <div class="time">${A.fmtTime(s.arrival.at)}</div>
              <div class="code">${A.escapeHtml(s.arrival.iataCode)}${s.arrival.terminal ? ` · T${A.escapeHtml(s.arrival.terminal)}` : ''}</div>
            </div>
          </div>`).join('')}
      </div>`;
  }

  function renderOffer(offer) {
    const cur = offer.price.currency;
    const pax = offer.passengers || 1;
    const taxes = offer.price.taxes || [];
    const taxTotal = taxes.reduce((s, t) => s + Number(t.amount || 0), 0);
    const displayTaxes = taxTotal > 0 ? taxTotal : Math.max(0, offer.price.total - offer.price.base);

    $('#detailSubtitle').textContent =
      `${offer.itineraries[0].segments[0].departure.iataCode} → ${offer.itineraries[0].segments[offer.itineraries[0].segments.length - 1].arrival.iataCode} · ` +
      `${offer.itineraries.length > 1 ? 'Aller-retour' : 'Aller simple'} · ${pax} passager${pax > 1 ? 's' : ''}` +
      (offer.demo ? ' · Offre de démonstration' : ' · Offre Amadeus');

    $('#timeline').innerHTML = offer.itineraries.map(renderItinerary).join('');

    $('#fareBreakdown').innerHTML = `
      <div class="price-line"><span>Tarif de base (${pax} passager${pax > 1 ? 's' : ''})</span><strong>${A.fmtMoney(offer.price.base, cur)}</strong></div>
      <div class="price-line"><span>Taxes et frais</span><strong>${A.fmtMoney(displayTaxes, cur)}</strong></div>
      <div class="price-line total"><span>Montant total du billet</span><span>${A.fmtMoney(offer.price.total, cur)}</span></div>
      <div class="price-line"><span class="muted">Soit par passager</span><span>${A.fmtMoney(offer.price.total / pax, cur)}</span></div>`;
    $('#fareHint').textContent = 'Prix TTC affiché, taxes et frais inclus. Le tarif définitif est confirmé lors de la réservation.';

    $('#extraInfo').innerHTML = `
      <div class="price-line"><span>Compagnies</span><strong>${A.escapeHtml(offer.airlines.map((a) => `${a.name} (${a.code})`).join(', '))}</strong></div>
      <div class="price-line"><span>Bagages estimés</span><strong>${A.escapeHtml(baggageText(offer.fare))}</strong></div>
      <div class="price-line"><span>Durée cumulée</span><strong>${A.fmtDuration(offer.totalDurationMinutes)}</strong></div>
      <div class="price-line"><span>Référence de l'offre</span><strong>${A.escapeHtml(offer.id)}</strong></div>
      ${offer.fare && offer.fare.cabin ? `<div class="price-line"><span>Classe tarifaire</span><strong>${A.escapeHtml(offer.fare.cabin)}</strong></div>` : ''}`;

    $('#summaryContent').innerHTML = `
      <div class="summary-route">${A.escapeHtml(offer.itineraries[0].segments[0].departure.iataCode)} → ${A.escapeHtml(offer.itineraries[0].segments[offer.itineraries[0].segments.length - 1].arrival.iataCode)}</div>
      <div class="muted small">${A.fmtDay(offer.itineraries[0].segments[0].departure.at)} · ${A.fmtDuration(offer.itineraries[0].durationMinutes)} · ${offer.outboundStops === 0 ? 'Direct' : `${offer.outboundStops} escale(s)`}</div>
      <div class="summary-price">${A.fmtMoney(offer.price.total, cur)}</div>
      <div class="muted small">${pax} passager${pax > 1 ? 's' : ''} · taxes incluses</div>
      <div class="summary-line"><span>Montant / pers.</span><strong>${A.fmtMoney(offer.price.total / pax, cur)}</strong></div>
      <div class="summary-line"><span>Source</span><strong>${offer.demo ? 'Démonstration' : 'Amadeus'}</strong></div>`;
  }

  async function init() {
    A.initSharedUI();
    const offer = await A.requireOffer();
    if (!offer) return;
    renderOffer(offer);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
