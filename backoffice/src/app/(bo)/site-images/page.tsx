"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getSiteImagesList, uploadSiteImage, deleteSiteImage, type SiteImageSlot } from "@/lib/site-images";
import { Upload, Trash2, Loader2 } from "lucide-react";

export default function SiteImagesPage() {
  const [slots, setSlots] = useState<SiteImageSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { status, data } = await getSiteImagesList();
    if (status === 200 && data?.slots) {
      setSlots(data.slots);
    } else {
      setError("Failed to load site images.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleUpload(slotKey: string, file: File) {
    setUploading(slotKey);
    setError(null);
    const { status, data } = await uploadSiteImage(slotKey, file);
    if (status === 201 && data && "url" in data) {
      setSlots((prev) =>
        prev.map((s) => (s.key === slotKey ? { ...s, url: data.url } : s))
      );
    } else {
      const msg = data && "detail" in data ? String(data.detail) : "Upload failed.";
      setError(msg);
    }
    setUploading(null);
  }

  async function handleRemove(slotKey: string) {
    setDeleting(slotKey);
    setError(null);
    const { status } = await deleteSiteImage(slotKey);
    if (status === 200) {
      setSlots((prev) =>
        prev.map((s) => (s.key === slotKey ? { ...s, url: null } : s))
      );
    } else {
      setError("Failed to remove image.");
    }
    setDeleting(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Site images"
        subtitle="Manage hero images, logo, and trust bar icons used across the storefront. Product images are managed in Products."
      />

      {error && (
        <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading…
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((slot) => (
            <Card key={slot.key}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{slot.label}</CardTitle>
                <p className="text-xs text-gray-500">{slot.description}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="aspect-video bg-gray-100 rounded-md overflow-hidden flex items-center justify-center min-h-[120px]">
                  {slot.url ? (
                    <img
                      src={slot.url}
                      alt={slot.label}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-gray-400 text-sm">No image</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer">
                    <Upload className="h-4 w-4" />
                    {uploading === slot.key ? "Uploading…" : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={uploading !== null}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUpload(slot.key, f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {slot.url && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRemove(slot.key)}
                      disabled={deleting !== null}
                    >
                      {deleting === slot.key ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Trash2 className="h-4 w-4" />
                          Remove
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
