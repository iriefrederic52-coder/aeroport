'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client/ui';

const LINKS = [
  { href: '/', label: 'Accueil' },
  { href: '/recherche', label: 'Rechercher' },
  { href: '/historique', label: 'Mes devis' },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const [config, setConfig] = useState(null);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    api('/api/config')
      .then(setConfig)
      .catch(() => setError('Serveur indisponible : démarrez l’application avec « npm run dev » ou déployez sur Vercel.'));
  }, []);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link className="brand" href="/">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" width="28" height="28" fill="none">
                <path d="M3 18.5 28 7l-6.5 18-5.2-6.8L3 18.5Z" fill="currentColor" />
                <path d="m16.3 18.2 11.7-11.2" stroke="#0b1f3a" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </span>
            <span><strong>AéroBillet</strong><small>Vols · Tarifs · Devis client</small></span>
          </Link>
          <nav id="nav" className={`nav ${menuOpen ? 'open' : ''}`} aria-label="Navigation principale">
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={pathname === link.href ? 'active' : ''}>
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <span className={`badge ${config && !config.demoMode ? 'badge-live' : 'badge-demo'}`}>
              {config ? (config.demoMode ? 'Mode démonstration' : 'API Amadeus connectée') : 'Chargement…'}
            </span>
            <button
              type="button"
              id="menuToggle"
              className="menu-toggle"
              aria-label="Ouvrir le menu"
              onClick={() => setMenuOpen((v) => !v)}
            >
              ☰
            </button>
          </div>
        </div>
      </header>
      <div className="global-notice">
        <div className="container">
          {(error || (config && config.demoMode)) && (
            <div className={`notice ${error ? 'danger' : ''}`}>{error || config.notice}</div>
          )}
        </div>
      </div>
    </>
  );
}
