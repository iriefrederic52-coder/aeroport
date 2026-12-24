'use strict';

(() => {
  const A = window.Aero;
  const $ = A.$;
  const $$ = A.$$;

  let activeOffer = null;

  function travelerTypes(composition) {
    const types = [];
    const comp = composition || { adults: 1, children: 0, infants: 0 };
    for (let i = 0; i < (comp.adults || 1); i += 1) types.push('Adulte');
    for (let i = 0; i < (comp.children || 0); i += 1) types.push('Enfant');
    for (let i = 0; i < (comp.infants || 0); i += 1) types.push('Bébé');
    return types.length ? types : ['Adulte'];
  }

  function renderTravelerFields(offer) {
    const types = travelerTypes(offer.composition);
    $('#travelerFields').innerHTML = types.map((type, idx) => `
      <fieldset class="fieldset">
        <legend>Passager ${idx + 1} — ${type}</legend>
        <div class="form-grid">
          <div class="field"><label>Prénom *</label><input data-f="firstName" required></div>
          <div class="field"><label>Nom *</label><input data-f="lastName" required></div>
          <div class="field"><label>Date de naissance *</label><input data-f="dateOfBirth" type="date" required></div>
          <div class="field"><label>Genre *</label>
            <select data-f="gender" required><option value="MALE">Masculin</option><option value="FEMALE">Féminin</option></select>
          </div>
          <div class="field"><label>N° de passeport</label><input data-f="passport" placeholder="Obligatoire pour une réservation réelle"></div>
          <div class="field"><label>Expiration passeport</label><input data-f="passportExpiry" type="date"></div>
          <div class="field"><label>Nationalité (code pays)</label><input data-f="nationality" maxlength="2" placeholder="FR" value="FR"></div>
        </div>
      </fieldset>`).join('');
  }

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
      <div class="summary-line"><span>Escales (aller)</span><strong>${offer.outboundStops === 0 ? 'Direct' : offer.outboundStops}</strong></div>
      <div class="summary-line"><span>Source</span><strong>${offer.demo ? 'Démonstration' : 'Amadeus'}</strong></div>`;
  }

  async function init() {
    A.initSharedUI();
    const offer = await A.requireOffer();
    if (!offer) return;
    activeOffer = offer;
    renderSummary(offer);
    renderTravelerFields(offer);

    const notice = $('#bookingNotice');
    notice.textContent = offer.demo
      ? 'Mode démonstration : la réservation sera enregistrée comme simulation, sans paiement ni émission de billet.'
      : 'La réservation sera transmise à Amadeus pour confirmation. Le paiement et l’émission sont gérés séparément.';
    notice.className = `notice ${offer.demo ? '' : 'info'}`;
    notice.classList.remove('hidden');

    $('#bookingForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      A.showError('#bookingError', '');
      A.setButtonLoading($('#bookingSubmit'), true, 'Confirmer la réservation');
      const client = {
        name: $('#bookClientName').value.trim(),
        email: $('#bookClientEmail').value.trim(),
        phone: $('#bookClientPhone').value.trim(),
      };
      const travelers = $$('#travelerFields fieldset').map((fs) => {
        const val = (f) => fs.querySelector(`[data-f="${f}"]`).value;
        const passport = val('passport').trim();
        return {
          firstName: val('firstName'),
          lastName: val('lastName'),
          dateOfBirth: val('dateOfBirth'),
          gender: val('gender'),
          email: client.email,
          phone: { countryCallingCode: '33', number: client.phone.replace(/\D/g, '') },
          document: passport ? {
            documentType: 'PASSPORT',
            number: passport,
            expiryDate: val('passportExpiry'),
            issuanceCountry: 'FR',
            nationality: (val('nationality') || 'FR').toUpperCase(),
          } : {},
        };
      });
      try {
        const data = await A.api('/api/booking', {
          method: 'POST',
          body: JSON.stringify({ offerToken: activeOffer.token, client, travelers }),
        });
        A.showDocument('CONFIRMATION DE RÉSERVATION', data.booking, true);
        A.showBanner(`${data.booking.message} Référence : ${data.booking.reference}.`, data.booking.demo ? 'info' : 'success');
      } catch (err) {
        A.showError('#bookingError', err.message);
      } finally {
        A.setButtonLoading($('#bookingSubmit'), false, 'Confirmer la réservation');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
