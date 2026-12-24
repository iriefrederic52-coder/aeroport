'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { resolveSelectedOffer } from '@/lib/client/ui';

export default function useSelectedOffer() {
  const router = useRouter();
  const [offer, setOffer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    resolveSelectedOffer().then((resolved) => {
      if (!active) return;
      if (!resolved) router.push('/recherche');
      else setOffer(resolved);
      setLoading(false);
    });
    return () => { active = false; };
  }, [router]);

  return { offer, loading };
}
