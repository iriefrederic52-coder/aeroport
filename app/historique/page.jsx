'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, fmtDate, showDocument } from '@/lib/client/ui';

export default function HistoriquePage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/records?limit=30')
      .then((data) => setRecords(data.records || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <Link className="back-link" href="/">← Accueil</Link>
          <h1>Mes devis &amp; réservations</h1>
          <p>Retrouvez les documents générés et ré-imprimez un devis ou une confirmation à tout moment.</p>
        </div>
      </section>

      <main className="container page-content">
        <div className="results-header">
          <div>
            <h2>Historique récent</h2>
            <p className="muted">
              {loading ? 'Chargement…' : error ? 'Historique indisponible' : records.length
                ? `${records.length} document${records.length > 1 ? 's' : ''} enregistré${records.length > 1 ? 's' : ''}`
                : 'Aucun document pour le moment'}
            </p>
          </div>
          <Link href="/recherche" className="btn btn-primary">Nouvelle recherche</Link>
        </div>

        <div className="records-list">
          {loading ? <div className="skeleton" /> : error ? (
            <div className="empty-state"><h3>Historique indisponible</h3><p>{error}</p></div>
          ) : !records.length ? (
            <div className="empty-state">
              <div className="empty-icon">🧾</div>
              <h3>Aucun devis ni réservation</h3>
              <p>Lancez une recherche puis générez un devis client ou une réservation pour les retrouver ici.</p>
              <Link className="btn btn-primary" href="/recherche">Rechercher un vol</Link>
            </div>
          ) : records.map((r) => {
            const isBooking = r.type !== 'devis';
            const leg = r.offer.itineraries[0].segments;
            const route = `${leg[0].departure.iataCode} → ${leg[leg.length - 1].arrival.iataCode}`;
            const kind = isBooking ? (r.demo ? 'Réservation (démo)' : 'Réservation') : 'Devis client';
            return (
              <article className="record-row" key={r.reference}>
                <div className="record-main">
                  <strong>{r.reference} · {kind} · {route}</strong>
                  <small>
                    {r.client.name} · {fmtDate(r.createdAt)}
                    {r.pnr ? ` · PNR ${r.pnr}` : ''} · {r.offer.airlines.map((a) => a.name).join(', ')}
                  </small>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div className="record-amount">{r.amountFormatted}</div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => showDocument(r.type === 'devis' ? 'DEVIS DE BILLET D’AVION' : 'CONFIRMATION DE RÉSERVATION', r, r.type !== 'devis')}
                  >
                    Voir / imprimer
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </>
  );
}
