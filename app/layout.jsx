import './globals.css';
import DocumentModal from '@/components/DocumentModal';
import MobileTabBar from '@/components/MobileTabBar';
import MotionRoot from '@/components/MotionRoot';
import PwaProvider from '@/components/PwaProvider';
import RouteTransition from '@/components/RouteTransition';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata = {
  applicationName: 'AéroBillet',
  title: 'AéroBillet — Recherche de billets d’avion & devis client',
  description: 'Comparez les offres de vols, affichez le montant exact du billet et présentez un devis client imprimable.',
  manifest: '/manifest.webmanifest',
  formatDetection: { telephone: false },
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'AéroBillet' },
  icons: {
    icon: [
      { url: '/assets/img/favicon.svg', type: 'image/svg+xml' },
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0b1f3a',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" data-scroll-behavior="smooth">
      <body>
        <MotionRoot />
        <SiteHeader />
        <RouteTransition>{children}</RouteTransition>
        <SiteFooter />
        <MobileTabBar />
        <PwaProvider />
        <DocumentModal />
      </body>
    </html>
  );
}
