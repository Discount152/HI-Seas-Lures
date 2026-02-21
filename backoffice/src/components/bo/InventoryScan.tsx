"use client";

import { useEffect, useState, useRef } from "react";
import { QrCode, CheckCircle2, XCircle, Loader2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  parseSkuFromScan,
  inventoryLookup,
  createStockMovement,
  type InventoryLookupResponse,
} from "@/lib/inventory";

const LOCATION_ID = "main";
const SAME_SKU_WARN_MS = 2000;

interface LastMovement {
  movement_id: string;
  quantity_delta: number;
  sku: string;
  location_id: string;
}

interface InventoryScanProps {
  initialSku?: string;
}

export function InventoryScan({ initialSku }: InventoryScanProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [scanInput, setScanInput] = useState("");
  const [productData, setProductData] = useState<InventoryLookupResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [lastMovement, setLastMovement] = useState<LastMovement | null>(null);
  const [sameSkuWarn, setSameSkuWarn] = useState(false);
  const lastScannedSkuRef = useRef<{ sku: string; at: number } | null>(null);
  // Html5Qrcode instance from dynamic import (stop/clear may return void or Promise<void>)
  const [scanner, setScanner] = useState<{ stop: () => void | Promise<void>; clear: () => void | Promise<void> } | null>(null);
  const scanRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSku) {
      const parsed = parseSkuFromScan(initialSku) || initialSku;
      setScanInput(parsed);
      handleScanSubmit(parsed);
    }
  }, [initialSku]);

  const handleScanSubmit = async (rawInput: string) => {
    const sku = parseSkuFromScan(rawInput);
    if (!sku) {
      setError("No SKU found in input");
      setProductData(null);
      return;
    }

    setError(null);
    setSuccess(null);
    setSameSkuWarn(false);

    // Optional: warn if same SKU within 1–2s
    const now = Date.now();
    if (lastScannedSkuRef.current?.sku === sku && now - lastScannedSkuRef.current.at < SAME_SKU_WARN_MS) {
      setSameSkuWarn(true);
    }
    lastScannedSkuRef.current = { sku, at: now };

    // Lookup first; unknown SKU → do not POST
    setIsSubmitting(true);
    const { status: lookupStatus, data: lookupData } = await inventoryLookup({
      sku,
      location_id: LOCATION_ID,
    });

    if (lookupStatus !== 200 || !lookupData) {
      setError(lookupStatus === 404 ? `Product with SKU "${sku}" not found` : "Lookup failed");
      setProductData(null);
      setIsSubmitting(false);
      return;
    }

    setProductData(lookupData);

    // POST receipt +1 with idempotency
    const movementId = crypto.randomUUID();
    const { status: postStatus, data: postData } = await createStockMovement({
      sku: lookupData.product.sku ?? sku,
      movement_type: "receipt",
      quantity_delta: 1,
      location_id: lookupData.location_id,
      movement_id: movementId,
      notes: "Scan receipt",
    });

    if (postStatus === 201 || postStatus === 200) {
      setSuccess(`${lookupData.product.name} +1`);
      setLastMovement({
        movement_id: postData!.movement.movement_id,
        quantity_delta: 1,
        sku: lookupData.product.sku ?? sku,
        location_id: lookupData.location_id,
      });
      setScanInput("");
      inputRef.current?.focus();
    } else {
      setError("Failed to record receipt");
    }

    setIsSubmitting(false);
  };

  const handleUndo = async () => {
    if (!lastMovement) return;

    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    const undoMovementId = crypto.randomUUID();
    const { status } = await createStockMovement({
      sku: lastMovement.sku,
      movement_type: "adjustment",
      quantity_delta: -lastMovement.quantity_delta,
      location_id: lastMovement.location_id,
      reference_type: "movement",
      reference_id: lastMovement.movement_id,
      movement_id: undoMovementId,
      notes: "Undo last scan",
    });

    if (status === 201 || status === 200) {
      setSuccess("Undone");
      setLastMovement(null);
    } else {
      setError("Undo failed");
    }

    setIsSubmitting(false);
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleScanSubmit(scanInput);
    }
  };

  const startScanning = async () => {
    if (typeof window === "undefined") return;

    try {
      const Html5Qrcode = (await import("html5-qrcode")).Html5Qrcode;

      if (!scanRef.current) return;

      const html5QrCode = new Html5Qrcode(scanRef.current.id);

      setIsScanning(true);
      setError(null);

      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          html5QrCode.stop().then(() => {
            setIsScanning(false);
            const sku = parseSkuFromScan(decodedText) || decodedText;
            setScanInput(sku);
            handleScanSubmit(decodedText);
          });
        },
        () => {}
      );

      setScanner(html5QrCode);
    } catch {
      setError("Failed to start camera. Please check permissions.");
      setIsScanning(false);
    }
  };

  const stopScanning = async () => {
    if (scanner) {
      try {
        await scanner.stop();
        await scanner.clear();
      } catch {
        // ignore
      }
      setScanner(null);
    }
    setIsScanning(false);
  };

  useEffect(() => {
    return () => {
      if (scanner) {
        Promise.resolve(scanner.stop()).catch(() => {});
        Promise.resolve(scanner.clear()).catch(() => {});
      }
    };
  }, [scanner]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Scan or type SKU</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              placeholder="Enter or scan SKU (MB|SKU or plain)"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              onKeyDown={onInputKeyDown}
              disabled={isSubmitting}
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              autoFocus
            />
            <Button onClick={() => handleScanSubmit(scanInput)} disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit"}
            </Button>
            {!isScanning ? (
              <Button onClick={startScanning} variant="default">
                <QrCode className="h-4 w-4 mr-1" />
                Start Scan
              </Button>
            ) : (
              <Button onClick={stopScanning} variant="destructive">
                Stop Scan
              </Button>
            )}
          </div>

          {sameSkuWarn && (
            <p className="text-amber-600 text-sm">Same SKU scanned again within 2s — receipt was still recorded.</p>
          )}

          {error && (
            <div className="flex items-center gap-2 text-red-600">
              <XCircle className="h-4 w-4 shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="text-sm">{success}</span>
            </div>
          )}

          {lastMovement && (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleUndo}
                disabled={isSubmitting}
              >
                <Undo2 className="h-4 w-4 mr-1" />
                Undo last scan
              </Button>
            </div>
          )}

          {isScanning && (
            <div className="relative">
              <div id="qr-reader" ref={scanRef} className="w-full max-w-md mx-auto" />
              <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-black/50 text-white px-4 py-2 rounded">
                Point camera at QR code
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {productData && (
        <Card>
          <CardHeader>
            <CardTitle>Last product</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-semibold">{productData.product.name}</div>
            <div className="text-sm text-gray-500">
              SKU: {productData.product.sku || "N/A"} · Qty: {productData.stock_level.quantity}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
