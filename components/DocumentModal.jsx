'use client';

import { useEffect } from 'react';
import { closeDocument, fmtDate, fmtDuration, fmtTime, useDocument } from '@/lib/client/ui';

export default function DocumentModal() {
  const docState = useDocument();

  useEffect(() => {
    if (!docState) return;
    const onKey = (e) => { if (e.key === 'Escape') closeDocument(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [docState]);

  if (!docState) return null;
  const { title, doc, isBooking } = docState;
  const offer = doc.offer;
  const legs = offer.itineraries.map((it, idx) => (
    <tr key={idx}>
      <td>{idx === 0 ? 'Aller' : 'Retour'}</td>
      <td>{it.segments.map((s) => `${s.departure.iataCode} ${fmtTime(s.departure.at)} → ${s.arrival.iataCode} ${fmtTime(s.arrival.at)}`).join(' / ')}</td>
      <td>{it.segments.map((s) => s.carrierName).join(', ')}</td>
      <td>{fmtDuration(it.durationMinutes)}</td>
      <td>{it.stops === 0 ? 'Direct' : `${it.stops} escale(s)`}</td>
    </tr>
  ));

  return (
    <div id="documentModal" className="modal" role="dialog" aria-modal="true" aria-labelledby="documentTitle">
      <div className="modal-backdrop" onClick={closeDocument} />
      <div className="modal-panel">
        <div className="modal-header">
          <h2 id="documentTitle">{title}</h2>
          <button type="button" className="icon-btn" onClick={closeDocument} aria-label="Fermer">✕</button>
        </div>
        <div className="modal-body">
          <div className="print-area">
            <h1>{title}</h1>
            <div className="doc-meta">
              Référence : <strong>{doc.reference}</strong> · Émis le {fmtDate(doc.createdAt)} ·{' '}
              {doc.demo ? <strong>DOCUMENT DE DÉMONSTRATION — SANS VALEUR CONTRACTUELLE</strong> : 'Document généré par AéroBillet'}
              {isBooking && doc.pnr ? <> · PNR : <strong>{doc.pnr}</strong></> : null}
            </div>
            <p><strong>Client :</strong> {doc.client.name} — {doc.client.email}{doc.client.phone ? ` — ${doc.client.phone}` : ''}</p>
            <div className="table-scroll">
              <table>
                <thead><tr><th>Trajet</th><th>Horaires</th><th>Compagnie</th><th>Durée</th><th>Escales</th></tr></thead>
                <tbody>{legs}</tbody>
              </table>
            </div>
            {doc.client.notes ? <p><strong>Notes :</strong> {doc.client.notes}</p> : null}
            <div className="doc-total">Montant du billet : {doc.amountFormatted}</div>
            {isBooking ? <p>{doc.message}</p> : null}
            <div className="doc-footer">AéroBillet · Prix TTC incluant taxes et frais · Tarif susceptible de modification jusqu'à émission du billet.</div>
          </div>
        </div>
        <div className="modal-footer">
          <span className="small muted">Vérifiez les informations avant impression ou remise au client.</span>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={closeDocument}>Fermer</button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>Imprimer / PDF</button>
          </div>
        </div>
      </div>
    </div>
  );
}
