'use client';

import { useSyncExternalStore } from 'react';

export const OFFER_KEY = 'aerobillet_selected_offer';

export async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  let data = {};
  try { data = await res.json(); } catch { /* corps vide */ }
  if (!res.ok) throw new Error(data.error || `Erreur HTTP ${res.status}`);
  return data;
}

export function fmtMoney(amount, currency = 'EUR') {
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      maximumFractionDigits: Number(amount) % 1 === 0 ? 0 : 2,
    }).format(Number(amount) || 0);
  } catch {
    return `${Number(amount || 0).toFixed(2)} ${currency}`;
  }
}

export function fmtTime(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '--:--' : d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
}

export function fmtDay(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', timeZone: 'UTC' });
}

export function fmtDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

export function fmtDuration(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
}

export function isoDatePlusDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function defaultSearchParams() {
  return {
    origin: 'CDG',
    destination: 'JFK',
    departureDate: isoDatePlusDays(7),
    returnDate: '',
    adults: 1,
    children: 0,
    infants: 0,
    travelClass: 'ECONOMY',
    currency: 'EUR',
    nonStop: false,
  };
}

export function readQueryParams(searchParams) {
  const out = defaultSearchParams();
  if (!searchParams) return out;
  ['origin', 'destination', 'departureDate', 'returnDate', 'travelClass', 'currency'].forEach((k) => {
    const value = searchParams.get(k);
    if (!value) return;
    const keepCase = k === 'departureDate' || k === 'returnDate' || k === 'travelClass';
    out[k] = keepCase ? value : value.toUpperCase();
  });
  ['adults', 'children', 'infants'].forEach((k) => {
    if (searchParams.has(k) && /^\d+$/.test(searchParams.get(k))) out[k] = Number(searchParams.get(k));
  });
  out.nonStop = searchParams.get('nonStop') === 'true' || searchParams.get('nonStop') === '1';
  return out;
}

export function setSelectedOffer(offer) {
  try {
    sessionStorage.setItem(OFFER_KEY, JSON.stringify({ token: offer.token, offerId: offer.id }));
  } catch { /* sessionStorage indisponible */ }
}

export async function resolveSelectedOffer() {
  let raw = null;
  try { raw = JSON.parse(sessionStorage.getItem(OFFER_KEY) || 'null'); } catch { /* ignoré */ }
  if (!raw || !raw.token) return null;
  try {
    const data = await api('/api/offers/resolve', {
      method: 'POST',
      body: JSON.stringify({ offerToken: raw.token }),
    });
    setSelectedOffer(data.offer);
    return data.offer;
  } catch {
    return null;
  }
}

/* ---------- Store du document imprimable (devis / confirmation) ---------- */
let documentState = null;
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => fn());
}

export function showDocument(title, doc, isBooking) {
  documentState = { title, doc, isBooking };
  emit();
}

export function closeDocument() {
  documentState = null;
  emit();
}

export function useDocument() {
  return useSyncExternalStore(
    (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    () => documentState,
    () => null,
  );
}
