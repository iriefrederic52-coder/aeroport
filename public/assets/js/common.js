'use strict';

window.Aero = (() => {
  const OFFER_KEY = 'aerobillet_selected_offer';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const state = { config: null, currency: 'EUR', records: [] };

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[c]);
  }

  function fmtMoney(amount, currency = state.currency) {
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

  function fmtTime(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '--:--' : d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
  }

  function fmtDay(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', timeZone: 'UTC' });
  }

  function fmtDate(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function fmtDuration(minutes) {
    const m = Math.max(0, Math.round(Number(minutes) || 0));
    return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
  }

  function isoDatePlusDays(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  async function api(path, options = {}) {
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    let data = {};
    try { data = await res.json(); } catch { /* corps vide */ }
    if (!res.ok) throw new Error(data.error || `Erreur HTTP ${res.status}`);
    return data;
  }

  function showError(selector, message) {
    const el = typeof selector === 'string' ? $(selector) : selector;
    if (!el) return;
    el.textContent = message || '';
    el.classList.toggle('hidden', !message);
  }

  function setButtonLoading(btn, loading, label) {
    if (!btn) return;
    btn.disabled = loading;
    const text = $('.btn-label', btn);
    if (text) text.textContent = loading ? 'Veuillez patienter…' : label;
    btn.dataset.loading = loading ? '1' : '';
  }

  function showBanner(message, kind = 'info') {
    const el = $('#globalNotice .notice');
    if (!el) return;
    el.textContent = message;
    el.className = `notice ${kind}`;
    el.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- Offre sélectionnée (partagée entre les pages) ---------- */
  function setSelectedOffer(offer) {
    try {
      sessionStorage.setItem(OFFER_KEY, JSON.stringify({ token: offer.token, offerId: offer.id }));
    } catch { /* sessionStorage indisponible */ }
  }

  async function resolveSelectedOffer() {
    let raw = null;
    try { raw = JSON.parse(sessionStorage.getItem(OFFER_KEY) || 'null'); } catch { /* ignoré */ }
    if (!raw || !raw.token) return null;
    try {
      const data = await api('/api/offers/resolve', {
        method: 'POST',
        body: JSON.stringify({ offerToken: raw.token }),
      });
      setSelectedOffer(data.offer);
      return data.offer;
    } catch {
      return null;
    }
  }

  function requireOffer() {
    return resolveSelectedOffer().then((offer) => {
      if (!offer) {
        window.location.href = 'recherche.html';
        return null;
      }
      return offer;
    });
  }

  /* ---------- Autocomplétion ---------- */
  function setupAutocomplete(input, list) {
    let timer = null;
    let items = [];
    let activeIndex = -1;

    function hide() {
      list.hidden = true;
      list.innerHTML = '';
      activeIndex = -1;
    }

    function choose(item) {
      input.value = `${item.city} (${item.code})`;
      input.dataset.code = item.code;
      hide();
    }

    async function fetchSuggestions(query) {
      try {
        const data = await api(`/api/airports?q=${encodeURIComponent(query)}&limit=8`);
        items = data.locations || [];
        activeIndex = -1;
        if (!items.length || document.activeElement !== input) { hide(); return; }
        list.innerHTML = items.map((loc, i) => `
          <div class="suggestion" data-index="${i}">
            <div><strong>${escapeHtml(loc.name)}</strong><br><small>${escapeHtml(loc.city)}${loc.country ? `, ${escapeHtml(loc.country)}` : ''}</small></div>
            <code>${escapeHtml(loc.code)}</code>
          </div>`).join('');
        list.hidden = false;
      } catch { hide(); }
    }

    input.addEventListener('input', () => {
      delete input.dataset.code;
      clearTimeout(timer);
      const query = input.value.trim();
      if (query.length < 2) { hide(); return; }
      timer = setTimeout(() => fetchSuggestions(query), 180);
    });
    input.addEventListener('focus', () => {
      if (input.value.trim().length >= 2 && !input.dataset.code) fetchSuggestions(input.value.trim());
    });
    input.addEventListener('keydown', (e) => {
      if (list.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        activeIndex = e.key === 'ArrowDown'
          ? Math.min(items.length - 1, activeIndex + 1)
          : Math.max(0, activeIndex - 1);
        $$('.suggestion', list).forEach((el, i) => el.classList.toggle('active', i === activeIndex));
      } else if (e.key === 'Enter' && activeIndex >= 0) {
        e.preventDefault();
        choose(items[activeIndex]);
      } else if (e.key === 'Escape') {
        hide();
      }
    });
    list.addEventListener('mousedown', (e) => {
      const row = e.target.closest('.suggestion');
      if (!row) return;
      e.preventDefault();
      choose(items[Number(row.dataset.index)]);
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest(`#${input.id}`) && !e.target.closest(`#${list.id}`)) hide();
    });
  }

  function resolveAirportCode(input) {
    const value = input.value.trim();
    if (input.dataset.code) return input.dataset.code.toUpperCase();
    const paren = value.match(/\(([A-Za-z]{3})\)\s*$/);
    if (paren) return paren[1].toUpperCase();
    if (/^[A-Za-z]{3}$/.test(value)) return value.toUpperCase();
    return '';
  }

  function defaultSearchParams() {
    return {
      origin: 'CDG', destination: 'JFK',
      departureDate: isoDatePlusDays(7), returnDate: '',
      adults: 1, children: 0, infants: 0,
      travelClass: 'ECONOMY', currency: 'EUR', nonStop: false,
    };
  }

  function readQueryParams() {
    const q = new URLSearchParams(window.location.search);
    const defaults = defaultSearchParams();
    const out = { ...defaults };
    ['origin', 'destination', 'departureDate', 'returnDate', 'travelClass', 'currency'].forEach((k) => {
      if (!q.get(k)) return;
      const keepCase = k === 'departureDate' || k === 'returnDate' || k === 'travelClass';
      out[k] = keepCase ? q.get(k) : q.get(k).toUpperCase();
    });
    ['adults', 'children', 'infants'].forEach((k) => {
      if (q.has(k) && /^\d+$/.test(q.get(k))) out[k] = Number(q.get(k));
    });
    out.nonStop = q.get('nonStop') === 'true' || q.get('nonStop') === '1';
    return out;
  }

  function fillSearchForm(form, params) {
    const origin = $('#origin', form);
    const dest = $('#destination', form);
    origin.value = params.origin;
    origin.dataset.code = params.origin;
    dest.value = params.destination;
    dest.dataset.code = params.destination;
    $('#departureDate', form).value = params.departureDate;
    $('#returnDate', form).value = params.returnDate || '';
    $('#adults', form).value = String(params.adults || 1);
    $('#children', form).value = String(params.children || 0);
    $('#infants', form).value = String(params.infants || 0);
    $('#travelClass', form).value = params.travelClass || 'ECONOMY';
    $('#currency', form).value = params.currency || 'EUR';
    $('#nonStop', form).checked = Boolean(params.nonStop);
  }

  /* ---------- Composant document imprimable ---------- */
  function mountDocumentModal() {
    if ($('#documentModal')) return;
    const el = document.createElement('div');
    el.id = 'documentModal';
    el.className = 'modal hidden';
    el.innerHTML = `
      <div class="modal-backdrop" data-close="documentModal"></div>
      <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="documentTitle">
        <div class="modal-header">
          <h2 id="documentTitle">Document client</h2>
          <button type="button" class="icon-btn" data-close="documentModal" aria-label="Fermer">✕</button>
        </div>
        <div class="modal-body"><div id="printArea" class="print-area"></div></div>
        <div class="modal-footer">
          <span class="small muted">Vérifiez les informations avant impression ou remise au client.</span>
          <div class="form-actions">
            <button type="button" class="btn btn-ghost" data-close="documentModal">Fermer</button>
            <button type="button" id="printDocBtn" class="btn btn-primary">Imprimer / PDF</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) el.classList.add('hidden');
      if (e.target.closest('#printDocBtn')) window.print();
    });
  }

  function showDocument(title, doc, isBooking) {
    mountDocumentModal();
    $('#documentTitle').textContent = title;
    const offer = doc.offer;
    const legs = offer.itineraries.map((it, idx) => `
      <tr>
        <td>${idx === 0 ? 'Aller' : 'Retour'}</td>
        <td>${escapeHtml(it.segments.map((s) => `${s.departure.iataCode} ${fmtTime(s.departure.at)} → ${s.arrival.iataCode} ${fmtTime(s.arrival.at)}`).join(' / '))}</td>
        <td>${escapeHtml(it.segments.map((s) => s.carrierName).join(', '))}</td>
        <td>${fmtDuration(it.durationMinutes)}</td>
        <td>${it.stops === 0 ? 'Direct' : `${it.stops} escale(s)`}</td>
      </tr>`).join('');

    $('#printArea').innerHTML = `
      <h1>${escapeHtml(title)}</h1>
      <div class="doc-meta">
        Référence : <strong>${escapeHtml(doc.reference)}</strong> ·
        Émis le ${fmtDate(doc.createdAt)} ·
        ${doc.demo ? '<strong>DOCUMENT DE DÉMONSTRATION — SANS VALEUR CONTRACTUELLE</strong>' : 'Document généré par AéroBillet'}
        ${isBooking && doc.pnr ? ` · PNR : <strong>${escapeHtml(doc.pnr)}</strong>` : ''}
      </div>
      <p><strong>Client :</strong> ${escapeHtml(doc.client.name)} — ${escapeHtml(doc.client.email)}${doc.client.phone ? ` — ${escapeHtml(doc.client.phone)}` : ''}</p>
      <table>
        <thead><tr><th>Trajet</th><th>Horaires</th><th>Compagnie</th><th>Durée</th><th>Escales</th></tr></thead>
        <tbody>${legs}</tbody>
      </table>
      ${doc.client.notes ? `<p><strong>Notes :</strong> ${escapeHtml(doc.client.notes)}</p>` : ''}
      <div class="doc-total">Montant du billet : ${escapeHtml(doc.amountFormatted)}</div>
      ${isBooking ? `<p>${escapeHtml(doc.message || '')}</p>` : ''}
      <div class="doc-footer">AéroBillet · Prix TTC incluant taxes et frais · Tarif susceptible de modification jusqu'à émission du billet.</div>`;
    $('#documentModal').classList.remove('hidden');
  }

  /* ---------- Initialisation commune ---------- */
  async function initSharedUI() {
    mountDocumentModal();
    const toggle = $('#menuToggle');
    const nav = $('#nav');
    if (toggle && nav) toggle.addEventListener('click', () => nav.classList.toggle('open'));
    const page = window.location.pathname.split('/').pop() || 'index.html';
    $$('#nav a').forEach((a) => {
      if (a.getAttribute('href') === page) a.classList.add('active');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') $('#documentModal').classList.add('hidden');
    });
    try {
      const cfg = await api('/api/config');
      state.config = cfg;
      state.currency = cfg.currency;
      const badge = $('#providerBadge');
      if (badge) {
        badge.className = `badge ${cfg.demoMode ? 'badge-demo' : 'badge-live'}`;
        badge.textContent = cfg.demoMode ? 'Mode démonstration' : 'API Amadeus connectée';
      }
      const notice = $('#globalNotice .notice');
      if (notice && cfg.demoMode) notice.textContent = cfg.notice;
      const footer = $('#footerProvider');
      if (footer) footer.textContent = cfg.demoMode ? 'Données de démonstration' : `Source : ${cfg.host}`;
    } catch {
      showError('#globalNotice .notice', 'Serveur indisponible : démarrez l’application avec « node server.js » ou déployez sur Vercel.');
    }
  }

  return {
    $, $$, state, escapeHtml, fmtMoney, fmtTime, fmtDay, fmtDate, fmtDuration,
    isoDatePlusDays, api, showError, setButtonLoading, showBanner,
    setSelectedOffer, resolveSelectedOffer, requireOffer,
    setupAutocomplete, resolveAirportCode, defaultSearchParams, readQueryParams, fillSearchForm,
    mountDocumentModal, showDocument, initSharedUI,
  };
})();
