"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle, Clock, XCircle } from "lucide-react";
import { buttonClasses, Container } from "@/components/ui";

export default function CheckoutSuccessPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <Container className="py-12 pb-12">
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
            </div>
          }
        >
          <CheckoutSuccessContent />
        </Suspense>
      </Container>
    </div>
  );
}

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const redirectStatus = searchParams.get("redirect_status") || "";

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

  return (
    <div className="max-w-lg mx-auto text-center py-12">
      {status === "paid" && (
        <>
          <CheckCircle size={64} className="text-emerald-500 mx-auto mb-4" />
          <h1 className="text-3xl font-semibold text-slate-900 mb-2">Order Confirmed!</h1>
          <p className="text-slate-500 mb-6">
            Thank you for your order. You will receive a confirmation email shortly.
          </p>
        </>
      )}

      {status === "pending" && (
        <>
          <Clock size={64} className="text-amber-500 mx-auto mb-4" />
          <h1 className="text-3xl font-semibold text-slate-900 mb-2">Payment Processing</h1>
          <p className="text-slate-500 mb-6">
            Your payment is being processed. You will receive a confirmation email once complete.
          </p>
        </>
      )}

      {status === "failed" && (
        <>
          <XCircle size={64} className="text-red-500 mx-auto mb-4" />
          <h1 className="text-3xl font-semibold text-slate-900 mb-2">Payment Failed</h1>
          <p className="text-slate-500 mb-6">
            Your payment could not be processed. Please try again or use a different payment method.
          </p>
          <Link
            href="/checkout"
            className={buttonClasses({ variant: "primary", size: "md", className: "mb-4" })}
          >
            Try Again
          </Link>
        </>
      )}

      <div className="flex flex-col sm:flex-row gap-4 justify-center mt-4">
        <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
          Continue Shopping
        </Link>
        <Link href="/account/profile" className={buttonClasses({ variant: "secondary", size: "md" })}>
          View Orders
        </Link>
      </div>
    </div>
  );
}
