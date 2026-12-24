import { fmtDuration, fmtTime } from '@/lib/client/ui';

export default function ItineraryTimeline({ itineraries }) {
  return (
    <div className="timeline">
      {itineraries.map((it, idx) => (
        <div key={idx} className="timeline-leg">
          <div className="offer-top" style={{ marginBottom: '12px' }}>
            <span className="chip chip-blue">{idx === 0 ? 'Aller' : `Retour ${idx}`}</span>
            <span className={`chip ${it.stops === 0 ? 'chip-green' : 'chip-amber'}`}>
              {it.stops === 0 ? 'Direct' : `${it.stops} escale${it.stops > 1 ? 's' : ''}`}
            </span>
            <span className="muted small">Durée totale {fmtDuration(it.durationMinutes)}</span>
          </div>
          {it.segments.map((s, i) => (
            <div key={i}>
              {i > 0 ? (
                <div className="timeline-stop">
                  Escale à {it.layovers[i - 1].iataCode} · {fmtDuration(it.layovers[i - 1].durationMinutes)}
                </div>
              ) : null}
              <div className="segment-row">
                <div>
                  <div className="time">{fmtTime(s.departure.at)}</div>
                  <div className="code">{s.departure.iataCode}{s.departure.terminal ? ` · T${s.departure.terminal}` : ''}</div>
                </div>
                <div className="segment-meta">
                  <strong>{s.carrierName} · {s.carrierCode}{s.number}</strong>
                  <span>{fmtDuration(s.durationMinutes)}{s.aircraft ? ` · ${s.aircraft}` : ''}</span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="time">{fmtTime(s.arrival.at)}</div>
                  <div className="code">{s.arrival.iataCode}{s.arrival.terminal ? ` · T${s.arrival.terminal}` : ''}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
