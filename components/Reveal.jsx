'use client';

import { useEffect, useRef, useState } from 'react';

export default function Reveal({
  as: Tag = 'div',
  className = '',
  delay = 0,
  y = 26,
  once = true,
  children,
  ...props
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    // Si l'utilisateur préfère réduire les animations, on affiche immédiatement.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -6% 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [once]);

  const style = {
    ...(props.style || {}),
    '--reveal-delay': `${delay}ms`,
    ...(y !== 26 ? { '--reveal-y': `${y}px` } : {}),
  };

  return (
    <Tag
      ref={ref}
      data-reveal=""
      className={`${className} ${visible ? 'is-visible' : ''}`.trim()}
      style={style}
      {...props}
    >
      {children}
    </Tag>
  );
}
