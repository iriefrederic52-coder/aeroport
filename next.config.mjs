const isDev = process.env.NODE_ENV === 'development';

// React utilise eval() en développement pour reconstruire les piles d'erreur :
// 'unsafe-eval' est requis en dev uniquement, jamais en production.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  {
    key: 'Content-Security-Policy',
    value: `default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}; img-src 'self' data:; worker-src 'self'; connect-src 'self'; manifest-src 'self'`,
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
};

export default nextConfig;
