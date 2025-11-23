import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ScrollToTop } from "@/components/ScrollToTop";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/components/ThemeProvider";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { CookieConsent } from "@/components/CookieConsent";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'),
  title: {
    default: "Samachara Yogi - Telugu E-paper & Magazine",
    template: "%s | Samachara Yogi",
  },
  description: "Read today's Telugu e-paper and monthly magazines online. Your trusted source for Telugu news, daily newspaper, and monthly magazine.",
  keywords: "Telugu news, e-paper, magazine, Samachara Yogi, Telugu newspaper, online newspaper, daily news, Telugu magazine, Samachara Yogi epaper",
  authors: [{ name: "Samachara Yogi" }],
  publisher: "Samachara Yogi",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "te_IN",
    alternateLocale: ["en_US"],
    url: process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in',
    siteName: "Samachara Yogi",
    title: "Samachara Yogi - Telugu E-paper & Magazine",
    description: "Read today's Telugu e-paper and monthly magazines online",
    images: [
      {
        url: "/Samachara Yogi Logo copy.png",
        width: 1200,
        height: 630,
        alt: "Samachara Yogi Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@SamacharaYogi",
    creator: "@SamacharaYogi",
    title: "Samachara Yogi - Telugu E-paper & Magazine",
    description: "Read today's Telugu e-paper and monthly magazines online",
    images: ["/Samachara Yogi Logo copy.png"],
  },
  alternates: {
    canonical: process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in',
    languages: {
      'te-IN': '/',
      'en-US': '/',
    },
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || '4PVcMiaWkvAmBxi9hgoKIy02rgB4lDEQSpzCVr2cggg', // Google Search Console verification code
  },
  category: 'news',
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

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Resource Hints for Performance */}
        {supabaseDomain && (
          <>
            <link rel="preconnect" href={`https://${supabaseDomain}`} />
            <link rel="dns-prefetch" href={`https://${supabaseDomain}`} />
          </>
        )}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
      </head>
      <body className="min-h-screen bg-gray-50 flex flex-col">
        <ThemeProvider>
          <LanguageProvider>
            <>
              <Header />
              <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16 flex-1">{children}</main>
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


