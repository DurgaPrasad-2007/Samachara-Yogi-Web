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
              <main className="container mx-auto px-4 py-8 flex-1">{children}</main>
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


