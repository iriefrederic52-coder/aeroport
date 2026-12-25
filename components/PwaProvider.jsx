'use client';

import { useEffect, useState } from 'react';

const DISMISS_KEY = 'aerobillet_pwa_dismissed';

export default function PwaProvider() {
  const [promptEvent, setPromptEvent] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    // Le service worker n'est enregistré qu'en production (évite le cache en dev).
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      });
    }

    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === '1');
    } catch { /* localStorage indisponible */ }

    const isStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches
      || window.matchMedia('(display-mode: minimal-ui)').matches
      || navigator.standalone === true;

    setStandalone(isStandalone());
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream);
    setOnline(navigator.onLine);

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setPromptEvent(e);
    };
    const onInstalled = () => {
      setStandalone(true);
      setPromptEvent(null);
    };
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  function dismiss() {
    setDismissed(true);
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* ignoré */ }
  }

  async function install() {
    if (!promptEvent) return;
    promptEvent.prompt();
    await promptEvent.userChoice.catch(() => null);
    setPromptEvent(null);
  }

  const showBanner = !dismissed && !standalone && (promptEvent || ios);

  return (
    <>
      {!online ? (
        <div className="offline-chip" role="status">Hors ligne — consultation des pages déjà ouvertes</div>
      ) : null}
      {showBanner ? (
        <div className="pwa-banner" role="dialog" aria-label="Installer l'application AéroBillet">
          <img src="/icons/icon-192.png" alt="" width="42" height="42" />
          <div className="pwa-banner-text">
            <strong>Installer AéroBillet</strong>
            <span>
              {promptEvent
                ? 'Accès rapide depuis votre écran d’accueil, même hors ligne.'
                : 'Sur iPhone : touchez Partager puis « Sur l’écran d’accueil ».'}
            </span>
          </div>
          <div className="pwa-banner-actions">
            {promptEvent ? <button type="button" className="btn btn-primary btn-sm" onClick={install}><span>Installer</span></button> : null}
            <button type="button" className="icon-btn" onClick={dismiss} aria-label="Fermer">✕</button>
          </div>
        </div>
      ) : null}
    </>
  );
}
