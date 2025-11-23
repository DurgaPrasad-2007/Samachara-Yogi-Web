/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable standalone output for Docker deployment
  // Note: Vercel doesn't need standalone, but it doesn't hurt
  // output: 'standalone', // Commented for Vercel compatibility

  // Image optimization
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: '**',
      },
    ],
    // Enable image optimization in production
    unoptimized: process.env.NODE_ENV === 'development',
  },

  // Experimental features
  experimental: {
    serverActions: {
      bodySizeLimit: '50mb',
    },
    // Enable webpack build worker
    webpackBuildWorker: true,
  },

  // Production optimizations
  ...(process.env.NODE_ENV === 'production' && {
    // Enable compression
    compress: true,

    // Enable React strict mode in development only
    reactStrictMode: false,

    // Disable x-powered-by header
    poweredByHeader: false,

    // Optimize chunks
    webpack: (config, { buildId, dev, isServer, defaultLoaders, webpack }) => {
      // Optimize bundle splitting
      if (!dev && !isServer) {
        config.optimization.splitChunks.chunks = 'all';
        config.optimization.splitChunks.cacheGroups = {
          ...config.optimization.splitChunks.cacheGroups,
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            chunks: 'all',
            priority: 10,
          },
          react: {
            test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/,
            name: 'react',
            chunks: 'all',
            priority: 20,
          },
        };
      }

      // Add bundle analyzer in development
      if (dev && !isServer) {
        const { BundleAnalyzerPlugin } = require('webpack-bundle-analyzer');
        if (process.env.ANALYZE === 'true') {
          config.plugins.push(
            new BundleAnalyzerPlugin({
              analyzerMode: 'server',
              openAnalyzer: true,
            })
          );
        }
      }

      return config;
    },
  }),

  // Headers for security and performance
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
      {
        source: '/api/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;

