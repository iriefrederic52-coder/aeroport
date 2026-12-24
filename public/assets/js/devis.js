'use strict';

(() => {
  const A = window.Aero;
  const $ = A.$;

  function renderSummary(offer) {
    const pax = offer.passengers || 1;
    const first = offer.itineraries[0].segments[0];
    const last = offer.itineraries[0].segments[offer.itineraries[0].segments.length - 1];
    $('#summaryContent').innerHTML = `
      <div class="summary-route">${A.escapeHtml(first.departure.iataCode)} → ${A.escapeHtml(last.arrival.iataCode)}</div>
      <div class="muted small">${A.fmtDay(first.departure.at)} · ${A.fmtTime(first.departure.at)} → ${A.fmtTime(last.arrival.at)}</div>
      <div class="summary-price">${A.fmtMoney(offer.price.total, offer.price.currency)}</div>
      <div class="muted small">${pax} passager${pax > 1 ? 's' : ''} · taxes incluses</div>
      <div class="summary-line"><span>Montant / pers.</span><strong>${A.fmtMoney(offer.price.total / pax, offer.price.currency)}</strong></div>
      <div class="summary-line"><span>Aller-retour</span><strong>${offer.itineraries.length > 1 ? 'Oui' : 'Non'}</strong></div>
      <div class="summary-line"><span>Escales (aller)</span><strong>${offer.outboundStops === 0 ? 'Direct' : offer.outboundStops}</strong></div>`;
  }

  async function init() {
    A.initSharedUI();
    const offer = await A.requireOffer();
    if (!offer) return;
    renderSummary(offer);

    $('#quoteForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      A.showError('#quoteError', '');
      A.setButtonLoading($('#quoteSubmit'), true, 'Générer le devis');
      try {
        const data = await A.api('/api/quote', {
          method: 'POST',
          body: JSON.stringify({
            offerToken: offer.token,
            client: {
              name: $('#quoteClientName').value.trim(),
              email: $('#quoteClientEmail').value.trim(),
              phone: $('#quoteClientPhone').value.trim(),
              notes: $('#quoteClientNotes').value.trim(),
            },
          }),
        });
        A.showDocument('DEVIS DE BILLET D’AVION', data.quote, false);
        A.showBanner(`Devis ${data.quote.reference} généré — montant : ${data.quote.amountFormatted}.`, 'success');
      } catch (err) {
        A.showError('#quoteError', err.message);
      } finally {
        A.setButtonLoading($('#quoteSubmit'), false, 'Générer le devis');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
