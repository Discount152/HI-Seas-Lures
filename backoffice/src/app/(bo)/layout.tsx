import Shell from "@/components/bo/Shell";
import MeGate from "@/components/bo/MeGate";
import ForcePasswordChangeGate from "@/components/bo/ForcePasswordChangeGate";
import { ClientOnly } from "@/components/ClientOnly";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SwrProvider } from "@/components/SwrProvider";
import { CurrencyProvider } from "@/contexts/CurrencyContext";

export default function BackofficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <SwrProvider>
        <MeGate>
          <ForcePasswordChangeGate>
            <ClientOnly>
              <CurrencyProvider>
                <Shell>{children}</Shell>
              </CurrencyProvider>
            </ClientOnly>
          </ForcePasswordChangeGate>
        </MeGate>
      </SwrProvider>
    </ErrorBoundary>
  );
}
