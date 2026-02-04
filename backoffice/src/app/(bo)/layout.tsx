import Shell from "@/components/bo/Shell";
import MeGate from "@/components/bo/MeGate";

export default function BackofficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <MeGate>
      <Shell>{children}</Shell>
    </MeGate>
  );
}
