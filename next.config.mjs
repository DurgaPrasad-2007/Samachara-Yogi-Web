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
    // Prevent webpack from bundling these server-only packages.
    serverComponentsExternalPackages: ['canvas', 'pdfjs-dist', 'sharp'],
    // Disable the client-side Router Cache so navigating between pages
    // always fetches fresh server-rendered HTML instead of serving a 30s
    // stale snapshot. Without this, force-dynamic on the server is not
    // enough — the browser still serves the cached page on back/forward.
    // Restored: do NOT zero out stale times — it caused every page navigation to
    // re-fetch all server data, multiplying Supabase egress on every route change.
    // 30s for dynamic data, 300s for static pages is the Next.js default.
    staleTimes: {
      dynamic: 30,
      static: 300,
    },
  },

  // Disable React Strict Mode in development to prevent double rendering
  // which causes hydration mismatches in Opera/Edge
  reactStrictMode: false,

  // Optimization and Webpack Config
  compress: true,
  poweredByHeader: false,

  webpack: (config, { dev, isServer, webpack }) => {
    // 1. Common Client-side Polyfills (for Opera/Edge/Compat)
    if (!isServer) {
      config.output.globalObject = 'self';
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }

    // 2. Production Optimizations
    if (!dev) {
      if (!isServer) {
        // Optimize bundle splitting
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

        // Deterministic IDs for caching
        config.optimization.moduleIds = 'deterministic';
        config.optimization.chunkIds = 'deterministic';
      }
    }

    // 3. Development Optimizations
    if (dev && !isServer) {
      config.optimization.moduleIds = 'named';
      config.optimization.chunkIds = 'named';

      // HMR handling
      if (config.plugins) {
        config.plugins.push(
          new webpack.DefinePlugin({
            'process.env.NODE_ENV': JSON.stringify('development'),
          })
        );
      }
    }

    return config;
  },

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
        // Apply no-cache to all API routes EXCEPT the media proxy/redirect route.
        // The media route issues 302 redirects with their own Cache-Control headers;
        // overriding them here would break browser-side caching of media assets
        // and cause every image load to re-hit Supabase (= egress quota violation).
        source: '/api/((?!media).*)',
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

