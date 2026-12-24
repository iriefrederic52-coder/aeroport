'use strict';

(() => {
  const A = window.Aero;
  const $ = A.$;

  async function loadRecords() {
    const container = $('#recordsList');
    try {
      const { records } = await A.api('/api/records?limit=30');
      A.state.records = records;
      $('#recordsSubtitle').textContent = records.length
        ? `${records.length} document${records.length > 1 ? 's' : ''} enregistré${records.length > 1 ? 's' : ''}`
        : 'Aucun document pour le moment';
      if (!records.length) {
        container.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">🧾</div>
            <h3>Aucun devis ni réservation</h3>
            <p>Lancez une recherche puis générez un devis client ou une réservation pour les retrouver ici.</p>
            <a class="btn btn-primary" href="recherche.html">Rechercher un vol</a>
          </div>`;
        return;
      }
      container.innerHTML = records.map((r, idx) => {
        const isBooking = r.type !== 'devis';
        const leg = r.offer.itineraries[0].segments;
        const route = `${leg[0].departure.iataCode} → ${leg[leg.length - 1].arrival.iataCode}`;
        const kind = isBooking ? (r.demo ? 'Réservation (démo)' : 'Réservation') : 'Devis client';
        return `
          <article class="record-row">
            <div class="record-main">
              <strong>${A.escapeHtml(r.reference)} · ${kind} · ${A.escapeHtml(route)}</strong>
              <small>${A.escapeHtml(r.client.name)} · ${A.fmtDate(r.createdAt)}${r.pnr ? ` · PNR ${A.escapeHtml(r.pnr)}` : ''} · ${A.escapeHtml(r.offer.airlines.map((a) => a.name).join(', '))}</small>
            </div>
            <div style="display:flex;align-items:center;gap:14px">
              <div class="record-amount">${A.escapeHtml(r.amountFormatted)}</div>
              <button type="button" class="btn btn-secondary btn-sm" data-record-index="${idx}">Voir / imprimer</button>
            </div>
          </article>`;
      }).join('');
      container.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-record-index]');
        if (!btn) return;
        const record = A.state.records[Number(btn.dataset.recordIndex)];
        if (!record) return;
        A.showDocument(record.type === 'devis' ? 'DEVIS DE BILLET D’AVION' : 'CONFIRMATION DE RÉSERVATION', record, record.type !== 'devis');
      });
    } catch (err) {
      container.innerHTML = `<div class="empty-state"><h3>Historique indisponible</h3><p>${A.escapeHtml(err.message)}</p></div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    A.initSharedUI();
    loadRecords();
  });
})();
