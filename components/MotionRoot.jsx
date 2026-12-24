'use client';

import { useEffect } from 'react';

// Active les animations de révélation uniquement quand le JS client est prêt,
// pour que le contenu reste visible sans JavaScript.
export default function MotionRoot() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('motion-ready');
    return () => root.classList.remove('motion-ready');
  }, []);

  return null;
}
