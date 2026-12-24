'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import AirportInput from '@/components/AirportInput';
import { isoDatePlusDays } from '@/lib/client/ui';

function resolveCode(text, code) {
  if (code) return code.toUpperCase();
  const value = (text || '').trim();
  const paren = value.match(/\(([A-Za-z]{3})\)\s*$/);
  if (paren) return paren[1].toUpperCase();
  if (/^[A-Za-z]{3}$/.test(value)) return value.toUpperCase();
  return '';
}

export default function SearchForm({ initial, compact = false, onSearch, loading = false }) {
  const router = useRouter();
  const [originText, setOriginText] = useState(initial.origin);
  const [originCode, setOriginCode] = useState(initial.origin);
  const [destText, setDestText] = useState(initial.destination);
  const [destCode, setDestCode] = useState(initial.destination);
  const [departureDate, setDepartureDate] = useState(initial.departureDate);
  const [returnDate, setReturnDate] = useState(initial.returnDate || '');
  const [adults, setAdults] = useState(initial.adults || 1);
  const [children, setChildren] = useState(initial.children || 0);
  const [infants, setInfants] = useState(initial.infants || 0);
  const [travelClass, setTravelClass] = useState(initial.travelClass || 'ECONOMY');
  const [currency, setCurrency] = useState(initial.currency || 'EUR');
  const [nonStop, setNonStop] = useState(Boolean(initial.nonStop));
  const [error, setError] = useState('');

  function swap() {
    setOriginText(destText);
    setOriginCode(destCode);
    setDestText(originText);
    setDestCode(originCode);
  }

  function submit(e) {
    e.preventDefault();
    const origin = resolveCode(originText, originCode);
    const destination = resolveCode(destText, destCode);
    if (!origin || !destination) {
      setError('Sélectionnez un aéroport dans la liste de suggestions ou saisissez un code IATA à 3 lettres (ex. CDG, JFK).');
      return;
    }
    setError('');
    const params = {
      origin, destination, departureDate,
      returnDate: returnDate || null,
      adults: Number(adults), children: Number(children), infants: Number(infants),
      travelClass, currency, nonStop,
    };
    if (onSearch) {
      onSearch(params);
      return;
    }
    const q = new URLSearchParams({
      origin, destination, departureDate,
      adults: String(adults), children: String(children), infants: String(infants),
      travelClass, currency, nonStop: String(nonStop),
    });
    if (returnDate) q.set('returnDate', returnDate);
    router.push(`/recherche?${q.toString()}`);
  }

  return (
    <section className={`card ${compact ? 'search-compact' : 'search-panel'}`} aria-label="Rechercher un billet d'avion">
      {!compact && (
        <>
          <h2>Où souhaitez-vous aller ?</h2>
          <p className="subtitle">Renseignez votre trajet pour consulter les offres et leurs tarifs.</p>
        </>
      )}
      <form onSubmit={submit} noValidate>
        <div className="route-row">
          <AirportInput
            id="origin" label="Départ" placeholder="Paris (CDG)"
            value={originText} code={originCode}
            onChange={setOriginText} onCodeChange={setOriginCode}
          />
          <button type="button" className="swap-btn" onClick={swap} title="Inverser départ et arrivée" aria-label="Inverser départ et arrivée">⇄</button>
          <AirportInput
            id="destination" label="Destination" placeholder="New York (JFK)"
            value={destText} code={destCode}
            onChange={setDestText} onCodeChange={setDestCode}
          />
        </div>
        <div className="grid-fields">
          <div className="field">
            <label htmlFor="departureDate">Date d'aller</label>
            <input id="departureDate" type="date" min={isoDatePlusDays(0)} value={departureDate} required onChange={(e) => setDepartureDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="returnDate">Retour <span className="muted">(optionnel)</span></label>
            <input id="returnDate" type="date" min={departureDate || isoDatePlusDays(0)} value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="adults">Adultes</label>
            <select id="adults" value={adults} onChange={(e) => setAdults(e.target.value)}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="children">Enfants</label>
            <select id="children" value={children} onChange={(e) => setChildren(e.target.value)}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="infants">Bébés</label>
            <select id="infants" value={infants} onChange={(e) => setInfants(e.target.value)}>
              {[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="travelClass">Classe</label>
            <select id="travelClass" value={travelClass} onChange={(e) => setTravelClass(e.target.value)}>
              <option value="ECONOMY">Économique</option>
              <option value="PREMIUM_ECONOMY">Économique premium</option>
              <option value="BUSINESS">Affaires</option>
              <option value="FIRST">Première</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="currency">Devise</label>
            <select id="currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option value="EUR">EUR — €</option>
              <option value="USD">USD — $</option>
              <option value="GBP">GBP — £</option>
              <option value="MAD">MAD — DH</option>
              <option value="CHF">CHF — Fr</option>
            </select>
          </div>
        </div>
        <div className="search-footer">
          <label className="checkbox-label">
            <input type="checkbox" checked={nonStop} onChange={(e) => setNonStop(e.target.checked)} />
            <span>Vols directs uniquement</span>
          </label>
          <button type="submit" className={`btn ${compact ? 'btn-primary' : 'btn-primary btn-lg'}`} disabled={loading}>
            <span className="btn-label">{loading ? 'Veuillez patienter…' : (compact ? 'Rechercher les billets' : 'Voir les vols et les prix →')}</span>
          </button>
        </div>
        {error ? <p className="error-text" role="alert">{error}</p> : null}
      </form>
    </section>
  );
}
