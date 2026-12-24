'use client';

import Link from 'next/link';
import Reveal from '@/components/Reveal';
import SearchForm from '@/components/SearchForm';
import { defaultSearchParams } from '@/lib/client/ui';

const DESTINATIONS = [
  { code: 'JFK', city: 'New York', tag: 'Amérique du Nord', from: 'CDG', cls: 'dest-1' },
  { code: 'BCN', city: 'Barcelone', tag: 'Espagne', from: 'CDG', cls: 'dest-2' },
  { code: 'RAK', city: 'Marrakech', tag: 'Maroc', from: 'CDG', cls: 'dest-3' },
  { code: 'LHR', city: 'Londres', tag: 'Royaume-Uni', from: 'CDG', cls: 'dest-4' },
  { code: 'FCO', city: 'Rome', tag: 'Italie', from: 'CDG', cls: 'dest-5' },
  { code: 'DXB', city: 'Dubaï', tag: 'Moyen-Orient', from: 'CDG', cls: 'dest-6' },
];

export default function HomePage() {
  const initial = defaultSearchParams();
  return (
    <main>
      <section className="hero">
        <div className="hero-orb hero-orb-1" aria-hidden="true" />
        <div className="hero-orb hero-orb-2" aria-hidden="true" />
        <div className="container hero-grid">
          <div>
            <span className="hero-pill">✈ Recherche en temps réel · Prix transparents</span>
            <h1>Votre prochain vol,<br /><em>au meilleur prix.</em></h1>
            <p className="lead">Comparez les offres de vols, affichez le montant exact du billet et présentez un devis clair à votre client en quelques clics.</p>
            <div className="hero-badges">
              <span className="hero-pill">✓ Tarifs TTC détaillés</span>
              <span className="hero-pill">✓ Devis imprimable</span>
              <span className="hero-pill">✓ Réservation multi-passagers</span>
            </div>
            <div className="hero-stats">
              <div className="hero-stat"><strong>40+</strong><span>Aéroports proposés</span></div>
              <div className="hero-stat"><strong>5</strong><span>Devises disponibles</span></div>
              <div className="hero-stat"><strong>24/7</strong><span>Recherche instantanée</span></div>
            </div>
          </div>
          <div className="hero-art">
            <img src="/assets/img/hero.svg" alt="Illustration d'un avion sur sa route entre Paris et New York" />
          </div>
        </div>
      </section>

      <div className="container">
        <SearchForm initial={initial} />
      </div>

      <section className="section">
        <div className="container">
          <Reveal className="section-head">
            <span className="eyebrow">Destinations populaires</span>
            <div className="spark" />
            <h2>Explorez les routes les plus recherchées</h2>
            <p>Cliquez sur une destination pour lancer immédiatement une recherche et découvrir les tarifs disponibles.</p>
          </Reveal>
          <div className="destinations">
            {DESTINATIONS.map((d, i) => (
              <Reveal key={d.code} delay={i * 70}>
                <Link
                  className={`dest-card ${d.cls}`}
                  data-code={d.code}
                  href={`/recherche?origin=${d.from}&destination=${d.code}`}
                >
                  <div className="dest-top">
                    <span className="dest-tag">{d.tag}</span>
                    <h3>{d.city}</h3>
                    <p>{d.from} → {d.code}</p>
                  </div>
                  <span className="dest-cta">Voir les vols →</span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: '#fff', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
        <div className="container">
          <Reveal className="section-head">
            <span className="eyebrow">Simple et complet</span>
            <div className="spark" />
            <h2>De la recherche au devis client, sans friction</h2>
            <p>Une expérience pensée pour les voyageurs comme pour les agences : des informations claires, un prix sans ambiguïté.</p>
          </Reveal>
          <div className="steps">
            {[
              { n: '1', title: 'Recherchez', text: 'Choisissez vos aéroports, dates, passagers et classe. Les offres et leurs montants s’affichent instantanément.' },
              { n: '2', title: 'Comparez en détail', text: 'Filtrez par prix, escales, compagnie ou horaire, puis consultez chaque segment, escale et décomposition des taxes.' },
              { n: '3', title: 'Présentez ou réservez', text: 'Éditez un devis client imprimable ou enregistrez une réservation multi-passagers avec confirmation et PNR.' },
            ].map((s, i) => (
              <Reveal className="card step-card" key={s.n} delay={i * 90}>
                <div className="step-num">{s.n}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal>
            <div className="cta-band">
              <div>
                <h2>Prêt à trouver le bon billet ?</h2>
                <p>Les montants sont affichés TTC, taxes incluses, et restent consultables à tout moment dans votre historique.</p>
              </div>
              <Link href="/recherche" className="btn btn-coral btn-lg"><span>Lancer une recherche →</span></Link>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
