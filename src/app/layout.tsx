import type { Metadata } from "next";
import dynamic from "next/dynamic";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ScrollToTop } from "@/components/ScrollToTop";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/components/ThemeProvider";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { CookieConsent } from "@/components/CookieConsent";
import { generateOrganizationSchema, generateWebSiteSchema } from "@/lib/seo";

// Dynamically import CursorFollower with no SSR (client-only)
// Use default import pattern to avoid webpack errors
const CursorFollower = dynamic(
  () => import("@/components/CursorFollower").then((mod) => ({ default: mod.default })),
  { 
    ssr: false,
    loading: () => null
  }
);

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
      </head>
      <body className="min-h-screen flex flex-col" style={{ background: 'var(--background)' }}>
        <ThemeProvider>
          <LanguageProvider>
            <>
              <CursorFollower />
              <Header />
              <main className="flex-1 w-full animate-fade-in">
                <div className="editorial-container section-padding">
                  {children}
                </div>
              </main>
              <Footer />
              <ScrollToTop />
              <Toaster position="top-right" />
              <CookieConsent />
            </>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}


