'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client/ui';

export default function AirportInput({ id, label, placeholder, value, code, onChange, onCodeChange }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  async function fetchSuggestions(query) {
    try {
      const data = await api(`/api/airports?q=${encodeURIComponent(query)}&limit=8`);
      setItems(data.locations || []);
      setActive(-1);
      setOpen((data.locations || []).length > 0);
    } catch {
      setOpen(false);
    }
  }

  function handleInput(text) {
    onChange(text);
    onCodeChange('');
    setOpen(false);
    clearTimeout(timer.current);
    if (text.trim().length < 2) return;
    timer.current = setTimeout(() => fetchSuggestions(text.trim()), 180);
  }

  function choose(item) {
    onChange(`${item.city} (${item.code})`);
    onCodeChange(item.code);
    setOpen(false);
  }

  function handleKey(e) {
    if (!open) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((prev) => e.key === 'ArrowDown'
        ? Math.min(items.length - 1, prev + 1)
        : Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      choose(items[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="field" ref={wrapRef}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        required
        onChange={(e) => handleInput(e.target.value)}
        onFocus={() => {
          if (value.trim().length >= 2 && !code) fetchSuggestions(value.trim());
        }}
        onKeyDown={handleKey}
      />
      {open && (
        <div id={`${id}Suggestions`} className="suggestions">
          {items.map((loc, i) => (
            <div
              key={`${loc.code}-${i}`}
              className={`suggestion ${active === i ? 'active' : ''}`}
              onMouseDown={(e) => { e.preventDefault(); choose(loc); }}
            >
              <div>
                <strong>{loc.name}</strong><br />
                <small>{loc.city}{loc.country ? `, ${loc.country}` : ''}</small>
              </div>
              <code>{loc.code}</code>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
