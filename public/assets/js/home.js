'use strict';

(() => {
  const A = window.Aero;
  const $ = A.$;

  function init() {
    A.initSharedUI();
    const form = $('#homeSearchForm');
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

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const origin = A.resolveAirportCode($('#origin'));
      const destination = A.resolveAirportCode($('#destination'));
      if (!origin || !destination) {
        A.showError('#searchError', 'Sélectionnez un aéroport dans la liste de suggestions ou saisissez un code IATA à 3 lettres (ex. CDG, JFK).');
        return;
      }
      const q = new URLSearchParams({
        origin, destination,
        departureDate: dep.value,
        adults: $('#adults').value,
        children: $('#children').value,
        infants: $('#infants').value,
        travelClass: $('#travelClass').value,
        currency: $('#currency').value,
        nonStop: $('#nonStop').checked ? 'true' : 'false',
      });
      if (ret.value) q.set('returnDate', ret.value);
      window.location.href = `recherche.html?${q.toString()}`;
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
