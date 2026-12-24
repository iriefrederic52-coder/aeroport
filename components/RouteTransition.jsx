'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function RouteTransition({ children }) {
  const pathname = usePathname();
  const [active, setActive] = useState(false);

  useEffect(() => {
    // Laisse le temps aux anciennes animations d'être nettoyées puis déclenche la barre.
    setActive(true);
    const t = window.setTimeout(() => setActive(false), 700);
    return () => window.clearTimeout(t);
  }, [pathname]);

  return (
    <>
      {active ? <div className="nav-progress" aria-hidden="true" /> : null}
      <div key={pathname} className="route-transition">
        {children}
      </div>
    </>
  );
}
