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

  // Disable React Strict Mode in development to prevent double rendering
  // which causes hydration mismatches in Opera/Edge
  reactStrictMode: false,

  // Production optimizations
  ...(process.env.NODE_ENV === 'production' && {
    // Enable compression
    compress: true,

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
          
          // Improve browser compatibility for Opera/Edge
          // Ensure proper error handling for chunk loading
          config.optimization.moduleIds = 'deterministic';
          config.optimization.chunkIds = 'deterministic';
        }
        
        // Add error handling for dynamic imports (fixes Opera/Edge module loading issues)
        if (!isServer) {
          // Ensure webpack handles module loading errors gracefully
          // Use 'self' for better browser compatibility (especially Opera/Edge)
          config.output.globalObject = 'self';
          
          // Add fallback for failed chunk loads
          config.resolve.fallback = {
            ...config.resolve.fallback,
            fs: false,
            net: false,
            tls: false,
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

  // Development-specific webpack configuration for Opera/Edge compatibility
  webpack: (config, { buildId, dev, isServer, defaultLoaders, webpack }) => {
    // Apply browser compatibility fixes in development
    if (dev && !isServer) {
      // Ensure webpack handles module loading errors gracefully
      // Use 'self' for better browser compatibility (especially Opera/Edge)
      config.output.globalObject = 'self';
      
      // Add fallback for failed chunk loads
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };

      // Improve HMR (Hot Module Reload) compatibility for Opera/Edge
      config.optimization.moduleIds = 'named';
      config.optimization.chunkIds = 'named';
      
      // Add error handling for HMR failures
      if (config.plugins) {
        config.plugins.push(
          new webpack.DefinePlugin({
            'process.env.NODE_ENV': JSON.stringify(dev ? 'development' : 'production'),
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

