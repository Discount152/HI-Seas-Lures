import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SessionProvider } from "next-auth/react";
import "./globals.css";
import { CartProvider } from "@/hooks/useCart";
import { AuthProvider } from "@/hooks/useAuth";
import { WishlistProvider } from "@/contexts/WishlistContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { SiteImagesProvider } from "@/contexts/SiteImagesContext";
import { CopyProvider } from "@/hooks/useCopy";
import Navbar from "@/components/Navbar";
import CartDrawer from "@/components/CartDrawer";
import Footer from "@/components/Footer";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SwrProvider } from "@/components/SwrProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "HI Seas Lures",
  description: "Hawaiian design, global success. Premium soft plastic baits for Benelux waters.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans bg-white text-slate-900 min-h-screen flex flex-col`}>
        <ErrorBoundary>
          <SessionProvider>
            <SwrProvider>
              <AuthProvider>
              <CurrencyProvider>
                <SiteImagesProvider>
                <LanguageProvider>
                  <WishlistProvider>
                    <CopyProvider>
                      <CartProvider>
                        <Navbar />
                        <main className="min-h-[60vh] flex flex-col flex-1">
                          {children}
                        </main>
                        <Footer />
                        <CartDrawer />
                      </CartProvider>
                    </CopyProvider>
                  </WishlistProvider>
                </LanguageProvider>
                </SiteImagesProvider>
              </CurrencyProvider>
            </AuthProvider>
          </SwrProvider>
        </SessionProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
