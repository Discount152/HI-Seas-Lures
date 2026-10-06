"use client";

import { useEffect, useState, useRef } from "react";
import { QrCode, CheckCircle2, XCircle, Loader2, Undo2 } from "lucide-react";
import { Button } from "@/bo/ui/Button";
import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";
import {
  parseSkuFromScan,
  inventoryLookup,
  createStockMovement,
  type InventoryLookupResponse,
} from "@/bo/lib/inventory";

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

    const now = Date.now();
    if (lastScannedSkuRef.current?.sku === sku && now - lastScannedSkuRef.current.at < SAME_SKU_WARN_MS) {
      setSameSkuWarn(true);
    }
    lastScannedSkuRef.current = { sku, at: now };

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
        (decodedText: string) => {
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
    <div>
      <Card style={{ marginBottom: 16 }}>
        <CardHeader>
          <CardTitle>Scan or type SKU</CardTitle>
        </CardHeader>
        <div style={{ padding: "0 16px 16px" }}>
          <div className="dfield">
            <label>SKU input</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                ref={inputRef}
                type="text"
                placeholder="Enter or scan SKU (MB|SKU or plain)"
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                onKeyDown={onInputKeyDown}
                disabled={isSubmitting}
                style={{ flex: 1, minWidth: 200 }}
              />
              <Button variant="primary" onClick={() => handleScanSubmit(scanInput)} disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="animate-spin" /> : "Submit"}
              </Button>
              {!isScanning ? (
                <Button onClick={startScanning} variant="ghost">
                  <QrCode /> Start scan
                </Button>
              ) : (
                <Button onClick={stopScanning} variant="ghost">
                  Stop scan
                </Button>
              )}
            </div>
          </div>

          {sameSkuWarn && (
            <p style={{ fontSize: 13, color: "var(--warn)", marginTop: 12 }}>
              Same SKU scanned again within 2s — receipt was still recorded.
            </p>
          )}

          {error && (
            <div className="msg-err" style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8 }}>
              <XCircle style={{ flexShrink: 0, height: 16, width: 16 }} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="msg-ok" style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8 }}>
              <CheckCircle2 style={{ flexShrink: 0, height: 16, width: 16 }} />
              <span>{success}</span>
            </div>
          )}

          {lastMovement && (
            <div style={{ marginTop: 12 }}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleUndo}
                disabled={isSubmitting}
              >
                <Undo2 /> Undo last scan
              </Button>
            </div>
          )}

          {isScanning && (
            <div style={{ position: "relative", marginTop: 16 }}>
              <div id="qr-reader" ref={scanRef} style={{ width: "100%", maxWidth: 400, margin: "0 auto" }} />
              <div style={{ position: "absolute", top: 16, left: "50%", transform: "translateX(-50%)", background: "rgba(0,0,0,.55)", color: "#fff", padding: "8px 16px", borderRadius: "var(--radius-sm)", fontSize: 13 }}>
                Point camera at QR code
              </div>
            </div>
          )}
        </div>
      </Card>

      {productData && (
        <Card>
          <CardHeader>
            <CardTitle>Last product</CardTitle>
          </CardHeader>
          <div style={{ padding: "0 16px 16px" }}>
            <div className="cell-strong" style={{ fontSize: 16 }}>{productData.product.name}</div>
            <div className="cell-sub" style={{ marginTop: 4 }}>
              SKU: {productData.product.sku || "N/A"} · Qty: {productData.stock_level.quantity}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
