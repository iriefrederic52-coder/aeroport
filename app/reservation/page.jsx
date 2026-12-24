'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import OfferSummary from '@/components/OfferSummary';
import { api, fmtMoney, showDocument } from '@/lib/client/ui';
import useSelectedOffer from '@/lib/client/useOffer';

function travelerTypes(composition) {
  const comp = composition || { adults: 1, children: 0, infants: 0 };
  const types = [];
  for (let i = 0; i < (comp.adults || 1); i += 1) types.push('Adulte');
  for (let i = 0; i < (comp.children || 0); i += 1) types.push('Enfant');
  for (let i = 0; i < (comp.infants || 0); i += 1) types.push('Bébé');
  return types.length ? types : ['Adulte'];
}

const EMPTY_TRAVELER = { firstName: '', lastName: '', dateOfBirth: '', gender: 'MALE', passport: '', passportExpiry: '', nationality: 'FR' };

export default function ReservationPage() {
  const { offer } = useSelectedOffer();
  const [client, setClient] = useState({ name: '', email: '', phone: '' });
  const [travelers, setTravelers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState('');

  useEffect(() => {
    if (offer) setTravelers(travelerTypes(offer.composition).map(() => ({ ...EMPTY_TRAVELER })));
  }, [offer]);

  useEffect(() => {
    if (!banner) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [banner]);

  function updateTraveler(idx, key, value) {
    setTravelers((prev) => prev.map((t, i) => (i === idx ? { ...t, [key]: value } : t)));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBanner('');
    setLoading(true);
    const payloadTravelers = travelers.map((t) => ({
      firstName: t.firstName,
      lastName: t.lastName,
      dateOfBirth: t.dateOfBirth,
      gender: t.gender,
      email: client.email,
      phone: { countryCallingCode: '33', number: client.phone.replace(/\D/g, '') },
      document: t.passport.trim() ? {
        documentType: 'PASSPORT',
        number: t.passport.trim(),
        expiryDate: t.passportExpiry,
        issuanceCountry: 'FR',
        nationality: (t.nationality || 'FR').toUpperCase(),
      } : {},
    }));
    try {
      const data = await api('/api/booking', {
        method: 'POST',
        body: JSON.stringify({ offerToken: offer.token, client, travelers: payloadTravelers }),
      });
      showDocument('CONFIRMATION DE RÉSERVATION', data.booking, true);
      setBanner(`${data.booking.message} Référence : ${data.booking.reference}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <Link className="back-link" href="/vol">← Retour à la fiche du vol</Link>
          <h1>Réservation du vol</h1>
          <p>Renseignez le client et chaque passager pour enregistrer la réservation.</p>
        </div>
      </section>

      <main className="container page-content">
        {banner ? <div className="notice info" style={{ marginBottom: '18px' }}>{banner}</div> : null}
        {!offer ? <p className="muted">Redirection vers la recherche…</p> : (
          <div className="two-col">
            <div>
              <div className={`notice ${offer.demo ? '' : 'info'}`} style={{ marginBottom: '18px' }}>
                {offer.demo
                  ? 'Mode démonstration : la réservation sera enregistrée comme simulation, sans paiement ni émission de billet.'
                  : 'La réservation sera transmise à Amadeus pour confirmation. Le paiement et l’émission sont gérés séparément.'}
              </div>
              <section className="card panel">
                <h2>Client / contact</h2>
                <form className="form-stack" onSubmit={submit} noValidate>
                  <div className="form-grid">
                    <div className="field"><label htmlFor="bookClientName">Nom complet du client *</label><input id="bookClientName" required placeholder="Ex. Marie Durand" value={client.name} onChange={(e) => setClient({ ...client, name: e.target.value })} /></div>
                    <div className="field"><label htmlFor="bookClientEmail">Adresse e-mail *</label><input id="bookClientEmail" type="email" required placeholder="marie@exemple.fr" value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} /></div>
                    <div className="field"><label htmlFor="bookClientPhone">Téléphone *</label><input id="bookClientPhone" type="tel" required placeholder="06 12 34 56 78" value={client.phone} onChange={(e) => setClient({ ...client, phone: e.target.value })} /></div>
                  </div>
                  {travelers.map((t, idx) => (
                    <fieldset className="fieldset" key={idx}>
                      <legend>Passager {idx + 1} — {travelerTypes(offer.composition)[idx]}</legend>
                      <div className="form-grid">
                        <div className="field"><label>Prénom *</label><input required value={t.firstName} onChange={(e) => updateTraveler(idx, 'firstName', e.target.value)} /></div>
                        <div className="field"><label>Nom *</label><input required value={t.lastName} onChange={(e) => updateTraveler(idx, 'lastName', e.target.value)} /></div>
                        <div className="field"><label>Date de naissance *</label><input type="date" required value={t.dateOfBirth} onChange={(e) => updateTraveler(idx, 'dateOfBirth', e.target.value)} /></div>
                        <div className="field"><label>Genre *</label>
                          <select required value={t.gender} onChange={(e) => updateTraveler(idx, 'gender', e.target.value)}>
                            <option value="MALE">Masculin</option><option value="FEMALE">Féminin</option>
                          </select>
                        </div>
                        <div className="field"><label>N° de passeport</label><input placeholder="Obligatoire pour une réservation réelle" value={t.passport} onChange={(e) => updateTraveler(idx, 'passport', e.target.value)} /></div>
                        <div className="field"><label>Expiration passeport</label><input type="date" value={t.passportExpiry} onChange={(e) => updateTraveler(idx, 'passportExpiry', e.target.value)} /></div>
                        <div className="field"><label>Nationalité (code pays)</label><input maxLength="2" placeholder="FR" value={t.nationality} onChange={(e) => updateTraveler(idx, 'nationality', e.target.value)} /></div>
                      </div>
                    </fieldset>
                  ))}
                  <p className="hint">Aucune donnée de carte bancaire n'est collectée ici. Le paiement et l'émission du billet sont assurés séparément par le prestataire de paiement ou l'agence.</p>
                  {error ? <p className="error-text" role="alert">{error}</p> : null}
                  <div className="form-actions">
                    <Link href="/devis" className="btn btn-ghost">Faire un devis d'abord</Link>
                    <button type="submit" className="btn btn-coral" disabled={loading}>
                      <span className="btn-label">{loading ? 'Veuillez patienter…' : 'Confirmer la réservation'}</span>
                    </button>
                  </div>
                </form>
              </section>
            </div>
            <aside className="card summary-card">
              <h3>Récapitulatif</h3>
              <OfferSummary offer={offer} extraLines={[
                { label: 'Montant / pers.', value: fmtMoney(offer.price.total / offer.passengers, offer.price.currency) },
                { label: 'Source', value: offer.demo ? 'Démonstration' : 'Amadeus' },
              ]} />
              <div className="summary-actions">
                <Link href="/vol" className="btn btn-ghost btn-block">Voir le détail du vol</Link>
              </div>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}
