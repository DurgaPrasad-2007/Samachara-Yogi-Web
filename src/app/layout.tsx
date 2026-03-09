import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ScrollToTop } from "@/components/ScrollToTop";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/components/ThemeProvider";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { CookieConsent } from "@/components/CookieConsent";
import CursorFollower from "@/components/CursorFollower";
import { generateOrganizationSchema, generateWebSiteSchema } from "@/lib/seo";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ScrollingBanner } from "@/components/ScrollingBanner";
import { PopupAd } from "@/components/PopupAd";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "Samachara Yogi - Telugu E-paper & Magazine | Daily News Online",
    template: "%s | Samachara Yogi",
  },
  description: "Read today's Telugu e-paper and monthly magazines online. Your trusted source for Telugu news, daily newspaper, and monthly magazine. Stay updated with latest Telugu news, current affairs, and magazine articles.",
  keywords: [
    "Telugu news",
    "e-paper",
    "magazine",
    "Samachara Yogi",
    "Telugu newspaper",
    "online newspaper",
    "daily news",
    "Telugu magazine",
    "Samachara Yogi epaper",
    "Telugu current affairs",
    "Telugu news today",
    "online Telugu newspaper",
    "Telugu news portal",
    "Telugu daily news",
    "Telugu magazine online",
  ],
  authors: [{ name: "Samachara Yogi", url: baseUrl }],
  publisher: "Samachara Yogi",
  creator: "Samachara Yogi",
  applicationName: "Samachara Yogi",
  generator: "Next.js",
  referrer: "origin-when-cross-origin",
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "any" },
      { url: "/favicon.png", type: "image/png" },
    ],
    apple: [
      { url: "/favicon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.png",
  },
  // Add logo for search engines
  other: {
    'news_keywords': 'Telugu news, e-paper, magazine, daily news, current affairs',
    'article:publisher': 'Samachara Yogi',
    'article:author': 'Samachara Yogi',
    'og:image:secure_url': `${baseUrl}/Samachara%20Yogi%20Logo%20copy.png`,
    'og:image:width': '1200',
    'og:image:height': '630',
  },
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "te_IN",
    alternateLocale: ["en_US"],
    url: baseUrl,
    siteName: "Samachara Yogi",
    title: "Samachara Yogi - Telugu E-paper & Magazine | Daily News Online",
    description: "Read today's Telugu e-paper and monthly magazines online. Your trusted source for Telugu news.",
    images: [
      {
        url: `${baseUrl}/Samachara%20Yogi%20Logo%20copy.png`,
        width: 1200,
        height: 630,
        alt: "Samachara Yogi - Telugu News Portal",
        type: "image/png",
        secureUrl: `${baseUrl}/Samachara%20Yogi%20Logo%20copy.png`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@SamacharaYogi",
    creator: "@SamacharaYogi",
    title: "Samachara Yogi - Telugu E-paper & Magazine",
    description: "Read today's Telugu e-paper and monthly magazines online",
    images: [`${baseUrl}/Samachara%20Yogi%20Logo%20copy.png`],
  },
  alternates: {
    canonical: baseUrl,
    languages: {
      'te-IN': baseUrl,
      'en-US': baseUrl,
      'x-default': baseUrl,
    },
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    yandex: process.env.YANDEX_VERIFICATION || undefined,
  },
  category: 'news',
  classification: 'News & Media',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Get Supabase URL from environment for resource hints
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const supabaseDomain = supabaseUrl ? new URL(supabaseUrl).hostname : ''
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

  // Generate structured data for SEO
  const organizationSchema = generateOrganizationSchema(siteUrl)
  const websiteSchema = generateWebSiteSchema(siteUrl)

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Preload critical resources */}
        <link rel="preload" href="/Main Title.jpeg" as="image" type="image/jpeg" />

        {/* Resource Hints for Performance - Optimized */}
        {supabaseDomain && (
          <>
            <link rel="preconnect" href={`https://${supabaseDomain}`} crossOrigin="anonymous" />
            <link rel="dns-prefetch" href={`https://${supabaseDomain}`} />
          </>
        )}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="dns-prefetch" href="https://fonts.gstatic.com" />

        {/* Note: Font preloading removed - fonts are loaded via CSS @import which handles optimization automatically */}

        {/* Structured Data for SEO - Organization & Website */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />

        {/* Additional SEO Meta Tags */}
        <meta name="geo.region" content="IN-AP" />
        <meta name="geo.placename" content="India" />
        <meta name="language" content="Telugu, English" />
        <meta name="coverage" content="Worldwide" />
        <meta name="distribution" content="Global" />
        <meta name="rating" content="General" />
        <meta name="revisit-after" content="1 day" />
        <meta name="format-detection" content="telephone=no" />

        {/* Site Logo for Search Engines */}
        <link rel="logo" type="image/png" href={`${siteUrl}/Samachara%20Yogi%20Logo%20copy.png`} />
        <link rel="image_src" href={`${siteUrl}/Samachara%20Yogi%20Logo%20copy.png`} />

        {/* IndexNow Protocol Support */}
        {process.env.INDEXNOW_KEY && (
          <link rel="indexnow" href={`${siteUrl}/api/indexnow/key.txt`} />
        )}

        {/* Global error handler for webpack chunk loading errors (Opera/Edge fix) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                if (typeof window === 'undefined') return;
                
                const isDevelopment = ${process.env.NODE_ENV === 'development' ? 'true' : 'false'};
                
                // Handle webpack chunk loading errors
                window.addEventListener('error', function(e) {
                  if (e.message && (
                    e.message.includes('Cannot read properties of undefined') ||
                    e.message.includes("reading 'call'") ||
                    e.message.includes('ChunkLoadError') ||
                    e.message.includes('Loading chunk') ||
                    e.message.includes('Failed to fetch dynamically imported module')
                  )) {
                    if (isDevelopment) {
                      console.warn('Webpack chunk loading error detected in development:', e.message);
                      // In development, try to reload the page after a delay
                      setTimeout(() => {
                        if (window.location && !window.location.href.includes('_error')) {
                          console.log('Attempting to recover from module loading error...');
                          window.location.reload();
                        }
                      }, 1000);
                    } else {
                      console.warn('Webpack chunk loading error detected, attempting recovery...');
                    }
                    return false;
                  }
                }, true);
                
                // Handle unhandled promise rejections from chunk loading
                window.addEventListener('unhandledrejection', function(e) {
                  if (e.reason && (
                    e.reason.message?.includes('Cannot read properties of undefined') ||
                    e.reason.message?.includes("reading 'call'") ||
                    e.reason.message?.includes('ChunkLoadError') ||
                    e.reason.message?.includes('Loading chunk') ||
                    e.reason.message?.includes('Failed to fetch dynamically imported module')
                  )) {
                    if (isDevelopment) {
                      console.warn('Webpack chunk loading promise rejection in development:', e.reason.message);
                    } else {
                      console.warn('Webpack chunk loading promise rejection detected');
                    }
                    e.preventDefault(); // Prevent default error logging
                    // Let ErrorBoundary handle it
                  }
                });
                
                // Development-specific: Handle HMR (Hot Module Reload) errors
                if (isDevelopment && typeof window !== 'undefined' && window.__NEXT_DATA__) {
                  // Monitor for HMR connection issues
                  const originalConsoleError = console.error;
                  console.error = function(...args) {
                    const message = args.join(' ');
                    if (message.includes('Cannot read properties of undefined') && 
                        message.includes("reading 'call'")) {
                      console.warn('HMR module loading error detected, page may need refresh');
                    }
                    originalConsoleError.apply(console, args);
                  };
                }
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col" style={{ background: 'var(--background)' }} suppressHydrationWarning>
        {/* Skip to main content link for accessibility (WCAG) */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-white focus:rounded-lg focus:shadow-lg focus:outline-2 focus:outline-offset-2"
          style={{ color: 'var(--accent-red)' }}
        >
          Skip to main content
        </a>
        <ErrorBoundary>
          <ThemeProvider>
            <LanguageProvider>
              <>
                <Header />
                <ScrollingBanner />
                <main id="main-content" className="flex-1 w-full" role="main" aria-label="Main content">
                  <div className="editorial-container section-padding">
                    {children}
                  </div>
                </main>
                <Footer />
                <ScrollToTop />
                <CursorFollower />
                <Toaster position="top-right" />
                <CookieConsent />
                <PopupAd />
              </>
            </LanguageProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}


