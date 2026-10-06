import Shell from "@/bo/components/Shell";
import MeGate from "@/bo/components/MeGate";
import ForcePasswordChangeGate from "@/bo/components/ForcePasswordChangeGate";

export default function SecureBackofficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <MeGate>
      <ForcePasswordChangeGate>
        <Shell>{children}</Shell>
      </ForcePasswordChangeGate>
    </MeGate>
  );
}
