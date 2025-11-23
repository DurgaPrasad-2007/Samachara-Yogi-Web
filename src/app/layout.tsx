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
  title: "Samachara Yogi - Telugu E-paper & Magazine",
  description: "Read today's Telugu e-paper and monthly magazines online",
  keywords: "Telugu news, e-paper, magazine, Samachara Yogi, Telugu newspaper",
  authors: [{ name: "Samachara Yogi" }],
  robots: "index, follow",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
  openGraph: {
    title: "Samachara Yogi - Telugu E-paper & Magazine",
    description: "Read today's Telugu e-paper and monthly magazines online",
    type: "website",
  },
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
  return (
    <html lang="en" suppressHydrationWarning>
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


