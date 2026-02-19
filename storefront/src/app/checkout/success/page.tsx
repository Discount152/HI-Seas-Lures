"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle, Clock, XCircle } from "lucide-react";

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const paymentIntent = searchParams.get("payment_intent") || "";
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
    <div className="max-w-lg mx-auto text-center py-20">
      {status === "paid" && (
        <>
          <CheckCircle size={64} className="text-green-400 mx-auto mb-4" />
          <h1 className="text-3xl font-semibold mb-2">Order Confirmed!</h1>
          <p className="muted mb-6">
            Thank you for your order. You will receive a confirmation email shortly.
          </p>
        </>
      )}

      {status === "pending" && (
        <>
          <Clock size={64} className="text-yellow-400 mx-auto mb-4" />
          <h1 className="text-3xl font-semibold mb-2">Payment Processing</h1>
          <p className="muted mb-6">
            Your payment is being processed. You will receive a confirmation email once complete.
          </p>
        </>
      )}

      {status === "failed" && (
        <>
          <XCircle size={64} className="text-red-400 mx-auto mb-4" />
          <h1 className="text-3xl font-semibold mb-2">Payment Failed</h1>
          <p className="muted mb-6">
            Your payment could not be processed. Please try again or use a different payment method.
          </p>
          <Link
            href="/checkout"
            className="inline-block px-6 py-3 bg-white text-black rounded font-medium hover:bg-white/90 mb-4"
          >
            Try Again
          </Link>
        </>
      )}

      <div className="flex flex-col sm:flex-row gap-4 justify-center mt-4">
        <Link
          href="/"
          className="px-6 py-3 border border-white/20 rounded font-medium hover:bg-white/10"
        >
          Continue Shopping
        </Link>
        <Link
          href="/account/profile"
          className="px-6 py-3 border border-white/20 rounded font-medium hover:bg-white/10"
        >
          View Orders
        </Link>
      </div>
    </div>
  );
}
