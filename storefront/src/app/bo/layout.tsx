import "@/bo/bo-design.css";

import { ErrorBoundary } from "@/bo/components/ErrorBoundary";
import { SwrProvider } from "@/bo/components/SwrProvider";
import { AuthProvider } from "@/bo/hooks/useAuth";
import { CurrencyProvider } from "@/bo/contexts/CurrencyContext";
import BoThemeScope from "@/bo/components/BoThemeScope";

export default function BackofficeRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <BoThemeScope>
      <ErrorBoundary>
        <SwrProvider>
          <AuthProvider>
            <CurrencyProvider>{children}</CurrencyProvider>
          </AuthProvider>
        </SwrProvider>
      </ErrorBoundary>
    </BoThemeScope>
  );
}
