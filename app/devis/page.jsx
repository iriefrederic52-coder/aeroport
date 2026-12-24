'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import OfferSummary from '@/components/OfferSummary';
import { api, fmtMoney, showDocument } from '@/lib/client/ui';
import useSelectedOffer from '@/lib/client/useOffer';

export default function DevisPage() {
  const { offer } = useSelectedOffer();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState('');

  useEffect(() => {
    if (!banner) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [banner]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBanner('');
    setLoading(true);
    try {
      const data = await api('/api/quote', {
        method: 'POST',
        body: JSON.stringify({
          offerToken: offer.token,
          client: { name: name.trim(), email: email.trim(), phone: phone.trim(), notes: notes.trim() },
        }),
      });
      showDocument('DEVIS DE BILLET D’AVION', data.quote, false);
      setBanner(`Devis ${data.quote.reference} généré — montant : ${data.quote.amountFormatted}.`);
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
          <h1>Devis client</h1>
          <p>Renseignez les coordonnées du client pour générer un devis numéroté et imprimable.</p>
        </div>
      </section>

      <main className="container page-content">
        {banner ? <div className="notice success" style={{ marginBottom: '18px' }}>{banner}</div> : null}
        {!offer ? <p className="muted">Redirection vers la recherche…</p> : (
          <div className="two-col">
            <section className="card panel">
              <h2>Coordonnées du client</h2>
              <form className="form-stack" onSubmit={submit} noValidate>
                <div className="form-grid">
                  <div className="field"><label htmlFor="quoteClientName">Nom complet du client *</label><input id="quoteClientName" required placeholder="Ex. Marie Durand" value={name} onChange={(e) => setName(e.target.value)} /></div>
                  <div className="field"><label htmlFor="quoteClientEmail">Adresse e-mail *</label><input id="quoteClientEmail" type="email" required placeholder="marie@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                  <div className="field"><label htmlFor="quoteClientPhone">Téléphone <span className="muted">(optionnel)</span></label><input id="quoteClientPhone" type="tel" placeholder="06 12 34 56 78" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
                </div>
                <div className="field"><label htmlFor="quoteClientNotes">Notes / demandes particulières <span className="muted">(optionnel)</span></label><textarea id="quoteClientNotes" rows="3" placeholder="Ex. bagage supplémentaire, préférence de siège…" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
                {error ? <p className="error-text" role="alert">{error}</p> : null}
                <div className="form-actions">
                  <Link href="/vol" className="btn btn-ghost">Retour</Link>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    <span className="btn-label">{loading ? 'Veuillez patienter…' : 'Générer le devis'}</span>
                  </button>
                </div>
              </form>
            </section>
            <aside className="card summary-card">
              <h3>Récapitulatif du vol</h3>
              <OfferSummary offer={offer} extraLines={[
                { label: 'Montant / pers.', value: fmtMoney(offer.price.total / offer.passengers, offer.price.currency) },
                { label: 'Aller-retour', value: offer.itineraries.length > 1 ? 'Oui' : 'Non' },
              ]} />
              <div className="summary-actions">
                <Link href="/reservation" className="btn btn-secondary btn-block">Passer à la réservation →</Link>
                <Link href="/historique" className="btn btn-ghost btn-block">Voir mes devis</Link>
              </div>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}
