import type { Metadata } from "next";
import { SessionProvider } from "next-auth/react";
import "./globals.css";
import { CartProvider } from "@/hooks/useCart";
import { AuthProvider } from "@/hooks/useAuth";
import { WishlistProvider } from "@/contexts/WishlistContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { SiteImagesProvider } from "@/contexts/SiteImagesContext";
import { CopyProvider } from "@/hooks/useCopy";
import { GlobalNavbar, GlobalFooter } from "@/components/RouteChrome";
import CartDrawer from "@/components/CartDrawer";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SwrProvider } from "@/components/SwrProvider";
import { fetchConfig, fetchStorefrontCopy } from "@/lib/api";

export const metadata: Metadata = {
  title: "HI Seas Lures",
  description: "Hawaiian design, global success. Premium soft plastic baits for Benelux waters.",
};

async function loadShellData() {
  try {
    const [copy, config] = await Promise.all([
      fetchStorefrontCopy({ locale: "en" }),
      fetchConfig(),
    ]);
    return { copy, siteImages: config.site_images };
  } catch (err) {
    console.error("[layout] shell data fetch failed:", err);
    return { copy: {}, siteImages: undefined };
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { copy, siteImages } = await loadShellData();

  return (
    <html lang="en">
      <body className="font-sans bg-white text-slate-900 min-h-screen flex flex-col">
        <ErrorBoundary>
          <SessionProvider>
            <SwrProvider>
              <AuthProvider>
              <CurrencyProvider>
                <SiteImagesProvider initialSiteImages={siteImages}>
                <LanguageProvider>
                  <WishlistProvider>
                    <CopyProvider initialCopy={copy}>
                      <CartProvider>
                        <GlobalNavbar />
                        <main className="min-h-[60vh] flex flex-col flex-1">
                          {children}
                        </main>
                        <GlobalFooter />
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
