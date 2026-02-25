"use client";

import { Suspense, useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle, Clock, XCircle } from "lucide-react";
import PageStateWithHero from "@/components/layout/PageStateWithHero";
import { buttonClasses, Container } from "@/components/ui";
import { clearCartAfterPaid } from "@/lib/api";
import { useCart } from "@/hooks/useCart";

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <PageStateWithHero title="Checkout" subtitle="Loading…">
          <div className="flex min-h-[60vh] flex-col items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          </div>
        </PageStateWithHero>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const redirectStatus = searchParams.get("redirect_status") || "";
  const paymentIntent = searchParams.get("payment_intent") || "";
  const { refresh } = useCart();
  const clearedRef = useRef(false);

  const [status, setStatus] = useState<"paid" | "pending" | "failed">("pending");

  useEffect(() => {
    if (redirectStatus === "succeeded") {
      setStatus("paid");
    } else if (redirectStatus === "failed") {
      setStatus("failed");
    } else {
      setStatus("pending");
    }
  }, [redirectStatus]);

  useEffect(() => {
    if (status === "paid" && paymentIntent && !clearedRef.current) {
      clearedRef.current = true;
      clearCartAfterPaid(paymentIntent)
        .then(() => refresh())
        .catch(() => {});
    }
  }, [status, paymentIntent, refresh]);

  // Error state: use standard error layout (hero + centered content + footer)
  if (status === "failed") {
    return (
      <PageStateWithHero title="Checkout">
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <XCircle size={64} className="text-red-600 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-slate-900 mb-2">Payment Failed</h2>
          <p className="text-slate-600 mb-6 max-w-md">
            Your payment could not be processed. Please try again or use a different payment method.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row">
            <Link href="/checkout" className={buttonClasses({ variant: "primary", size: "md" })}>
              Try Again
            </Link>
            <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
              Continue Shopping
            </Link>
          </div>
        </div>
      </PageStateWithHero>
    );
  }

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <Container className="py-12 pb-12">
        <div className="mx-auto max-w-lg text-center py-20">
          {status === "paid" && (
            <>
              <CheckCircle size={64} className="text-green-600 mx-auto mb-4" />
              <h1 className="text-3xl font-semibold text-slate-900 mb-2">Order Confirmed!</h1>
              <p className="text-slate-600 mb-6">
                Thank you for your order. You will receive a confirmation email shortly.
              </p>
            </>
          )}

          {status === "pending" && (
            <>
              <Clock size={64} className="text-amber-500 mx-auto mb-4" />
              <h1 className="text-3xl font-semibold text-slate-900 mb-2">Payment Processing</h1>
              <p className="text-slate-600 mb-6">
                Your payment is being processed. You will receive a confirmation email once complete.
              </p>
            </>
          )}

          <div className="mt-4 flex flex-col justify-center gap-4 sm:flex-row">
            <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
              Continue Shopping
            </Link>
            <Link href="/account/profile" className={buttonClasses({ variant: "secondary", size: "md" })}>
              View Orders
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
