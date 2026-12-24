import './globals.css';
import DocumentModal from '@/components/DocumentModal';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata = {
  title: 'AéroBillet — Recherche de billets d’avion & devis client',
  description: 'Comparez les offres de vols, affichez le montant exact du billet et présentez un devis client imprimable.',
  icons: { icon: '/assets/img/favicon.svg' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" data-scroll-behavior="smooth">
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
        <DocumentModal />
      </body>
    </html>
  );
}
