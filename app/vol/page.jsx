'use client';

import Link from 'next/link';
import ItineraryTimeline from '@/components/ItineraryTimeline';
import OfferSummary from '@/components/OfferSummary';
import { fmtMoney } from '@/lib/client/ui';
import useSelectedOffer from '@/lib/client/useOffer';

function baggageText(fare) {
  if (!fare) return 'Non communiqué par le transporteur';
  const parts = [];
  const checked = fare.checkedBags;
  if (checked && typeof checked.quantity === 'number') parts.push(`${checked.quantity} bagage${checked.quantity > 1 ? 's' : ''} en soute`);
  else if (checked && checked.weight) parts.push(`${checked.weight} kg en soute`);
  else parts.push('Bagage en soute non inclus');
  if (fare.handBags && typeof fare.handBags.quantity === 'number') {
    parts.push(`${fare.handBags.quantity} bagage${fare.handBags.quantity > 1 ? 's' : ''} à main`);
  }
  return parts.join(' · ');
}

export default function VolPage() {
  const { offer, loading } = useSelectedOffer();

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <Link className="back-link" href="/recherche">← Retour aux résultats</Link>
          <h1>Fiche détaillée du vol</h1>
          <p>
            {loading ? 'Chargement de l’offre…' : offer
              ? `${offer.itineraries[0].segments[0].departure.iataCode} → ${offer.itineraries[0].segments[offer.itineraries[0].segments.length - 1].arrival.iataCode} · ${offer.itineraries.length > 1 ? 'Aller-retour' : 'Aller simple'} · ${offer.passengers} passager${offer.passengers > 1 ? 's' : ''}${offer.demo ? ' · Offre de démonstration' : ' · Offre Amadeus'}`
              : 'Offre introuvable'}
          </p>
        </div>
      </section>

      <main className="container page-content">
        {!offer ? <p className="muted">Redirection vers la recherche…</p> : (
          <div className="two-col">
            <div>
              <section className="card panel">
                <h2>Itinéraire</h2>
                <ItineraryTimeline itineraries={offer.itineraries} />
              </section>
              <section className="card panel">
                <h2>Détail du tarif</h2>
                <div className="price-breakdown">
                  {(() => {
                    const cur = offer.price.currency;
                    const taxTotal = (offer.price.taxes || []).reduce((s, t) => s + Number(t.amount || 0), 0);
                    const displayTaxes = taxTotal > 0 ? taxTotal : Math.max(0, offer.price.total - offer.price.base);
                    return (
                      <>
                        <div className="price-line"><span>Tarif de base ({offer.passengers} passager{offer.passengers > 1 ? 's' : ''})</span><strong>{fmtMoney(offer.price.base, cur)}</strong></div>
                        <div className="price-line"><span>Taxes et frais</span><strong>{fmtMoney(displayTaxes, cur)}</strong></div>
                        <div className="price-line total"><span>Montant total du billet</span><span>{fmtMoney(offer.price.total, cur)}</span></div>
                        <div className="price-line"><span className="muted">Soit par passager</span><span>{fmtMoney(offer.price.total / offer.passengers, cur)}</span></div>
                      </>
                    );
                  })()}
                </div>
                <p className="hint" style={{ marginTop: '12px' }}>Prix TTC affiché, taxes et frais inclus. Le tarif définitif est confirmé lors de la réservation.</p>
              </section>
              <section className="card panel">
                <h2>Informations complémentaires</h2>
                <div className="price-breakdown">
                  <div className="price-line"><span>Compagnies</span><strong>{offer.airlines.map((a) => `${a.name} (${a.code})`).join(', ')}</strong></div>
                  <div className="price-line"><span>Bagages estimés</span><strong>{baggageText(offer.fare)}</strong></div>
                  <div className="price-line"><span>Durée cumulée</span><strong>{Math.floor(offer.totalDurationMinutes / 60)}h{String(offer.totalDurationMinutes % 60).padStart(2, '0')}</strong></div>
                  <div className="price-line"><span>Référence de l'offre</span><strong>{offer.id}</strong></div>
                  {offer.fare && offer.fare.cabin ? <div className="price-line"><span>Classe tarifaire</span><strong>{offer.fare.cabin}</strong></div> : null}
                </div>
              </section>
            </div>
            <aside className="card summary-card">
              <OfferSummary offer={offer} extraLines={[{ label: 'Source', value: offer.demo ? 'Démonstration' : 'Amadeus' }]} />
              <div className="summary-actions">
                <Link href="/devis" className="btn btn-secondary btn-block">Établir un devis client</Link>
                <Link href="/reservation" className="btn btn-primary btn-block">Réserver ce vol</Link>
                <Link href="/recherche" className="btn btn-ghost btn-block">Comparer d'autres offres</Link>
              </div>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}
