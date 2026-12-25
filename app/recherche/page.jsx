'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import OfferCard from '@/components/OfferCard';
import SearchForm from '@/components/SearchForm';
import { api, fmtMoney, readQueryParams } from '@/lib/client/ui';

function RechercheContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initial = useMemo(() => readQueryParams(searchParams), [searchParams]);
  const [offers, setOffers] = useState([]);
  const [currency, setCurrency] = useState(initial.currency);
  const [subtitle, setSubtitle] = useState('Recherche des meilleures offres en cours…');
  const [loading, setLoading] = useState(false);
  const [maxPrice, setMaxPrice] = useState(0);
  const [priceBounds, setPriceBounds] = useState({ min: 0, max: 0 });
  const [stops, setStops] = useState('all');
  const [departureWindow, setDepartureWindow] = useState('all');
  const [airlineSelection, setAirlineSelection] = useState([]);
  const [sort, setSort] = useState('price-asc');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const airlines = useMemo(() => {
    const map = new Map();
    offers.forEach((o) => o.airlines.forEach((a) => map.set(a.code, a.name)));
    return [...map.entries()].map(([code, name]) => ({ code, name }));
  }, [offers]);

  async function doSearch(params) {
    setLoading(true);
    setOffers([]);
    setSubtitle('Recherche des meilleures offres en cours…');
    try {
      const q = new URLSearchParams({
        origin: params.origin, destination: params.destination,
        departureDate: params.departureDate, adults: String(params.adults),
        children: String(params.children), infants: String(params.infants),
        travelClass: params.travelClass, currency: params.currency,
        nonStop: String(params.nonStop),
      });
      if (params.returnDate) q.set('returnDate', params.returnDate);
      router.replace(`/recherche?${q.toString()}`, { scroll: false });

      const data = await api('/api/search', { method: 'POST', body: JSON.stringify(params) });
      const prices = data.offers.map((o) => Number(o.price.total));
      const min = prices.length ? Math.floor(Math.min(...prices)) : 0;
      const max = prices.length ? Math.ceil(Math.max(...prices)) : 0;
      setOffers(data.offers);
      setCurrency(data.currency);
      setPriceBounds({ min, max });
      setMaxPrice(max);
      setStops('all');
      setDepartureWindow('all');
      setAirlineSelection([...new Set(data.offers.flatMap((o) => o.airlines.map((a) => a.code)))]);
      const pax = params.adults + params.children + params.infants;
      setSubtitle(`${data.total} offre${data.total > 1 ? 's' : ''} · ${pax} passager${pax > 1 ? 's' : ''} · ${data.demo ? 'tarifs de démonstration' : 'tarifs Amadeus'} · taxes incluses`);
    } catch (err) {
      setSubtitle(`Recherche impossible : ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { doSearch(initial); /* recherche initiale depuis l'URL */ }, []);

  const visibleOffers = useMemo(() => {
    const departTime = (o) => Date.parse(`${o.itineraries[0].segments[0].departure.at}Z`);
    const arriveTime = (o) => {
      const segs = o.itineraries[0].segments;
      return Date.parse(`${segs[segs.length - 1].arrival.at}Z`);
    };
    const comparators = {
      'price-asc': (a, b) => a.price.total - b.price.total,
      'price-desc': (a, b) => b.price.total - a.price.total,
      'duration-asc': (a, b) => a.totalDurationMinutes - b.totalDurationMinutes,
      'departure-asc': (a, b) => departTime(a) - departTime(b),
      'arrival-asc': (a, b) => arriveTime(a) - arriveTime(b),
    };
    const list = offers.filter((offer) => {
      if (Number(offer.price.total) > maxPrice) return false;
      if (stops !== 'all' && offer.outboundStops > Number(stops)) return false;
      if (!offer.airlines.some((a) => airlineSelection.includes(a.code))) return false;
      if (departureWindow !== 'all') {
        const hour = new Date(offer.itineraries[0].segments[0].departure.at).getUTCHours();
        if (departureWindow === 'morning' && (hour < 5 || hour >= 12)) return false;
        if (departureWindow === 'afternoon' && (hour < 12 || hour >= 18)) return false;
        if (departureWindow === 'evening' && hour < 18) return false;
      }
      return true;
    });
    return list.sort(comparators[sort] || comparators['price-asc']);
  }, [offers, maxPrice, stops, departureWindow, airlineSelection, sort]);

  function resetFilters() {
    setMaxPrice(priceBounds.max);
    setStops('all');
    setDepartureWindow('all');
    setAirlineSelection(airlines.map((a) => a.code));
  }

  function toggleAirline(code) {
    setAirlineSelection((prev) => prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]);
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <Link className="back-link" href="/">← Accueil</Link>
          <h1>Recherche de billets d'avion</h1>
          <p>Comparez les offres, filtrez selon vos critères et consultez le montant exact de chaque billet.</p>
        </div>
      </section>

      <main className="container" style={{ paddingBottom: '60px' }}>
        <SearchForm initial={initial} compact loading={loading} onSearch={doSearch} />

        <section aria-label="Résultats">
          <div className="results-header">
            <div>
              <h2>{initial.origin} → {initial.destination}</h2>
              <p className="muted">{subtitle}</p>
            </div>
            <div className="field" style={{ minWidth: '210px' }}>
              <label htmlFor="sortSelect">Trier par</label>
              <select id="sortSelect" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
                <option value="duration-asc">Durée la plus courte</option>
                <option value="departure-asc">Départ le plus tôt</option>
                <option value="arrival-asc">Arrivée la plus tôt</option>
              </select>
            </div>
          </div>

          <div className="results-layout">
            <aside className="card filters" aria-label="Filtres">
              <div className="filters-title">
                <h3>Filtres</h3>
                <div className="filters-title-actions">
                  <button type="button" className="link-btn" onClick={resetFilters}>Réinitialiser</button>
                  <button
                    type="button"
                    className="filters-toggle mobile-only"
                    aria-expanded={filtersOpen}
                    onClick={() => setFiltersOpen((v) => !v)}
                  >
                    {filtersOpen ? 'Masquer' : 'Afficher'} ▾
                  </button>
                </div>
              </div>
              <div className={`filters-body ${filtersOpen ? 'open' : ''}`}>
              <div className="filter-group">
                <label htmlFor="maxPrice">Prix maximum <strong>{fmtMoney(maxPrice, currency)}</strong></label>
                <input
                  id="maxPrice" type="range" min={priceBounds.min} max={priceBounds.max} value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                />
              </div>
              <div className="filter-group">
                <span className="filter-label">Escales</span>
                {[['all', 'Tous les vols'], ['0', 'Direct uniquement'], ['1', '1 escale maximum']].map(([val, label]) => (
                  <label className="checkbox-label" key={val}>
                    <input type="radio" name="stopsFilter" value={val} checked={stops === val} onChange={() => setStops(val)} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <div className="filter-group">
                <span className="filter-label">Heure de départ</span>
                <select value={departureWindow} onChange={(e) => setDepartureWindow(e.target.value)}>
                  <option value="all">Toute la journée</option>
                  <option value="morning">Matin (05h–12h)</option>
                  <option value="afternoon">Après-midi (12h–18h)</option>
                  <option value="evening">Soir (18h–00h)</option>
                </select>
              </div>
              <div className="filter-group">
                <span className="filter-label">Compagnies</span>
                <div className="airline-filters">
                  {airlines.map((a) => (
                    <label className="checkbox-label" key={a.code}>
                      <input type="checkbox" checked={airlineSelection.includes(a.code)} onChange={() => toggleAirline(a.code)} />
                      <span>{a.name} ({a.code})</span>
                    </label>
                  ))}
                </div>
              </div>
              </div>
            </aside>

            <div className="offers-list">
              {loading ? (
                <><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></>
              ) : visibleOffers.length ? (
                visibleOffers.map((offer) => <OfferCard key={offer.id} offer={offer} />)
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">{offers.length ? '🔎' : '✈'}</div>
                  <h3>{offers.length ? 'Aucune offre ne correspond à vos filtres' : 'Aucun vol trouvé pour cette recherche'}</h3>
                  <p>{offers.length ? 'Élargissez le prix maximum ou réinitialisez les filtres.' : "Essayez d'autres dates, un autre aéroport ou autorisez les escales."}</p>
                  {offers.length
                    ? <button type="button" className="btn btn-secondary" onClick={resetFilters}>Réinitialiser les filtres</button>
                    : <Link className="btn btn-secondary" href="/">Nouvelle recherche</Link>}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

export default function RecherchePage() {
  return (
    <Suspense fallback={<main className="container page-content"><p className="muted">Chargement…</p></main>}>
      <RechercheContent />
    </Suspense>
  );
}
