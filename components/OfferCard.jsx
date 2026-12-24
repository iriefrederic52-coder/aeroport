'use client';

import Link from 'next/link';
import { fmtDuration, fmtMoney, fmtTime, setSelectedOffer } from '@/lib/client/ui';

function RenderLeg({ leg }) {
  const first = leg.segments[0];
  const last = leg.segments[leg.segments.length - 1];
  return (
    <div className="leg">
      <div className="leg-point">
        <span className="leg-time">{fmtTime(first.departure.at)}</span>
        <span className="leg-code">{first.departure.iataCode}</span>
      </div>
      <div className="leg-line">
        <div className="leg-duration">{fmtDuration(leg.durationMinutes)}</div>
        <div className="leg-bar">
          <span className="leg-plane" aria-hidden="true">✈</span>
        </div>
        <div>
          {leg.stops === 0
            ? <span className="chip chip-green">Direct</span>
            : <span className="chip chip-amber">{leg.stops} escale{leg.stops > 1 ? 's' : ''} · {leg.layovers.map((l) => l.iataCode).join(', ')}</span>}
        </div>
      </div>
      <div className="leg-point" style={{ textAlign: 'right' }}>
        <span className="leg-time">{fmtTime(last.arrival.at)}</span>
        <span className="leg-code">{last.arrival.iataCode}</span>
      </div>
    </div>
  );
}

export default function OfferCard({ offer }) {
  const mainAirline = offer.airlines[0] || { code: '', name: '' };
  const perPax = Number(offer.passengers) || 1;
  const perPerson = Number(offer.price.total) / perPax;
  const select = () => setSelectedOffer(offer);

  return (
    <article className="offer-card">
      <div>
        <div className="offer-top">
          <span className="airline-chip"><span className="airline-code">{mainAirline.code}</span>{mainAirline.name}</span>
          <span className={`chip ${offer.outboundStops === 0 ? 'chip-green' : 'chip-amber'}`}>
            {offer.outboundStops === 0 ? 'Vol direct' : `${offer.outboundStops} escale${offer.outboundStops > 1 ? 's' : ''}`}
          </span>
          {offer.itineraries.length > 1 ? <span className="chip chip-blue">Aller-retour</span> : null}
          {offer.demo ? <span className="chip chip-demo">Démo</span> : null}
        </div>
        {offer.itineraries.map((leg, i) => <RenderLeg key={i} leg={leg} />)}
      </div>
      <div className="offer-side">
        <div>
          <div className="price-label">Montant du billet</div>
          <div className="price-amount">{fmtMoney(offer.price.total, offer.price.currency)}</div>
          <div className="price-sub">
            {perPax} passager{perPax > 1 ? 's' : ''} · {fmtMoney(perPerson, offer.price.currency)} / pers. · taxes incluses
          </div>
        </div>
        <div className="offer-actions">
          <Link className="btn btn-secondary btn-sm" href="/vol" onClick={select}>Détail</Link>
          <Link className="btn btn-ghost btn-sm" href="/devis" onClick={select}>Devis</Link>
          <Link className="btn btn-primary btn-sm" href="/reservation" onClick={select}>Réserver</Link>
        </div>
      </div>
    </article>
  );
}
