'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client/ui';

export default function SiteFooter() {
  const [provider, setProvider] = useState('');
  useEffect(() => {
    api('/api/config').then((cfg) => {
      setProvider(cfg.demoMode ? 'Données de démonstration' : `Source : ${cfg.host}`);
    }).catch(() => {});
  }, []);

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div><strong>AéroBillet</strong> · Recherche de vols, présentation tarifaire &amp; devis client</div>
        <div className="footer-links">
          <Link href="/">Accueil</Link>
          <Link href="/recherche">Rechercher</Link>
          <Link href="/historique">Mes devis</Link>
          <span className="muted">{provider}</span>
        </div>
      </div>
    </footer>
  );
}
