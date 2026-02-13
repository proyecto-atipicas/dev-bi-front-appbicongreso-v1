/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone', // Necesario para Docker
  poweredByHeader: false, // Ocultar header X-Powered-By por seguridad
  compress: true, // Habilitar compresión
  images: {
    domains: [],
    formats: ['image/avif', 'image/webp'],
  },
  // Optimizaciones de producción
  swcMinify: true,
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },
  async redirects() {
    return [
      { source: '/cronograma-cliente/actividades', destination: '/cronograma/actividades?tipo=CLIENTE', permanent: false },
    ];
  },
  async rewrites() {
    // Solo usar rewrites en desarrollo, en producción usar NEXT_PUBLIC_API_URL
    if (process.env.NODE_ENV === 'development') {
      return [
        {
          source: '/api/:path*',
          destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/:path*`,
        },
      ];
    }
    return [];
  },
};

module.exports = nextConfig;
