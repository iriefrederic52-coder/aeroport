import { fmtDay, fmtDuration, fmtMoney, fmtTime } from '@/lib/client/ui';

export default function OfferSummary({ offer, extraLines = [] }) {
  const first = offer.itineraries[0].segments[0];
  const last = offer.itineraries[0].segments[offer.itineraries[0].segments.length - 1];
  const pax = offer.passengers || 1;
  const cur = offer.price.currency;

  return (
    <>
      <div className="summary-route">{first.departure.iataCode} → {last.arrival.iataCode}</div>
      <div className="muted small">
        {fmtDay(first.departure.at)} · {fmtTime(first.departure.at)} → {fmtTime(last.arrival.at)} ·{' '}
        {fmtDuration(offer.itineraries[0].durationMinutes)} ·{' '}
        {offer.outboundStops === 0 ? 'Direct' : `${offer.outboundStops} escale(s)`}
      </div>
      <div className="summary-price">{fmtMoney(offer.price.total, cur)}</div>
      <div className="muted small">{pax} passager{pax > 1 ? 's' : ''} · taxes incluses</div>
      <div className="summary-line"><span>Montant / pers.</span><strong>{fmtMoney(offer.price.total / pax, cur)}</strong></div>
      {extraLines.map((line, i) => (
        <div className="summary-line" key={i}><span>{line.label}</span><strong>{line.value}</strong></div>
      ))}
    </>
  );
}
